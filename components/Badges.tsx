import { Flame, Snowflake, ThermometerSun, CircleCheck, CircleSlash, CircleX, CircleDashed } from "lucide-react";
import type { ExecutionStatus, StepStatus, Tier } from "@/lib/types";

const TIER_STYLE: Record<Tier, { label: string; cls: string; Icon: typeof Flame }> = {
  hot: { label: "Hot", cls: "bg-amber-tint text-amber-ink ring-amber", Icon: Flame },
  warm: { label: "Warm", cls: "bg-brand-tint text-brand-strong ring-brand/40", Icon: ThermometerSun },
  cold: { label: "Cold", cls: "bg-surface-2 text-ink-2 ring-line-strong", Icon: Snowflake },
};

export function TierBadge({ tier }: { tier: Tier | null }) {
  if (!tier) return <span className="text-sm text-ink-3">None</span>;
  const { label, cls, Icon } = TIER_STYLE[tier];
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
}

const STATUS_STYLE: Record<StepStatus, { label: string; cls: string; Icon: typeof CircleCheck }> = {
  success: { label: "Success", cls: "text-brand", Icon: CircleCheck },
  stopped: { label: "Stopped", cls: "text-amber-ink", Icon: CircleSlash },
  error: { label: "Error", cls: "text-red", Icon: CircleX },
  skipped: { label: "Skipped", cls: "text-ink-3", Icon: CircleDashed },
};

export function StatusBadge({ status }: { status: StepStatus | ExecutionStatus }) {
  const { label, cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold ${cls}`}>
      <Icon size={15} aria-hidden />
      {label}
    </span>
  );
}

export function formatMs(ms: number) {
  if (ms === 0) return "0 ms";
  if (ms < 1) return "<1 ms";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
}
