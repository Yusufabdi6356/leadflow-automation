import type { CSSProperties } from "react";
import type { StepKey, StepRun, Tier } from "@/lib/types";
import { formatMs } from "./Badges";

/** Fill per step kind: entry and storage white, checks blue, enrichment and AI green, score yellow, alert coral. */
const KIND: Record<StepKey, { fill: string; tag: string }> = {
  trigger: { fill: "bg-surface", tag: "Trigger" },
  validate: { fill: "bg-blue", tag: "Check" },
  dedupe: { fill: "bg-blue", tag: "Check" },
  enrich: { fill: "bg-green", tag: "Enrich" },
  classify: { fill: "bg-green", tag: "AI" },
  score: { fill: "bg-yellow", tag: "Score" },
  sheet: { fill: "bg-surface", tag: "Sheet" },
  notify: { fill: "bg-coral", tag: "Slack" },
};

function get(obj: unknown, ...path: string[]): unknown {
  let cur = obj;
  for (const p of path) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

/** One short line of real data per step, taken from its input or output. */
export function stepDetail(s: StepRun): string {
  if (s.status === "skipped") return "not run";
  if (s.status === "error") return s.adapter || "step error";
  switch (s.key) {
    case "trigger":
      return s.adapter || "received";
    case "validate": {
      if (get(s.output, "valid") === true) return "fields ok";
      const errs = get(s.output, "errors");
      const n = errs && typeof errs === "object" ? Object.keys(errs).length : 0;
      return `${n} field${n === 1 ? "" : "s"} invalid`;
    }
    case "dedupe": {
      const dup = get(s.output, "duplicateOf");
      return typeof dup === "string" ? `matches ${dup}` : "new email";
    }
    case "enrich": {
      const domain = get(s.output, "domain");
      const hint = get(s.output, "industryHint");
      return [domain, hint].filter((v) => typeof v === "string" && v).join(" · ") || "enriched";
    }
    case "classify": {
      const cat = get(s.output, "category");
      const pri = get(s.output, "priority");
      return [cat, pri].filter((v) => typeof v === "string").join(" · ");
    }
    case "score": {
      const score = get(s.output, "score");
      const tier = get(s.output, "tier");
      return typeof score === "number" ? `${score} · ${tier}` : "scored";
    }
    case "sheet": {
      const id = get(s.input, "leadId");
      return typeof id === "string" ? `row ${id}` : "row added";
    }
    case "notify": {
      const channel = get(s.output, "channel");
      const adapter = get(s.output, "adapter");
      return typeof channel === "string" ? `${channel} ${adapter === "slack" ? "sent" : "logged"}` : "sent";
    }
  }
}

function fillFor(s: StepRun) {
  if (s.status === "error") return "bg-coral";
  if (s.status === "skipped") return "bg-surface";
  return KIND[s.key].fill;
}

function StateTag({ s }: { s: StepRun }) {
  if (s.status === "success" || s.status === "skipped") return null;
  const label = s.status === "error" ? "Failed" : "Stopped here";
  return (
    <span className="nb-label inline-block rounded-full border-2 border-ink bg-ink px-2 py-px text-[10.5px] text-white">{label}</span>
  );
}

/* Desktop: snake layout. Steps 1 to 4 run left to right, 5 to 8 come back right to left. */
const GAP_X = "3.5rem"; // matches gap-x-14
const GAP_Y = "4.5rem"; // matches gap-y-18

function Connector({ dir, dashed, arriveAtStart }: { dir: "h" | "v"; dashed: boolean; arriveAtStart?: boolean }) {
  const line = dashed ? "border-dashed border-ink-3" : "border-solid border-ink";
  if (dir === "v") {
    return (
      <span aria-hidden className="absolute top-full left-1/2 z-10" style={{ height: GAP_Y }}>
        <span className={`absolute inset-y-0 -left-[1.5px] border-l-[3px] ${line}`} />
        <span className={`absolute -bottom-[6px] -left-[6px] h-3 w-3 rounded-full ${dashed ? "bg-ink-3" : "bg-ink"}`} />
      </span>
    );
  }
  return (
    <span aria-hidden className="absolute top-1/2 left-full z-10" style={{ width: GAP_X }}>
      <span className={`absolute inset-x-0 -top-[1.5px] border-t-[3px] ${line}`} />
      <span
        className={`absolute -top-[6px] h-3 w-3 rounded-full ${arriveAtStart ? "-left-[6px]" : "-right-[6px]"} ${dashed ? "bg-ink-3" : "bg-ink"}`}
      />
    </span>
  );
}

export function RouteLine({ steps }: { steps: StepRun[]; tier: Tier | null }) {
  const half = Math.ceil(steps.length / 2);
  return (
    <>
      <div
        className="-mx-1 hidden overflow-x-auto px-1 pt-1 pb-3 lg:block"
        role="region"
        aria-label="Pipeline flow"
        tabIndex={0}
      >
        <ol
          className="relative grid min-w-[920px] grid-cols-4 gap-x-14 gap-y-18 pr-2"
          aria-label="Pipeline steps"
        >
          {steps.map((s, i) => {
            const top = i < half;
            const col = top ? i + 1 : steps.length - i;
            const row = top ? 1 : 2;
            const next = steps[i + 1];
            const skipped = s.status === "skipped";
            return (
              <li key={s.key} className="relative" style={{ gridColumn: col, gridRow: row }}>
                {/* Line to the right: in the top row it leads to the next step, in the bottom row it comes from the previous one. */}
                {top && col < 4 && next && <Connector dir="h" dashed={next.status === "skipped"} />}
                {!top && col < 4 && <Connector dir="h" dashed={skipped} arriveAtStart />}
                {top && col === 4 && next && <Connector dir="v" dashed={next.status === "skipped"} />}
                <a
                  href={`#step-${s.key}`}
                  className={`animate-station flex h-full min-h-[124px] flex-col rounded-[14px] border-[2.5px] p-3 text-ink transition-transform hover:-translate-y-0.5 ${fillFor(s)} ${
                    skipped ? "border-dashed border-ink-3 text-ink-3" : "border-ink shadow-[5px_5px_0_var(--ink)]"
                  } ${s.status === "error" ? "outline-[3px] outline-offset-[3px] outline-ink outline-dashed" : ""}`}
                  style={{ "--i": i } as CSSProperties}
                >
                  <span className="nb-label flex items-center justify-between gap-2 text-[11px]">
                    <span>
                      {String(i + 1).padStart(2, "0")} · {KIND[s.key].tag}
                    </span>
                    <span className="font-medium normal-case">{skipped ? "" : formatMs(s.durationMs)}</span>
                  </span>
                  <span className="mt-1.5 text-[17px] leading-tight font-bold">{s.name}</span>
                  <span className="mt-0.5 truncate text-[13px] font-medium" title={stepDetail(s)}>
                    {stepDetail(s)}
                  </span>
                  <span className="mt-auto pt-2">
                    <StateTag s={s} />
                  </span>
                </a>
              </li>
            );
          })}
          <li
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-[27%] -translate-y-1/2 -rotate-2 rounded-xl bg-ink px-3.5 py-2 font-mono text-xs text-white"
          >
            every step logged with its input and output JSON
          </li>
        </ol>
      </div>

      {/* Phone and tablet: numbered list on a black rail. */}
      <ol className="ml-1 grid gap-3 border-l-[3px] border-ink pl-[18px] lg:hidden" aria-label="Pipeline steps">
        {steps.map((s, i) => {
          const skipped = s.status === "skipped";
          return (
            <li key={s.key} className="animate-station" style={{ "--i": i } as CSSProperties}>
              <a
                href={`#step-${s.key}`}
                className={`flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border-[2.5px] px-3 py-2.5 text-ink ${fillFor(s)} ${
                  skipped ? "border-dashed border-ink-3 text-ink-3" : "border-ink shadow-[4px_4px_0_var(--ink)]"
                }`}
              >
                <span className="font-bold">
                  <span className="font-mono text-sm">{String(i + 1).padStart(2, "0")}</span> {s.name}
                </span>
                <span className="flex items-center gap-2">
                  <StateTag s={s} />
                  <span className="max-w-[11rem] truncate font-mono text-xs">{stepDetail(s)}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </>
  );
}
