import { Flame, Snowflake, ThermometerSun, CircleCheck, CircleSlash, CircleX, CircleDashed } from "lucide-react";
import type { ExecutionStatus, StepStatus, Tier } from "@/lib/types";

const TIER_STYLE: Record<Tier, { label: string; cls: string; Icon: typeof Flame }> = {
  hot: { label: "Hot", cls: "bg-coral", Icon: Flame },
  warm: { label: "Warm", cls: "bg-yellow", Icon: ThermometerSun },
  cold: { label: "Cold", cls: "bg-blue", Icon: Snowflake },
};

export function TierBadge({ tier }: { tier: Tier | null }) {
  if (!tier) return <span className="text-sm text-ink-3">None</span>;
  const { label, cls, Icon } = TIER_STYLE[tier];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-2 py-px text-xs font-bold text-ink ${cls}`}>
      <Icon size={12} strokeWidth={2.6} aria-hidden />
      {label}
    </span>
  );
}

const STATUS_STYLE: Record<StepStatus, { label: string; cls: string; Icon: typeof CircleCheck }> = {
  success: { label: "Success", cls: "bg-green text-ink", Icon: CircleCheck },
  stopped: { label: "Stopped", cls: "bg-yellow text-ink", Icon: CircleSlash },
  error: { label: "Error", cls: "bg-coral text-ink", Icon: CircleX },
  skipped: { label: "Skipped", cls: "bg-surface text-ink-3 border-dashed", Icon: CircleDashed },
};

export function StatusBadge({ status }: { status: StepStatus | ExecutionStatus }) {
  const { label, cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-2 py-px text-xs font-bold ${cls}`}>
      <Icon size={13} strokeWidth={2.6} aria-hidden />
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
