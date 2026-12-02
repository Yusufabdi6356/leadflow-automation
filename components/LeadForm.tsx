"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { BUDGET_LABELS, CATEGORY_LABELS } from "@/lib/constants";
import { getLedger, recordRun } from "@/lib/demoState";
import type { RunResult } from "@/lib/store";
import { BUDGETS, type Category, type Tier } from "@/lib/types";
import { TierBadge } from "./Badges";

type Field = "name" | "email" | "company" | "budget" | "message";

interface RunResponse {
  executionId: number;
  status: "success" | "stopped" | "error";
  statusReason: string | null;
  leadId: string | null;
  score: number | null;
  tier: Tier | null;
  category: Category | null;
  desk: string | null;
  owner: string | null;
  errors?: Partial<Record<Field | "website", string>>;
  error?: string;
  run?: RunResult;
}

const inputCls =
  "mt-1 block w-full rounded-md border bg-surface px-3 py-2.5 text-base text-ink placeholder:text-ink-3 transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25";

export function LeadForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<RunResponse["errors"]>({});
  const [result, setResult] = useState<RunResponse | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setFailure(null);
    setResult(null);
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json", "x-leadflow-source": "form" },
        body: JSON.stringify({ lead: data, ledger: getLedger() }),
      });
      const body = (await res.json()) as RunResponse;
      if (body.run) recordRun(body.run);
      if (res.status === 422) {
        setErrors(body.errors ?? {});
        const first = Object.keys(body.errors ?? {})[0];
        if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        return;
      }
      if (body.error) {
        setFailure(body.error);
        return;
      }
      setErrors({});
      setResult(body);
      if (body.status === "success") formRef.current?.reset();
    } catch {
      setFailure("The request did not reach the server. Check your connection and send it again.");
    } finally {
      setPending(false);
    }
  }

  const err = (f: Field) => errors?.[f];
  const describe = (f: Field) => (err(f) ? `${f}-error` : undefined);

  return (
    <div>
      <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-5" aria-describedby={errors?.website ? "website-error" : undefined}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="text-sm font-semibold text-ink">Your name</label>
            <input id="name" name="name" autoComplete="name" required aria-invalid={!!err("name")} aria-describedby={describe("name")}
              className={`${inputCls} ${err("name") ? "border-red" : "border-line-strong"}`} />
            {err("name") && <p id="name-error" className="mt-1 text-sm text-red">{err("name")}</p>}
          </div>
          <div>
            <label htmlFor="email" className="text-sm font-semibold text-ink">Work email</label>
            <input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!err("email")} aria-describedby={describe("email")}
              className={`${inputCls} ${err("email") ? "border-red" : "border-line-strong"}`} />
            {err("email") && <p id="email-error" className="mt-1 text-sm text-red">{err("email")}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="company" className="text-sm font-semibold text-ink">
            Company <span className="font-normal text-ink-3">(optional)</span>
          </label>
          <input id="company" name="company" autoComplete="organization" aria-invalid={!!err("company")} aria-describedby={describe("company")}
            className={`${inputCls} ${err("company") ? "border-red" : "border-line-strong"}`} />
          {err("company") && <p id="company-error" className="mt-1 text-sm text-red">{err("company")}</p>}
        </div>
        <fieldset aria-describedby={describe("budget")}>
          <legend className="text-sm font-semibold text-ink">Budget</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BUDGETS.map((b) => (
              <label key={b} className="cursor-pointer">
                <input type="radio" name="budget" value={b} className="peer sr-only" />
                <span className="block rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink-2 transition-colors peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 hover:border-brand">
                  {BUDGET_LABELS[b]}
                </span>
              </label>
            ))}
          </div>
          {err("budget") && <p id="budget-error" className="mt-1 text-sm text-red">{err("budget")}</p>}
        </fieldset>
        <div>
          <label htmlFor="message" className="text-sm font-semibold text-ink">What do you need?</label>
          <textarea id="message" name="message" rows={5} required aria-invalid={!!err("message")} aria-describedby={describe("message") ?? "message-hint"}
            placeholder="A sentence or two on the problem, and any deadline."
            className={`${inputCls} resize-y ${err("message") ? "border-red" : "border-line-strong"}`} />
          {err("message") ? (
            <p id="message-error" className="mt-1 text-sm text-red">{err("message")}</p>
          ) : (
            <p id="message-hint" className="mt-1 text-xs text-ink-3">At least 20 characters.</p>
          )}
        </div>
        {/* Honeypot: hidden from people and screen readers. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {errors?.website && <p id="website-error" className="text-sm text-red">{errors.website}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending}
            className="inline-flex items-center gap-2 rounded-md bg-brand px-5 py-3 font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-wait disabled:opacity-70">
            {pending ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Send size={18} aria-hidden />}
            {pending ? "Sending" : "Send enquiry"}
          </button>
          <p className="text-xs text-ink-3">We reply within one working day.</p>
        </div>
      </form>

      <div aria-live="polite" className="mt-6">
        {failure && <p className="rounded-md border border-red bg-red-tint p-3 text-sm text-red">{failure}</p>}
        {result && <RunResult result={result} />}
      </div>
    </div>
  );
}

function RunResult({ result }: { result: RunResponse }) {
  const ok = result.status === "success";
  return (
    <div data-testid="run-result" className={`animate-rise rounded-lg border-l-4 bg-surface p-4 shadow-[0_1px_0_var(--line)] ${ok ? "border-brand" : "border-amber"}`}>
      {ok ? (
        <>
          <p className="font-display text-xl font-semibold text-ink">
            Enquiry received as {result.leadId}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            Scored {result.score} <TierBadge tier={result.tier} />
            {result.category && <span>{CATEGORY_LABELS[result.category]}</span>}
            {result.desk ? <span>Routed to {result.owner}, {result.desk}</span> : <span>Not routed to anyone</span>}
          </p>
        </>
      ) : (
        <>
          <p className="font-display text-xl font-semibold text-ink">The pipeline stopped early</p>
          <p className="mt-1 text-sm text-ink-2">{result.statusReason}</p>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
        <Link className="text-brand underline-offset-4 hover:underline" href={`/executions/${result.executionId}`}>Open execution #{result.executionId}</Link>
        {ok && <Link className="text-brand underline-offset-4 hover:underline" href="/sheet">See the sheet row</Link>}
        {ok && result.desk && <Link className="text-brand underline-offset-4 hover:underline" href="/notifications">See the alert</Link>}
      </div>
    </div>
  );
}
