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

const inputCls = "nb-input";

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
      <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-6" aria-describedby={errors?.website ? "website-error" : undefined}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="text-sm font-bold text-ink">Your name</label>
            <input id="name" name="name" autoComplete="name" required aria-invalid={!!err("name")} aria-describedby={describe("name")}
              className={inputCls} />
            {err("name") && <p id="name-error" className="mt-1.5 text-sm font-semibold text-red">{err("name")}</p>}
          </div>
          <div>
            <label htmlFor="email" className="text-sm font-bold text-ink">Work email</label>
            <input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!err("email")} aria-describedby={describe("email")}
              className={inputCls} />
            {err("email") && <p id="email-error" className="mt-1.5 text-sm font-semibold text-red">{err("email")}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="company" className="text-sm font-bold text-ink">
            Company <span className="font-medium text-ink-3">(optional)</span>
          </label>
          <input id="company" name="company" autoComplete="organization" aria-invalid={!!err("company")} aria-describedby={describe("company")}
            className={inputCls} />
          {err("company") && <p id="company-error" className="mt-1.5 text-sm font-semibold text-red">{err("company")}</p>}
        </div>
        <fieldset aria-describedby={describe("budget")}>
          <legend className="text-sm font-bold text-ink">Budget</legend>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {BUDGETS.map((b) => (
              <label key={b} className="cursor-pointer">
                <input type="radio" name="budget" value={b} className="peer sr-only" />
                <span className="flex min-h-11 items-center rounded-full border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink)] transition-[transform,box-shadow,background-color] hover:bg-yellow/40 peer-checked:translate-x-0.5 peer-checked:translate-y-0.5 peer-checked:bg-yellow peer-checked:shadow-[1px_1px_0_var(--ink)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink">
                  {BUDGET_LABELS[b]}
                </span>
              </label>
            ))}
          </div>
          {err("budget") && <p id="budget-error" className="mt-1.5 text-sm font-semibold text-red">{err("budget")}</p>}
        </fieldset>
        <div>
          <label htmlFor="message" className="text-sm font-bold text-ink">What do you need?</label>
          <textarea id="message" name="message" rows={5} required aria-invalid={!!err("message")} aria-describedby={describe("message") ?? "message-hint"}
            placeholder="A sentence or two on the problem, and any deadline."
            className={`${inputCls} resize-y`} />
          {err("message") ? (
            <p id="message-error" className="mt-1.5 text-sm font-semibold text-red">{err("message")}</p>
          ) : (
            <p id="message-hint" className="mt-1.5 text-xs font-medium text-ink-2">At least 20 characters.</p>
          )}
        </div>
        {/* Honeypot: hidden from people and screen readers. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {errors?.website && <p id="website-error" className="text-sm font-semibold text-red">{errors.website}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} aria-busy={pending} className="nb-btn nb-btn-primary">
            {pending ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Send size={18} aria-hidden />}
            {pending ? "Sending" : "Send enquiry"}
          </button>
          <p className="text-sm font-medium text-ink-2">We reply within one working day.</p>
        </div>
      </form>

      <div aria-live="polite" className="mt-6">
        {failure && <p className="rounded-xl border-[2.5px] border-ink bg-coral p-3 text-sm font-semibold text-ink shadow-[3px_3px_0_var(--ink)]">{failure}</p>}
        {result && <RunResult result={result} />}
      </div>
    </div>
  );
}

function RunResult({ result }: { result: RunResponse }) {
  const ok = result.status === "success";
  return (
    <div data-testid="run-result" className={`animate-rise rounded-2xl border-[2.5px] border-ink p-4 shadow-[5px_5px_0_var(--ink)] sm:p-5 ${ok ? "bg-green" : "bg-yellow"}`}>
      {ok ? (
        <>
          <p className="text-xl font-bold tracking-[-0.02em] text-ink">
            Enquiry received as {result.leadId}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
            Scored {result.score} <TierBadge tier={result.tier} />
            {result.category && <span>{CATEGORY_LABELS[result.category]}</span>}
            {result.desk ? <span>Routed to {result.owner}, {result.desk}</span> : <span>Not routed to anyone</span>}
          </p>
        </>
      ) : (
        <>
          <p className="text-xl font-bold tracking-[-0.02em] text-ink">The pipeline stopped early</p>
          <p className="mt-1 text-sm font-medium text-ink">{result.statusReason}</p>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link className="nb-link inline-flex min-h-11 items-center" href={`/executions/${result.executionId}`}>Open execution #{result.executionId}</Link>
        {ok && <Link className="nb-link inline-flex min-h-11 items-center" href="/sheet">See the sheet row</Link>}
        {ok && result.desk && <Link className="nb-link inline-flex min-h-11 items-center" href="/notifications">See the alert</Link>}
      </div>
    </div>
  );
}
