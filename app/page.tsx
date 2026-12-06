import type { Metadata } from "next";
import Link from "next/link";
import { LeadForm } from "@/components/LeadForm";
import { TestLeadButton } from "@/components/TestLeadButton";
import { AGENCY } from "@/lib/constants";

/* Fill per step follows the execution view: checks blue, enrichment and AI green, score yellow, alert coral. */
const STEPS = [
  { name: "Validate", fill: "bg-blue", text: "Checks every field and drops bots caught by a hidden honeypot field." },
  { name: "Dedupe by email", fill: "bg-blue", text: "Case and +tags are ignored, so a follow-up never makes a second row." },
  { name: "Enrich", fill: "bg-green", text: "Company domain from the email, free-mail and throwaway inbox checks, TLD and name hints." },
  { name: "Classify", fill: "bg-green", text: "Category, priority and a one-line summary. Keyword rules in demo, Claude in live mode." },
  { name: "Score and route", fill: "bg-yellow", text: "Additive point rules, so every point on the sheet has a reason. Spam is never routed." },
  { name: "Append to sheet", fill: "bg-surface", text: "One row per lead. An in-memory sheet in demo, Google Sheets in live mode." },
  { name: "Notify", fill: "bg-coral", text: "A Slack Block Kit message to the right desk. Hot leads ping the channel." },
];

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
      <section aria-labelledby="form-title">
        <span className="nb-pill bg-green">
          Public enquiry form for {AGENCY.name}, a made-up studio
        </span>
        <h1 id="form-title" className="mt-5 text-[40px] leading-none font-bold tracking-[-0.035em] text-ink sm:text-[56px]">
          Tell us what you want built
        </h1>
        <p className="mt-4 max-w-xl text-lg font-medium text-ink-2">
          {AGENCY.tagline} One person reads every enquiry, and the right desk hears about it within a minute.
        </p>
        <div className="nb-card mt-8 p-5 sm:p-7">
          <LeadForm />
        </div>
      </section>

      <aside aria-labelledby="flow-title" className="lg:pt-[104px]">
        <h2 id="flow-title" className="text-[28px] leading-tight font-bold tracking-[-0.025em] text-ink">
          What happens after you press send
        </h2>
        <p className="mt-2 font-medium text-ink-2">
          Each enquiry runs through seven steps. Every run is logged with its timing and the data in and out of each step.
        </p>
        <ol className="mt-6 ml-1 grid gap-3 border-l-[3px] border-ink pl-[18px]">
          {STEPS.map((s, i) => (
            <li key={s.name} style={{ animationDelay: `${300 + i * 260}ms` }} className={`flow-step rounded-xl border-[2.5px] border-ink px-3.5 py-2.5 shadow-[4px_4px_0_var(--ink)] ${s.fill}`}>
              <p className="font-bold text-ink">
                <span className="font-mono text-sm">{String(i + 1).padStart(2, "0")}</span> {s.name}
                <span aria-hidden className="flow-check ml-2 inline-block rounded-md border-2 border-ink bg-surface px-1.5 font-mono text-xs" style={{ animationDelay: `${520 + i * 260}ms` }}>
                  ✓
                </span>
              </p>
              <p className="text-sm font-medium text-ink">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="nb-card mt-8 p-5">
          <p className="font-medium text-ink-2">No time to type? Run a sample enquiry and watch its execution.</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <TestLeadButton />
            <Link href="/executions" className="nb-link inline-flex min-h-11 items-center">
              See all executions
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
