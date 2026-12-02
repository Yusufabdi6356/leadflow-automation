"use client";

import Link from "next/link";
import { Hash, RotateCcw } from "lucide-react";
import { BUDGET_LABELS, CATEGORY_LABELS, SHEET_COLUMNS } from "@/lib/constants";
import { clearLocalState, useLocalState } from "@/lib/demoState";
import type { Execution, NotificationEntry, SheetRow, StepRun } from "@/lib/types";
import { StatusBadge, TierBadge, formatMs, formatTime } from "./Badges";
import { ExecutionDetail, ExecutionNotFound } from "./ExecutionDetail";
import { SlackPreview } from "./SlackPreview";
import { JsonView } from "./JsonView";

/* Merging --------------------------------------------------------------- */

function byIdDesc(seed: Execution[], local: Execution[]) {
  const map = new Map<number, Execution>();
  for (const e of seed) map.set(e.id, e);
  for (const e of local) if (!map.has(e.id)) map.set(e.id, e);
  return [...map.values()].sort((a, b) => b.id - a.id);
}

/* Executions list --------------------------------------------------------- */

const MINI: Record<StepRun["status"], string> = {
  success: "bg-brand",
  stopped: "bg-amber",
  error: "bg-red",
  skipped: "bg-line-strong",
};

function MiniLine({ steps }: { steps: StepRun[] }) {
  return (
    <span className="flex items-center" aria-label={steps.map((s) => `${s.name}: ${s.status}`).join(", ")} role="img">
      {steps.map((s, i) => (
        <span key={s.key} className="flex items-center">
          {i > 0 && <span className={`h-[2px] w-2 ${s.status === "skipped" ? "bg-line-strong" : "bg-brand"}`} />}
          <span className={`h-2 w-2 rounded-full ${MINI[s.status]}`} />
        </span>
      ))}
    </span>
  );
}

export function ResetLocalRuns() {
  const local = useLocalState();
  if (!local || local.executions.length === 0) return null;
  return (
    <button
      type="button"
      onClick={clearLocalState}
      className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface px-3 py-2.5 text-sm font-semibold text-ink-2 hover:border-brand hover:text-brand"
    >
      <RotateCcw size={15} aria-hidden /> Clear my runs ({local.executions.length})
    </button>
  );
}

