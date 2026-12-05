import { integrationStatus } from "@/lib/config";
import { AGENCY } from "@/lib/constants";

export function IntegrationFooter() {
  const status = integrationStatus();
  const anyLive = status.some((s) => s.live);
  return (
    <footer className="on-dark border-t-[2.5px] border-ink bg-ink text-white">
      <div className="mx-auto grid max-w-[1280px] gap-6 px-4 py-9 sm:px-6 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:items-start lg:px-7">
        <div className="max-w-md">
          <p className={`nb-pill text-ink shadow-none ${anyLive ? "bg-green" : "bg-yellow"}`}>{anyLive ? "Live mode" : "Demo mode"}</p>
          <p className="mt-3 text-sm text-white/80">
            {anyLive
              ? "At least one step talks to a real service. The rest run on their demo adapters."
              : "Every step runs locally. Nothing leaves this server, and the data resets when the server restarts."}{" "}
            {AGENCY.name} and every lead here are made up.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {status.map((s) => (
            <li key={s.key} className={`min-w-0 rounded-xl border-2 p-3 ${s.live ? "border-green" : "border-white/30"}`}>
              <p className="font-mono text-[11px] font-bold tracking-[0.04em] text-yellow uppercase">{s.label}</p>
              <p className="mt-0.5 text-sm font-bold text-white">{s.adapter}</p>
              <p className="text-xs text-white/70">{s.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
