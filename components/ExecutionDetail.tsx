import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { BUDGET_LABELS, CATEGORY_LABELS } from "@/lib/constants";
import type { Budget, Execution, ScoreResult, StepRun } from "@/lib/types";
import { StatusBadge, TierBadge, formatMs, formatTime } from "./Badges";
import { JsonView } from "./JsonView";
import { RouteLine } from "./RouteLine";

function StepPanel({ step, index }: { step: StepRun; index: number }) {
  const ran = step.status !== "skipped";
  return (
    <details
      id={`step-${step.key}`}
      open={ran}
      className={`group scroll-mt-6 rounded-[14px] border-[2.5px] bg-surface ${
        ran ? "border-ink shadow-[4px_4px_0_var(--ink)]" : "border-dashed border-ink-3"
      } ${step.status === "error" ? "shadow-[4px_4px_0_var(--coral)]" : ""}`}
    >
      <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 rounded-[12px] px-4 py-3 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <span className="font-mono text-sm font-bold tabular-nums">{String(index + 1).padStart(2, "0")}</span>
        <span className="text-lg font-bold text-ink">{step.name}</span>
        <StatusBadge status={step.status} />
        <span className="ml-auto flex items-center gap-3 font-mono text-xs text-ink-2">
          {step.adapter && <span className="rounded-md border-2 border-ink bg-surface-2 px-1.5 py-px text-ink">{step.adapter}</span>}
          {ran && <span className="tabular-nums">{formatMs(step.durationMs)}</span>}
          <ChevronDown size={18} strokeWidth={2.6} aria-hidden className="text-ink transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="border-t-2 border-ink px-4 py-4">
        {step.note && <p className="mb-3 text-sm font-medium text-ink-2">{step.note}</p>}
        {step.error && (
          <p className="mb-3 rounded-lg border-2 border-ink bg-coral p-2 text-sm font-semibold text-ink">{step.error}</p>
        )}
        {ran ? (
          <>
            <p className="mb-3 font-mono text-xs text-ink-3">Started {formatTime(step.startedAt)}</p>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
              <JsonView label="Input" value={step.input} />
              <JsonView label="Output" value={step.output} />
            </div>
          </>
        ) : (
          <p className="text-sm text-ink-3">This step did not run because an earlier step ended the flow.</p>
        )}
      </div>
    </details>
  );
}

const RUN_PILL = { success: "bg-green", stopped: "bg-yellow", error: "bg-coral" } as const;

function runSummary(e: Execution) {
  const passed = e.steps.filter((s) => s.status === "success").length;
  if (e.status === "success" && passed === e.steps.length) return `all ${passed} steps passed`;
  if (e.status === "error") return `${passed} of ${e.steps.length} passed, one failed`;
  return `${passed} of ${e.steps.length} passed`;
}

