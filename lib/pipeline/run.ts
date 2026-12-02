import { STEP_NAMES, STEP_ORDER } from "../constants";
import type {
  Classification,
  Enrichment,
  Execution,
  ExecutionStatus,
  LeadInput,
  NotificationEntry,
  RawLead,
  ScoreResult,
  SheetRow,
  StepKey,
  StepRun,
  StepStatus,
  Trigger,
} from "../types";
import { classifyWithClaude, classifyWithRules, type ClaudeClientLike } from "./classify";
import { dedupeLead } from "./dedupe";
import { enrichLead } from "./enrich";
import { buildSlackPayload, type Notifier } from "./notify";
import { scoreLead } from "./score";
import type { SheetAdapter } from "./sheet";
import { validateLead } from "./validate";

export interface PipelineLedger {
  /** normalized email -> lead ID */
  seen: Map<string, string>;
  notifications: NotificationEntry[];
  nextLeadId: () => string;
  nextExecutionId: () => number;
}

export type ClassifierChoice = { name: "rules" } | { name: "claude"; client: ClaudeClientLike };

export interface PipelineDeps {
  ledger: PipelineLedger;
  classifier: ClassifierChoice;
  sheet: SheetAdapter;
  notifier: Notifier;
  /** Optional second notifier for hot leads (a separate Slack channel). */
  hotNotifier?: Notifier;
  /** Wall clock in ms, used for timestamps. */
  now?: () => number;
  /** Monotonic clock in ms, used for step durations. */
  clock?: () => number;
}

const KNOWN_FIELDS = ["name", "email", "company", "budget", "message", "website"] as const;

/** Keep only the fields the form sends, and cap their size, before anything is stored. */
export function sanitizePayload(raw: RawLead): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of KNOWN_FIELDS) {
    const value = raw?.[key];
    if (value === undefined) continue;
    out[key] = typeof value === "string" ? value.slice(0, 2100) : value;
  }
  const ignored = Object.keys(raw ?? {}).filter((k) => !(KNOWN_FIELDS as readonly string[]).includes(k));
  if (ignored.length) out._ignoredFields = ignored.slice(0, 20);
  return out;
}

const round = (ms: number) => Math.round(ms * 100) / 100;

