import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/constants";
import type { Execution, StepRun } from "@/lib/types";
import { StatusBadge, TierBadge, formatMs, formatTime } from "./Badges";
import { JsonView } from "./JsonView";
import { RouteLine } from "./RouteLine";

function StepPanel({ step, index }: { step: StepRun; index: number }) {
  const ran = step.status !== "skipped";
  return (
    <details id={`step-${step.key}`} open={ran} className="group scroll-mt-6 rounded-lg border border-line bg-surface open:shadow-[0_1px_0_var(--line)]">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-4 py-3 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <span className="w-6 text-sm text-ink-3 tabular-nums">{index + 1}</span>
        <span className="font-display text-lg font-semibold text-ink">{step.name}</span>
        <StatusBadge status={step.status} />
        <span className="ml-auto flex items-center gap-3 text-xs text-ink-3">
          {step.adapter && <span className="rounded-sm bg-surface-2 px-1.5 py-0.5 text-ink-2 ring-1 ring-line">{step.adapter}</span>}
          {ran && <span className="tabular-nums">{formatMs(step.durationMs)}</span>}
          <ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="border-t border-line px-4 py-4">
        {step.note && <p className="mb-3 text-sm text-ink-2">{step.note}</p>}
        {step.error && <p className="mb-3 rounded-md bg-red-tint p-2 text-sm text-red">{step.error}</p>}
        {ran ? (
          <>
            <p className="mb-3 text-xs text-ink-3">Started {formatTime(step.startedAt)}</p>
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

export function ExecutionDetail({ execution: e }: { execution: Execution }) {
  return (
    <article>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-ink-3">
            Execution #{e.id}, {e.trigger} trigger, {formatTime(e.startedAt)}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight break-words text-ink">
            {e.lead.name || "Unnamed submission"}
            {e.lead.company && <span className="text-ink-3">, {e.lead.company}</span>}
          </h1>
          <p className="text-ink-2 break-all">{e.lead.email || "No email"}</p>
        </div>
        <dl className="grid grid-cols-3 gap-x-6 gap-y-1 text-sm">
          <dt className="text-xs text-ink-3">Status</dt>
          <dt className="text-xs text-ink-3">Score</dt>
          <dt className="text-xs text-ink-3">Total time</dt>
          <dd><StatusBadge status={e.status} /></dd>
          <dd className="flex items-center gap-2 font-semibold tabular-nums">{e.score ?? "None"} <TierBadge tier={e.tier} /></dd>
          <dd className="font-semibold tabular-nums">{formatMs(e.durationMs)}</dd>
        </dl>
      </div>
      {e.statusReason && (
        <p className={`mt-4 rounded-md border-l-4 p-3 text-sm ${e.status === "error" ? "border-red bg-red-tint text-red" : "border-amber bg-amber-tint text-ink"}`}>
          {e.statusReason}
        </p>
      )}
      <div className="mt-6">
        <RouteLine steps={e.steps} tier={e.tier} />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {e.category && <span className="text-ink-2">Category: <span className="font-semibold text-ink">{CATEGORY_LABELS[e.category]}</span></span>}
        {e.leadId && <Link href="/sheet" className="font-semibold text-brand underline-offset-4 hover:underline">Row {e.leadId} in the sheet</Link>}
        {e.steps.some((s) => s.key === "notify" && s.status === "success") && (
          <Link href="/notifications" className="font-semibold text-brand underline-offset-4 hover:underline">Alert in the notification log</Link>
        )}
      </div>
      <section aria-label="Steps" className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3">
        {e.steps.map((s, i) => (
          <StepPanel key={s.key} step={s} index={i} />
        ))}
      </section>
    </article>
  );
}

export function ExecutionNotFound() {
  return (
    <div className="max-w-lg py-6">
      <h1 className="font-display text-3xl font-semibold text-ink">Nothing at this stop</h1>
      <p className="mt-2 text-ink-2">
        That execution is not in this browser. Demo runs are kept in the browser that made them, so they do not show up on another device or after clearing site data.
      </p>
      <Link href="/executions" className="mt-4 inline-block font-semibold text-brand underline-offset-4 hover:underline">
        Back to executions
      </Link>
    </div>
  );
}