export function ExecutionsList({ seed }: { seed: Execution[] }) {
  const local = useLocalState();
  const executions = byIdDesc(seed, local?.executions ?? []);
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Pipeline executions, newest first</caption>
          <thead className="border-b border-line bg-surface-2 text-xs text-ink-2">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Run</th>
              <th scope="col" className="px-4 py-3 font-semibold">Lead</th>
              <th scope="col" className="px-4 py-3 font-semibold">Steps</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Score</th>
              <th scope="col" className="px-4 py-3 font-semibold">Category</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {executions.map((e) => (
              <tr key={e.id} className="group border-b border-line last:border-0 hover:bg-brand-tint/50">
                <td className="px-4 py-3">
                  <Link href={`/executions/${e.id}`} className="font-semibold text-brand underline-offset-4 group-hover:underline">#{e.id}</Link>
                  <p className="text-xs text-ink-3">{e.trigger}</p>
                </td>
                <td className="max-w-[260px] px-4 py-3">
                  <p className="truncate font-medium text-ink">{e.lead.name || "No name"}</p>
                  <p className="truncate text-xs text-ink-3">{e.lead.company || e.lead.email}</p>
                </td>
                <td className="px-4 py-3"><MiniLine steps={e.steps} /></td>
                <td className="px-4 py-3">
                  <StatusBadge status={e.status} />
                  {e.statusReason && <p className="max-w-[200px] truncate text-xs text-ink-3" title={e.statusReason}>{e.statusReason}</p>}
                </td>
                <td className="px-4 py-3">
                  {e.score !== null ? <span className="flex items-center gap-2 tabular-nums"><span className="font-semibold">{e.score}</span><TierBadge tier={e.tier} /></span> : <span className="text-ink-3">None</span>}
                </td>
                <td className="px-4 py-3 text-ink-2">{e.category ? CATEGORY_LABELS[e.category] : "None"}</td>
                <td className="px-4 py-3 text-right text-xs whitespace-nowrap text-ink-3">
                  <p className="tabular-nums">{formatMs(e.durationMs)}</p>
                  <p>{formatTime(e.startedAt)}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:hidden">
        {executions.map((e) => (
          <li key={e.id}>
            <Link href={`/executions/${e.id}`} className="block rounded-lg border border-line bg-surface p-4 hover:border-brand">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-brand">#{e.id} <span className="font-normal text-ink-3">{e.trigger}</span></p>
                  <p className="truncate font-medium text-ink">{e.lead.name || "No name"}</p>
                  <p className="truncate text-xs text-ink-3">{e.lead.company || e.lead.email}</p>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <MiniLine steps={e.steps} />
                {e.score !== null && <span className="flex items-center gap-2 text-sm tabular-nums"><span className="font-semibold">{e.score}</span><TierBadge tier={e.tier} /></span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/* Execution detail -------------------------------------------------------- */

export function ExecutionView({ id, seed }: { id: number; seed: Execution | null }) {
  const local = useLocalState();
  if (seed) return <ExecutionDetail execution={seed} />;
  if (!local) return <div className="h-96 animate-pulse rounded-lg bg-surface" aria-label="Loading execution" />;
  const found = local.executions.find((e) => e.id === id);
  return found ? <ExecutionDetail execution={found} /> : <ExecutionNotFound />;
}

/* Sheet ------------------------------------------------------------------- */

export function SheetView({ seedRows, seedExecutions }: { seedRows: SheetRow[]; seedExecutions: Execution[] }) {
  const local = useLocalState();
  const seedIds = new Set(seedRows.map((r) => r.leadId));
  const all = [...seedRows, ...(local?.sheet ?? []).filter((r) => !seedIds.has(r.leadId))];
  const rows = [...all].reverse();
  const execFor = new Map(
    [...seedExecutions, ...(local?.executions ?? [])].filter((e) => e.leadId).map((e) => [e.leadId as string, e.id]),
  );
  if (rows.length === 0) {
    return <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-ink-2">The sheet is empty. Send the form to add the first row.</p>;
  }
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Leads sheet, scrolls sideways">
        <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
          <caption className="sr-only">Leads sheet, newest row first</caption>
          <thead>
            <tr className="bg-surface-2 text-xs text-ink-2">
              <th scope="col" className="sticky left-0 z-10 w-12 border-r border-b border-line bg-surface-2 px-2 py-2 text-center font-normal text-ink-3">#</th>
              {SHEET_COLUMNS.map((c) => (
                <th key={c} scope="col" className="border-r border-b border-line px-3 py-2 font-semibold whitespace-nowrap last:border-r-0">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const rowNumber = rows.length - i + 1;
              const execId = execFor.get(r.leadId);
              return (
                <tr key={r.leadId} data-lead-id={r.leadId} className={`hover:bg-brand-tint/50 ${r.tier === "hot" ? "bg-amber-tint/40" : ""}`}>
                  <th scope="row" className="sticky left-0 z-10 border-r border-b border-line bg-surface-2 px-2 py-2 text-center text-xs font-normal text-ink-3 tabular-nums">{rowNumber}</th>
                  <td className="border-r border-b border-line px-3 py-2 text-xs whitespace-nowrap text-ink-2">{formatTime(r.timestamp)}</td>
                  <td className="border-r border-b border-line px-3 py-2 font-semibold whitespace-nowrap">
                    {execId ? <Link className="text-brand underline-offset-4 hover:underline" href={`/executions/${execId}`}>{r.leadId}</Link> : r.leadId}
                  </td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap">{r.name}</td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap text-ink-2">{r.email}</td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap">{r.company || <span className="text-ink-3">blank</span>}</td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap text-ink-2">{r.domain}</td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap">{BUDGET_LABELS[r.budget]}</td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap">{CATEGORY_LABELS[r.category]}</td>
                  <td className="border-r border-b border-line px-3 py-2 capitalize">{r.priority}</td>
                  <td className="border-r border-b border-line px-3 py-2 text-right font-semibold tabular-nums">{r.score}</td>
                  <td className="border-r border-b border-line px-3 py-2"><TierBadge tier={r.tier} /></td>
                  <td className="border-r border-b border-line px-3 py-2 whitespace-nowrap">{r.desk}</td>
                  <td className="min-w-[280px] border-r border-b border-line px-3 py-2 text-ink-2">{r.summary}</td>
                  <td className="border-b border-line px-3 py-2 text-ink-3">{r.source}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-2 text-xs text-ink-3">{rows.length} rows. Row 1 is the header, as in the real sheet.</p>
    </div>
  );
}

/* Notifications ----------------------------------------------------------- */

export function NotificationsView({ seed }: { seed: NotificationEntry[] }) {
  const local = useLocalState();
  const seedIds = new Set(seed.map((n) => n.id));
  const notifications = [...(local?.notifications ?? []).filter((n) => !seedIds.has(n.id)), ...seed];
  if (notifications.length === 0) {
    return <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-ink-2">No alerts yet. A routed lead posts one here.</p>;
  }
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {notifications.map((n) => (
        <li key={n.id} data-lead-id={n.leadId} className={`rounded-lg border bg-surface ${n.tier === "hot" ? "border-amber" : "border-line"}`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-4 py-2 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-ink"><Hash size={14} aria-hidden />{n.channel.replace(/^#/, "")}</span>
            <TierBadge tier={n.tier} />
            <span className="text-ink-3">{n.adapter === "slack" ? (n.delivered ? "Posted to Slack" : "Slack post failed") : "Logged (demo, not sent)"}</span>
            <Link href={`/executions/${n.executionId}`} className="ml-auto font-semibold text-brand underline-offset-4 hover:underline">
              {n.leadId}, execution #{n.executionId}
            </Link>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <SlackPreview n={n} />
            <details className="min-w-0 lg:border-l lg:border-line lg:pl-4">
              <summary className="cursor-pointer text-sm font-semibold text-brand">Webhook payload</summary>
              <div className="mt-2"><JsonView label="POST body" value={n.payload} /></div>
            </details>
          </div>
        </li>
      ))}
    </ol>
  );
}