export async function runPipeline(raw: RawLead, trigger: Trigger, deps: PipelineDeps): Promise<Execution> {
  const now = deps.now ?? Date.now;
  const clock = deps.clock ?? (() => performance.now());
  const { ledger } = deps;

  const startedWall = now();
  const startedClock = clock();
  const steps: StepRun[] = [];
  let halted: { status: ExecutionStatus; reason: string } | null = null;

  async function step<T>(
    key: StepKey,
    adapter: string,
    input: unknown,
    body: () => Promise<{ output: T; status?: StepStatus; note?: string; adapter?: string }>,
  ): Promise<T | null> {
    const t0 = clock();
    const startedAt = new Date(startedWall + (t0 - startedClock)).toISOString();
    try {
      const result = await body();
      steps.push({
        key,
        name: STEP_NAMES[key],
        status: result.status ?? "success",
        adapter: result.adapter ?? adapter,
        startedAt,
        durationMs: round(clock() - t0),
        input,
        output: result.output,
        ...(result.note ? { note: result.note } : {}),
      });
      return result.output;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      steps.push({
        key,
        name: STEP_NAMES[key],
        status: "error",
        adapter,
        startedAt,
        durationMs: round(clock() - t0),
        input,
        output: null,
        error: message,
      });
      halted = { status: "error", reason: `${STEP_NAMES[key]} failed: ${message}` };
      return null;
    }
  }

  // 0. Trigger ---------------------------------------------------------
  const payload = sanitizePayload(raw);
  await step("trigger", trigger === "api" ? "webhook" : `${trigger} submit`, { method: "POST", path: "/api/leads" }, async () => ({
    output: payload,
  }));

  // 1. Validate --------------------------------------------------------
  let lead: LeadInput | null = null;
  await step<unknown>("validate", "zod schema", payload, async () => {
    const result = validateLead(payload);
    if (result.ok) {
      lead = result.lead;
      return { output: { valid: true, lead: result.lead } };
    }
    const fields = Object.keys(result.errors);
    halted = { status: "stopped", reason: `Validation failed on ${fields.join(", ")}` };
    return {
      output: { valid: false, errors: result.errors },
      status: "stopped",
      note: "Invalid input. The flow stops here and nothing is stored.",
    };
  });
  const validLead = lead as LeadInput | null;

  // 2. Dedupe ----------------------------------------------------------
  if (!halted && validLead) {
    await step("dedupe", "sheet email index", { email: validLead.email }, async () => {
      const result = dedupeLead(validLead.email, ledger.seen);
      if (result.duplicate) {
        halted = { status: "stopped", reason: `Duplicate of ${result.duplicateOf}` };
        return { output: result, status: "stopped", note: `Already in the sheet as ${result.duplicateOf}. No new row, no alert.` };
      }
      return { output: result };
    });
  }

  // 3. Enrich ----------------------------------------------------------
  let enrichment: Enrichment | null = null;
  if (!halted && validLead) {
    enrichment = await step("enrich", "local rules", { email: validLead.email, company: validLead.company }, async () => ({
      output: enrichLead(validLead.email, validLead.company),
    }));
  }

  // 4. Classify --------------------------------------------------------
  let classification: Classification | null = null;
  if (!halted && validLead && enrichment) {
    const e: Enrichment = enrichment;
    const input = { ...validLead, enrichment: { domain: e.domain, freeMail: e.freeMail, signals: e.signals } };
    const classifier = deps.classifier;
    classification = await step<Classification>("classify", classifier.name === "claude" ? "claude" : "keyword rules", input, async () => {
      if (classifier.name === "claude") {
        try {
          const result = await classifyWithClaude(validLead, e, classifier.client);
          return {
            output: result,
            adapter: `claude (${result.model})`,
          };
        } catch (err) {
          // Classification is not worth losing a lead over. Fall back to rules and say so.
          const reason = err instanceof Error ? err.message : String(err);
          const fallback = classifyWithRules(validLead, e);
          return {
            output: { ...fallback, fallbackReason: reason },
            adapter: "keyword rules (fallback)",
            note: `Claude call failed, used keyword rules instead: ${reason}`,
          };
        }
      }
      return { output: classifyWithRules(validLead, e) };
    });
  }

  // 5. Score and route -------------------------------------------------
  let score: ScoreResult | null = null;
  if (!halted && validLead && enrichment && classification) {
    const c: Classification = classification;
    const e: Enrichment = enrichment;
    score = await step(
      "score",
      "point rules",
      {
        budget: validLead.budget,
        freeMail: e.freeMail,
        disposable: e.disposable,
        companyDomainMatch: e.companyDomainMatch,
        category: c.category,
        priority: c.priority,
        messageLength: validLead.message.length,
      },
      async () => ({ output: scoreLead(validLead, e, c) }),
    );
  }

  // 6. Append to sheet -------------------------------------------------
  let leadId: string | null = null;
  if (!halted && validLead && enrichment && classification && score) {
    const e: Enrichment = enrichment;
    const c: Classification = classification;
    const s: ScoreResult = score;
    const id = ledger.nextLeadId();
    const row: SheetRow = {
      timestamp: new Date(now()).toISOString(),
      leadId: id,
      name: validLead.name,
      email: validLead.email,
      company: validLead.company,
      domain: e.domain,
      budget: validLead.budget,
      category: c.category,
      priority: c.priority,
      score: s.score,
      tier: s.tier,
      desk: s.route?.desk ?? "Not routed",
      summary: c.summary,
      source: trigger,
    };
    const appended = await step("sheet", deps.sheet.name, row, async () => ({ output: await deps.sheet.append(row) }));
    if (appended) {
      leadId = id;
      ledger.seen.set(dedupeLead(validLead.email, ledger.seen).key, id);
    }
  }

  // 7. Notify ----------------------------------------------------------
  const executionId = ledger.nextExecutionId();
  if (!halted && validLead && classification && score && leadId) {
    const c: Classification = classification;
    const s: ScoreResult = score;
    const id: string = leadId;
    const route = s.route;
    if (!route) {
      steps.push({
        key: "notify",
        name: STEP_NAMES.notify,
        status: "skipped",
        adapter: deps.notifier.name,
        startedAt: new Date(now()).toISOString(),
        durationMs: 0,
        input: { category: c.category },
        output: null,
        note: "Spam is logged to the sheet but never routed to a person.",
      });
    } else {
      const notifier = s.tier === "hot" && deps.hotNotifier ? deps.hotNotifier : deps.notifier;
      const payload = buildSlackPayload(id, validLead, c, s, route);
      await step("notify", notifier.name, { channel: route.channel, payload }, async () => {
        const result = await notifier.send(payload);
        ledger.notifications.unshift({
          id: `n-${executionId}`,
          sentAt: new Date(now()).toISOString(),
          leadId: id,
          executionId,
          channel: route.channel,
          adapter: result.adapter,
          delivered: result.delivered,
          tier: s.tier,
          payload,
        });
        return { output: { channel: route.channel, owner: route.owner, ...result } };
      });
    }
  }

  // Mark every step that never ran as skipped, so the execution view always shows the full flow.
  const ran = new Set(steps.map((s) => s.key));
  for (const key of STEP_ORDER) {
    if (ran.has(key)) continue;
    steps.push({
      key,
      name: STEP_NAMES[key],
      status: "skipped",
      adapter: "",
      startedAt: new Date(now()).toISOString(),
      durationMs: 0,
      input: null,
      output: null,
    });
  }
  steps.sort((a, b) => STEP_ORDER.indexOf(a.key) - STEP_ORDER.indexOf(b.key));

  const finalHalt = halted as { status: ExecutionStatus; reason: string } | null;
  const finishedClock = clock();
  const s = score as ScoreResult | null;
  const c = classification as Classification | null;
  return {
    id: executionId,
    trigger,
    status: finalHalt?.status ?? "success",
    ...(finalHalt ? { statusReason: finalHalt.reason } : {}),
    startedAt: new Date(startedWall).toISOString(),
    finishedAt: new Date(startedWall + (finishedClock - startedClock)).toISOString(),
    durationMs: round(finishedClock - startedClock),
    leadId,
    lead: {
      name: typeof payload.name === "string" ? payload.name.slice(0, 80) : "",
      email: typeof payload.email === "string" ? payload.email.slice(0, 254) : "",
      company: typeof payload.company === "string" ? payload.company.slice(0, 120) : "",
    },
    score: s?.score ?? null,
    tier: s?.tier ?? null,
    category: c?.category ?? null,
    steps,
  };
}
