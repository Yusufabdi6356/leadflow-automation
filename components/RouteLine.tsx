import type { CSSProperties } from "react";
import type { StepRun, StepStatus, Tier } from "@/lib/types";
import { formatMs } from "./Badges";

const DOT: Record<StepStatus, string> = {
  success: "border-brand bg-brand",
  stopped: "border-amber-edge bg-amber",
  error: "border-red bg-red",
  skipped: "border-skip bg-surface border-dashed",
};

/**
 * The execution drawn as a transit line: one station per step. The line is solid
 * up to the last step that ran and dashed after it. The final station turns amber
 * when the lead came out hot.
 */
export function RouteLine({ steps, tier }: { steps: StepRun[]; tier: Tier | null }) {
  const lastRan = steps.reduce((acc, s, i) => (s.status === "skipped" ? acc : i), 0);
  const pct = steps.length > 1 ? (lastRan / (steps.length - 1)) * 100 : 0;

  return (
    <div className="rounded-lg border border-line bg-surface p-4 sm:p-6">
      {/* Desktop: horizontal line */}
      <ol className="relative hidden grid-cols-8 md:grid" aria-label="Pipeline steps">
        <span aria-hidden className="absolute top-[11px] right-[6.25%] left-[6.25%] h-[3px] border-t-[3px] border-dashed border-skip" />
        <span
          aria-hidden
          className="animate-track absolute top-[11px] left-[6.25%] h-[3px] bg-brand"
          style={{ width: `${pct * 0.875}%` }}
        />
        {steps.map((s, i) => {
          const hotEnd = s.key === "notify" && s.status === "success" && tier === "hot";
          return (
            <li key={s.key} className="relative flex flex-col items-center text-center">
              <a href={`#step-${s.key}`} className="group flex flex-col items-center rounded-md px-1">
                <span
                  className={`animate-station relative z-10 block h-[25px] w-[25px] rounded-full border-[3px] ring-4 ring-surface ${
                    hotEnd ? "border-amber-edge bg-amber" : DOT[s.status]
                  }`}
                  style={{ "--i": i } as CSSProperties}
                />
                <span className="mt-2 text-sm leading-tight font-semibold text-ink group-hover:text-brand">{s.name}</span>
                <span className="text-xs text-ink-3">{s.status === "skipped" ? "not run" : formatMs(s.durationMs)}</span>
              </a>
            </li>
          );
        })}
      </ol>

      {/* Mobile: vertical line */}
      <ol className="relative md:hidden" aria-label="Pipeline steps">
        <span aria-hidden className="absolute top-3 bottom-3 left-[11px] w-0 border-l-[3px] border-dashed border-skip" />
        <span
          aria-hidden
          className="animate-track-y absolute top-3 left-[11px] w-[3px] bg-brand"
          style={{ height: `calc(${(lastRan / (steps.length - 1)) * 100}% - ${(lastRan / (steps.length - 1)) * 24}px)` }}
        />
        {steps.map((s, i) => {
          const hotEnd = s.key === "notify" && s.status === "success" && tier === "hot";
          return (
            <li key={s.key} className="relative flex items-center gap-3 py-1.5">
              <span
                className={`animate-station relative z-10 block h-[25px] w-[25px] shrink-0 rounded-full border-[3px] ring-4 ring-surface ${
                  hotEnd ? "border-amber-edge bg-amber" : DOT[s.status]
                }`}
                style={{ "--i": i } as CSSProperties}
              />
              <a href={`#step-${s.key}`} className="flex flex-1 items-baseline justify-between gap-2 rounded-sm">
                <span className="font-semibold text-ink">{s.name}</span>
                <span className="text-xs text-ink-3">{s.status === "skipped" ? "not run" : formatMs(s.durationMs)}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
