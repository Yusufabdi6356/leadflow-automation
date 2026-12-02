import Link from "next/link";
import { LeadForm } from "@/components/LeadForm";
import { TestLeadButton } from "@/components/TestLeadButton";
import { AGENCY } from "@/lib/constants";

const STEPS = [
  { name: "Validate", text: "Checks every field and drops bots caught by a hidden honeypot field." },
  { name: "Dedupe by email", text: "Case and +tags are ignored, so a follow-up never makes a second row." },
  { name: "Enrich", text: "Company domain from the email, free-mail and throwaway inbox checks, TLD and name hints." },
  { name: "Classify", text: "Category, priority and a one-line summary. Keyword rules in demo, Claude in live mode." },
  { name: "Score and route", text: "Additive point rules, so every point on the sheet has a reason. Spam is never routed." },
  { name: "Append to sheet", text: "One row per lead. An in-memory sheet in demo, Google Sheets in live mode." },
  { name: "Notify", text: "A Slack Block Kit message to the right desk. Hot leads ping the channel." },
];

export default function Home() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
      <section aria-labelledby="form-title">
        <p className="text-sm text-ink-2">
          Public enquiry form for <span className="font-semibold text-ink">{AGENCY.name}</span>, a made-up studio.
        </p>
        <h1 id="form-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Tell us what you want built
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink-2">{AGENCY.tagline} One person reads every enquiry, and the right desk hears about it within a minute.</p>
        <div className="mt-8 rounded-lg border border-line bg-surface p-5 sm:p-7">
          <LeadForm />
        </div>
      </section>

      <aside aria-labelledby="flow-title" className="lg:pt-24">
        <h2 id="flow-title" className="font-display text-2xl font-semibold text-ink">What happens after you press send</h2>
        <p className="mt-2 text-ink-2">Each enquiry runs through seven steps. Every run is logged with its timing and the data in and out of each step.</p>
        <ol className="relative mt-6">
          <span aria-hidden className="absolute top-2 bottom-2 left-[9px] w-[3px] bg-brand" />
          {STEPS.map((s, i) => (
            <li key={s.name} className="relative pb-5 pl-9 last:pb-0">
              <span
                aria-hidden
                className={`absolute top-1 left-0 h-[21px] w-[21px] rounded-full border-[3px] ring-4 ring-paper ${
                  i === STEPS.length - 1 ? "border-amber-edge bg-amber" : "border-brand bg-surface"
                }`}
              />
              <p className="font-semibold text-ink">{s.name}</p>
              <p className="text-sm text-ink-2">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 border-t border-line pt-6">
          <p className="text-sm text-ink-2">No time to type? Run a sample enquiry and watch its execution.</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <TestLeadButton />
            <Link href="/executions" className="text-sm font-semibold text-brand underline-offset-4 hover:underline">
              See all executions
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
