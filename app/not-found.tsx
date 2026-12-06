import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="grid min-h-[55dvh] items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <div>
        <span className="nb-pill bg-coral">404 · stopped at Validate</span>
        <h1 className="mt-5 text-[40px] leading-none font-bold tracking-[-0.035em] text-ink sm:text-[56px]">Nothing at this stop</h1>
        <p className="mt-4 max-w-xl text-lg font-medium text-ink-2">
          That execution or page does not exist. Demo data lives in memory, so runs from an earlier server session are gone after a restart.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/executions" className="nb-btn">Back to executions</Link>
          <Link href="/" className="nb-link inline-flex min-h-11 items-center">Send a new lead</Link>
        </div>
      </div>
      <ol aria-hidden className="ml-1 grid gap-3 border-l-[3px] border-ink pl-[18px]">
        <li className="rounded-xl border-[2.5px] border-ink bg-coral px-3.5 py-2.5 font-bold shadow-[4px_4px_0_var(--ink)]">
          <span className="font-mono text-sm">01</span> Validate: URL not found
        </li>
        {["Dedupe by email", "Enrich", "Classify"].map((s, i) => (
          <li key={s} className="rounded-xl border-[2.5px] border-dashed border-ink-3 bg-surface px-3.5 py-2.5 font-bold text-ink-3">
            <span className="font-mono text-sm">{String(i + 2).padStart(2, "0")}</span> {s}
          </li>
        ))}
      </ol>
    </div>
  );
}