function ScoreCard({ score }: { score: ScoreResult }) {
  return (
    <section aria-labelledby="score-title" className="nb-card bg-yellow p-5 sm:p-6">
      <h2 id="score-title" className="nb-label">Score breakdown</h2>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-[64px] leading-none font-bold tracking-[-0.04em] tabular-nums">{score.score}</p>
        <div className="pb-1 text-right">
          <TierBadge tier={score.tier} />
          {score.route && <p className="mt-1 text-sm font-semibold">to {score.route.desk}</p>}
        </div>
      </div>
      <ul className="mt-4 grid gap-1.5 border-t-2 border-ink pt-3 text-sm font-semibold">
        {score.breakdown.map((r) => (
          <li key={r.rule} className="flex justify-between gap-3">
            <span>{r.rule}</span>
            <span className="font-mono tabular-nums">
              {r.points > 0 ? "+" : ""}
              {r.points}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SlackCard({ channel, text }: { channel: string; text: string }) {
  const mention = text.startsWith("<!here> ");
  const body = mention ? text.slice("<!here> ".length) : text;
  const colon = body.indexOf(":");
  return (
    <section aria-labelledby="slack-title" className="on-dark rounded-[18px] border-[2.5px] border-ink bg-ink p-5 text-white shadow-[6px_6px_0_var(--coral)] sm:p-6">
      <h2 id="slack-title" className="nb-label text-yellow">{channel}</h2>
      <div className="mt-3.5 flex gap-3">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-yellow font-bold text-ink">LF</span>
        <p className="text-[15px] leading-normal">
          {mention && <span className="mr-1 rounded bg-yellow px-1 font-bold text-ink">@here</span>}
          {colon > 0 ? (
            <>
              <strong>{body.slice(0, colon + 1)}</strong>
              {body.slice(colon + 1)}
            </>
          ) : (
            body
          )}
        </p>
      </div>
    </section>
  );
}

function LeadCard({ e, message, budget }: { e: Execution; message: string | null; budget: string | null }) {
  return (
    <section aria-labelledby="lead-title" className="nb-card p-5 sm:p-6">
      <h2 id="lead-title" className="nb-label">The lead</h2>
      <p className="mt-2 text-2xl leading-tight font-bold tracking-[-0.02em] break-words">{e.lead.name || "Unnamed submission"}</p>
      <p className="mt-0.5 font-medium break-words text-ink-2">
        {[e.lead.company, budget].filter(Boolean).join(" · ") || "No company given"}
      </p>
      <p className="mt-1 font-mono text-xs break-all text-ink-2">{e.lead.email || "No email"}</p>
      {message && (
        <p className="mt-3.5 rounded-xl border-2 border-dashed border-ink bg-surface-2 p-3 text-sm leading-relaxed break-words">
          {message}
        </p>
      )}
    </section>
  );
}

function pick<T>(obj: unknown, key: string): T | null {
  return obj && typeof obj === "object" && key in obj ? ((obj as Record<string, unknown>)[key] as T) : null;
}

export function ExecutionDetail({ execution: e }: { execution: Execution }) {
  const byKey = Object.fromEntries(e.steps.map((s) => [s.key, s]));
  const scoreStep = byKey.score;
  const score = scoreStep?.status === "success" ? (scoreStep.output as ScoreResult) : null;
  const notify = byKey.notify;
  const slack =
    notify?.status === "success" ? { channel: pick<string>(notify.input, "channel"), text: pick<string>(pick(notify.input, "payload"), "text") } : null;
  const validLead = pick<Record<string, unknown>>(byKey.validate?.output, "lead");
  const message = validLead ? pick<string>(validLead, "message") : null;
  const budgetKey = validLead ? pick<Budget>(validLead, "budget") : null;
  const budget = budgetKey ? (BUDGET_LABELS[budgetKey] ?? budgetKey) : null;

  return (
    <article>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <span className={`nb-pill ${RUN_PILL[e.status]}`}>
            Run #{e.id} · {runSummary(e)}
          </span>
          <h1 className="mt-4 text-[34px] leading-none font-bold tracking-[-0.035em] break-words text-ink sm:text-5xl">
            {e.lead.name || "Unnamed submission"}
            {e.lead.company && <span className="text-ink-3">, {e.lead.company}</span>}
          </h1>
          <p className="mt-2 font-mono text-sm text-ink-2">
            {e.trigger} trigger · {formatTime(e.startedAt)}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-x-5 gap-y-1 rounded-[14px] border-[2.5px] border-ink bg-surface px-4 py-3 text-sm shadow-[4px_4px_0_var(--ink)]">
          <dt className="nb-label text-[11px] text-ink-2">Status</dt>
          <dt className="nb-label text-[11px] text-ink-2">Score</dt>
          <dt className="nb-label text-[11px] text-ink-2">Total time</dt>
          <dd><StatusBadge status={e.status} /></dd>
          <dd className="flex items-center gap-2 font-bold tabular-nums">{e.score ?? "None"} {e.tier && <TierBadge tier={e.tier} />}</dd>
          <dd className="font-mono font-bold tabular-nums">{formatMs(e.durationMs)}</dd>
        </dl>
      </div>
      {e.statusReason && (
        <p
          className={`mt-5 rounded-xl border-[2.5px] border-ink p-3 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink)] ${
            e.status === "error" ? "bg-coral" : "bg-yellow"
          }`}
        >
          {e.statusReason}
        </p>
      )}

      <section aria-label="Workflow" className="mt-8">
        <RouteLine steps={e.steps} tier={e.tier} />
      </section>

      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {e.category && (
          <span className="font-medium text-ink-2">
            Category: <span className="font-bold text-ink">{CATEGORY_LABELS[e.category]}</span>
          </span>
        )}
        {e.leadId && <Link href="/sheet" className="nb-link">Row {e.leadId} in the sheet</Link>}
        {e.steps.some((s) => s.key === "notify" && s.status === "success") && (
          <Link href="/notifications" className="nb-link">Alert in the notification log</Link>
        )}
      </div>

      <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] items-start gap-5">
        <LeadCard e={e} message={message} budget={budget} />
        {score && <ScoreCard score={score} />}
        {slack?.channel && slack.text && <SlackCard channel={slack.channel} text={slack.text} />}
      </div>

      <h2 className="mt-12 text-2xl font-bold tracking-[-0.02em]">Step by step</h2>
      <p className="mt-1 text-ink-2">Each step with the data that went in and came out.</p>
      <section aria-label="Steps" className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4">
        {e.steps.map((s, i) => (
          <StepPanel key={s.key} step={s} index={i} />
        ))}
      </section>
    </article>
  );
}

export function ExecutionNotFound() {
  return (
    <div className="nb-card max-w-lg p-6">
      <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Nothing at this stop</h1>
      <p className="mt-2 text-ink-2">
        That execution is not in this browser. Demo runs are kept in the browser that made them, so they do not show up on another device or after clearing site data.
      </p>
      <Link href="/executions" className="nb-btn nb-btn-sm mt-5">
        Back to executions
      </Link>
    </div>
  );
}
