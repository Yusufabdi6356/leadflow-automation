import { buildAdapters, demoAdapters } from "./config";
import { runPipeline, type PipelineLedger } from "./pipeline/run";
import { SEED_LEADS } from "./seed";
import type { Execution, NotificationEntry, RawLead, SheetRow, Trigger } from "./types";

/**
 * Server-side state is the seed data only. It is rebuilt from SEED_LEADS in every
 * server instance, so it is the same everywhere and never depends on which
 * instance served an earlier request.
 *
 * New runs are not kept on the server. Each request brings a small ledger from
 * the browser (the emails and counts of the runs that browser already made), the
 * pipeline runs against seed + ledger, and the full result goes back to the
 * browser, which stores it. This works on serverless hosts where the API route
 * and the pages run in separate instances.
 */
export interface SeedState {
  executions: Execution[];
  sheet: SheetRow[];
  notifications: NotificationEntry[];
  seen: Map<string, string>;
  leadCount: number;
  executionCount: number;
}

/** What the browser tells the server about the runs it made itself: its dedupe index and the highest lead and execution numbers it holds. */
export interface ClientLedger {
  seen: Record<string, string>;
  leads: number;
  executions: number;
}

export interface RunResult {
  execution: Execution;
  row: SheetRow | null;
  notification: NotificationEntry | null;
}

const MAX_LEDGER_ENTRIES = 500;
const EMPTY_LEDGER: ClientLedger = { seen: {}, leads: 0, executions: 0 };

const globalSeed = globalThis as unknown as { __leadflowSeed?: Promise<SeedState> };

async function buildSeed(): Promise<SeedState> {
  const state: SeedState = { executions: [], sheet: [], notifications: [], seen: new Map(), leadCount: 0, executionCount: 0 };
  // Seeds always run through the demo adapters, so booting the app never calls an outside API.
  const adapters = demoAdapters(state.sheet);
  for (const item of SEED_LEADS) {
    const at = Date.now() - item.minutesAgo * 60_000;
    let tick = 0;
    const execution = await runPipeline(item.payload, item.trigger, {
      ...adapters,
      ledger: {
        seen: state.seen,
        notifications: state.notifications,
        nextLeadId: () => leadIdFor(++state.leadCount),
        nextExecutionId: () => ++state.executionCount,
      },
      now: () => at + tick++ * 3,
    });
    state.executions.unshift(execution);
  }
  return state;
}

export function leadIdFor(n: number) {
  return `LF-${String(n).padStart(4, "0")}`;
}

export function getSeedState(): Promise<SeedState> {
  globalSeed.__leadflowSeed ??= buildSeed();
  return globalSeed.__leadflowSeed;
}

/** Drops the cached seed. Tests use it to stand in for a fresh server instance. */
export function resetServerState() {
  globalSeed.__leadflowSeed = undefined;
}

const nonNegInt = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 100_000 ? v : 0);

/** The ledger arrives from the browser, so it is untrusted: keep only well-formed, bounded entries. */
export function parseClientLedger(input: unknown): ClientLedger {
  if (!input || typeof input !== "object" || Array.isArray(input)) return EMPTY_LEDGER;
  const raw = input as Record<string, unknown>;
  const seen: Record<string, string> = {};
  if (raw.seen && typeof raw.seen === "object" && !Array.isArray(raw.seen)) {
    for (const [key, value] of Object.entries(raw.seen as Record<string, unknown>).slice(0, MAX_LEDGER_ENTRIES)) {
      if (key.length <= 254 && typeof value === "string" && /^LF-\d{1,6}$/.test(value)) seen[key] = value;
    }
  }
  return { seen, leads: nonNegInt(raw.leads), executions: nonNegInt(raw.executions) };
}

export async function submitLead(raw: RawLead, trigger: Trigger, client: ClientLedger = EMPTY_LEDGER): Promise<RunResult> {
  const seed = await getSeedState();
  // Sized to the rows that already exist, so the in-memory sheet reports the right row number.
  const existingRows = Math.max(seed.leadCount, client.leads);
  const rows: SheetRow[] = new Array(existingRows);
  const notifications: NotificationEntry[] = [];
  // Seed entries win over client entries, so a browser cannot rename a seeded lead.
  const seen = new Map([...Object.entries(client.seen), ...seed.seen]);
  const ledger: PipelineLedger = {
    seen,
    notifications,
    nextLeadId: () => leadIdFor(Math.max(seed.leadCount, client.leads) + 1),
    nextExecutionId: () => Math.max(seed.executionCount, client.executions) + 1,
  };
  const execution = await runPipeline(raw, trigger, { ...buildAdapters(rows), ledger });
  return { execution, row: rows[existingRows] ?? null, notification: notifications[0] ?? null };
}

export async function getSeedExecution(id: number): Promise<Execution | undefined> {
  const seed = await getSeedState();
  return seed.executions.find((e) => e.id === id);
}
