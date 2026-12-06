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
  success: "bg-green border-ink",
  stopped: "bg-yellow border-ink",
  error: "bg-coral border-ink",
  skipped: "bg-surface border-ink-3 border-dashed",
};

function MiniLine({ steps }: { steps: StepRun[] }) {
  return (
    <span className="flex items-center" aria-label={steps.map((s) => `${s.name}: ${s.status}`).join(", ")} role="img">
      {steps.map((s, i) => (
        <span key={s.key} className="flex items-center">
          {i > 0 && <span className={`h-[2px] w-2 ${s.status === "skipped" ? "bg-ink-3" : "bg-ink"}`} />}
          <span className={`h-3 w-3 rounded-full border-2 ${MINI[s.status]}`} />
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
      className="nb-btn nb-btn-sm"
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
      <div className="nb-card hidden overflow-hidden md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Pipeline executions, newest first</caption>
          <thead className="border-b-[2.5px] border-ink bg-ink text-white">
            <tr>
              <th scope="col" className="nb-label px-4 py-3 text-[11px]">Run</th>
              <th scope="col" className="nb-label px-4 py-3 text-[11px]">Lead</th>
              <th scope="col" className="nb-label px-4 py-3 text-[11px]">Steps</th>
              <th scope="col" className="nb-label px-4 py-3 text-[11px]">Status</th>
              <th scope="col" className="nb-label px-4 py-3 text-[11px]">Score</th>
              <th scope="col" className="nb-label px-4 py-3 text-[11px]">Category</th>
              <th scope="col" className="nb-label px-4 py-3 text-right text-[11px]">Time</th>
            </tr>
          </thead>
          <tbody>
            {executions.map((e) => (
              <tr key={e.id} className="group border-b-2 border-ink last:border-0 hover:bg-yellow/30">
                <td className="px-4 py-3">
                  <Link href={`/executions/${e.id}`} className="nb-link font-mono">#{e.id}</Link>
                  <p className="font-mono text-xs text-ink-3">{e.trigger}</p>
                </td>
                <td className="max-w-[260px] px-4 py-3">
                  <p className="truncate font-bold text-ink">{e.lead.name || "No name"}</p>
                  <p className="truncate text-xs text-ink-3">{e.lead.company || e.lead.email}</p>
                </td>
                <td className="px-4 py-3"><MiniLine steps={e.steps} /></td>
                <td className="px-4 py-3">
                  <StatusBadge status={e.status} />
                  {e.statusReason && <p className="max-w-[200px] truncate text-xs text-ink-3" title={e.statusReason}>{e.statusReason}</p>}
                </td>
                <td className="px-4 py-3">
                  {e.score !== null ? <span className="flex items-center gap-2 tabular-nums"><span className="font-mono font-bold">{e.score}</span><TierBadge tier={e.tier} /></span> : <span className="text-ink-3">None</span>}
                </td>
                <td className="px-4 py-3 text-ink-2">{e.category ? CATEGORY_LABELS[e.category] : "None"}</td>
                <td className="px-4 py-3 text-right font-mono text-xs whitespace-nowrap text-ink-3">
                  <p className="font-bold text-ink tabular-nums">{formatMs(e.durationMs)}</p>
                  <p>{formatTime(e.startedAt)}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:hidden">
        {executions.map((e) => (
          <li key={e.id}>
            <Link href={`/executions/${e.id}`} className="nb-card-sm block p-4 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_var(--ink)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono font-bold text-ink">#{e.id} <span className="font-normal text-ink-3">{e.trigger}</span></p>
                  <p className="mt-1 truncate font-bold text-ink">{e.lead.name || "No name"}</p>
                  <p className="truncate text-xs text-ink-3">{e.lead.company || e.lead.email}</p>
                </div>
                <StatusBadge status={e.status} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <MiniLine steps={e.steps} />
                {e.score !== null && <span className="flex items-center gap-2 text-sm tabular-nums"><span className="font-mono font-bold">{e.score}</span><TierBadge tier={e.tier} /></span>}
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
  if (!local) return <div className="nb-card h-96 animate-pulse" aria-label="Loading execution" />;
  const found = local.executions.find((e) => e.id === id);
  return found ? <ExecutionDetail execution={found} /> : <ExecutionNotFound />;
}

/* Sheet ------------------------------------------------------------------- */

// Index of the Name column in SHEET_COLUMNS; it stays pinned beside the row number while the sheet scrolls.
const NAME_COL = 2;

export function SheetView({ seedRows, seedExecutions }: { seedRows: SheetRow[]; seedExecutions: Execution[] }) {
  const local = useLocalState();
  const seedIds = new Set(seedRows.map((r) => r.leadId));
  const all = [...seedRows, ...(local?.sheet ?? []).filter((r) => !seedIds.has(r.leadId))];
  const rows = [...all].reverse();
  const execFor = new Map(
    [...seedExecutions, ...(local?.executions ?? [])].filter((e) => e.leadId).map((e) => [e.leadId as string, e.id]),
  );
  if (rows.length === 0) {
    return <p className="rounded-2xl border-[2.5px] border-dashed border-ink bg-surface p-8 text-center font-medium text-ink-2">The sheet is empty. Send the form to add the first row.</p>;
  }
  return (
    <div className="nb-card overflow-hidden">
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Leads sheet, scrolls sideways">
        <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
          <caption className="sr-only">Leads sheet, newest row first</caption>
          <thead>
            <tr className="bg-ink text-xs text-white">
              <th scope="col" className="sticky left-0 z-10 w-12 border-r-2 border-b-2 border-ink bg-ink px-2 py-2.5 text-center font-mono font-normal text-yellow">#</th>
              {SHEET_COLUMNS.map((c, i) => (
                <th key={c} scope="col" className={`border-r border-b-2 border-r-white/25 border-b-ink px-3 py-2.5 font-mono font-bold whitespace-nowrap last:border-r-0 ${i === NAME_COL ? "sticky left-12 z-10 bg-ink shadow-[2px_0_0_var(--ink)]" : ""}`}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const rowNumber = rows.length - i + 1;
              const execId = execFor.get(r.leadId);
              return (
                <tr key={r.leadId} data-lead-id={r.leadId} className={`hover:bg-yellow/30 ${r.tier === "hot" ? "bg-coral/15" : ""}`}>
                  <th scope="row" className="sticky left-0 z-10 border-r-2 border-b border-ink bg-surface-2 px-2 py-2 text-center font-mono text-xs font-normal text-ink-2 tabular-nums">{rowNumber}</th>
                  <td className="border-r border-b border-ink/20 px-3 py-2 text-xs whitespace-nowrap text-ink-2">{formatTime(r.timestamp)}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 font-semibold whitespace-nowrap">
                    {execId ? <Link className="nb-link font-mono" href={`/executions/${execId}`}>{r.leadId}</Link> : <span className="font-mono">{r.leadId}</span>}
                  </td>
                  <td className="sticky left-12 z-10 border-r-2 border-b border-r-ink border-b-ink/20 bg-surface px-3 py-2 font-semibold whitespace-nowrap">{r.name}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 whitespace-nowrap text-ink-2">{r.email}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 whitespace-nowrap">{r.company || <span className="text-ink-3">blank</span>}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 whitespace-nowrap text-ink-2">{r.domain}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 whitespace-nowrap">{BUDGET_LABELS[r.budget]}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 whitespace-nowrap">{CATEGORY_LABELS[r.category]}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 capitalize">{r.priority}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 text-right font-mono font-bold tabular-nums">{r.score}</td>
                  <td className="border-r border-b border-ink/20 px-3 py-2"><TierBadge tier={r.tier} /></td>
                  <td className="border-r border-b border-ink/20 px-3 py-2 whitespace-nowrap">{r.desk}</td>
                  <td className="min-w-[280px] border-r border-b border-ink/20 px-3 py-2 text-ink-2">{r.summary}</td>
                  <td className="border-b border-ink/20 px-3 py-2 font-mono text-xs text-ink-2">{r.source}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t-2 border-ink bg-surface-2 px-4 py-2.5 font-mono text-xs text-ink-2">{rows.length} rows. Row 1 is the header, as in the real sheet. <span className="xl:hidden">Scroll sideways for all {SHEET_COLUMNS.length} columns →</span></p>
    </div>
  );
}

/* Notifications ----------------------------------------------------------- */

export function NotificationsView({ seed }: { seed: NotificationEntry[] }) {
  const local = useLocalState();
  const seedIds = new Set(seed.map((n) => n.id));
  const notifications = [...(local?.notifications ?? []).filter((n) => !seedIds.has(n.id)), ...seed];
  if (notifications.length === 0) {
    return <p className="rounded-2xl border-[2.5px] border-dashed border-ink bg-surface p-8 text-center font-medium text-ink-2">No alerts yet. A routed lead posts one here.</p>;
  }
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-6">
      {notifications.map((n) => (
        <li key={n.id} data-lead-id={n.leadId} className="nb-card">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-ink px-4 py-3 text-sm">
            <span className="inline-flex items-center gap-1 font-mono font-bold text-ink"><Hash size={14} strokeWidth={2.6} aria-hidden />{n.channel.replace(/^#/, "")}</span>
            <TierBadge tier={n.tier} />
            <span className="font-medium text-ink-2">{n.adapter === "slack" ? (n.delivered ? "Posted to Slack" : "Slack post failed") : "Logged (demo, not sent)"}</span>
            <Link href={`/executions/${n.executionId}`} className="nb-link ml-auto inline-flex min-h-11 items-center font-mono text-xs sm:text-sm">
              {n.leadId}, execution #{n.executionId}
            </Link>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <SlackPreview n={n} />
            <details className="min-w-0 lg:border-l-2 lg:border-ink lg:pl-5">
              <summary className="nb-btn nb-btn-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">Webhook payload</summary>
              <div className="mt-4"><JsonView label="POST body" value={n.payload} /></div>
            </details>
          </div>
        </li>
      ))}
    </ol>
  );
}
