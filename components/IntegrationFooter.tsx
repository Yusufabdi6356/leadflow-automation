import { integrationStatus } from "@/lib/config";
import { AGENCY } from "@/lib/constants";

export function IntegrationFooter() {
  const status = integrationStatus();
  const anyLive = status.some((s) => s.live);
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1240px] gap-6 px-4 py-8 sm:px-6 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:items-start lg:px-8">
        <div className="max-w-md">
          <p className="font-display text-lg font-semibold text-ink">{anyLive ? "Live mode" : "Demo mode"}</p>
          <p className="mt-1 text-sm text-ink-2">
            {anyLive
              ? "At least one step talks to a real service. The rest run on their demo adapters."
              : "Every step runs locally. Nothing leaves this server, and the data resets when the server restarts."}{" "}
            {AGENCY.name} and every lead here are made up.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {status.map((s) => (
            <li key={s.key} className="min-w-0 border-l-2 pl-3" style={{ borderColor: s.live ? "var(--brand)" : "var(--line-strong)" }}>
              <p className="text-xs text-ink-3">{s.label}</p>
              <p className="text-sm font-semibold text-ink">{s.adapter}</p>
              <p className="text-xs text-ink-3">{s.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
