"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlaskConical, LoaderCircle } from "lucide-react";
import { getLedger, recordRun } from "@/lib/demoState";
import type { RunResult } from "@/lib/store";

/** Runs one made-up lead through the pipeline, then opens its execution. */
export function TestLeadButton({ variant = "solid" }: { variant?: "solid" | "outline" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/test-lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ledger: getLedger() }),
      });
      const body = (await res.json()) as { executionId?: number; run?: RunResult };
      if (!body.executionId || !body.run) throw new Error();
      recordRun(body.run);
      router.push(`/executions/${body.executionId}`);
    } catch {
      setError("The test lead did not run. Try again.");
      setPending(false);
    }
  }

  const cls =
    variant === "solid"
      ? "bg-ink text-white hover:bg-brand-strong"
      : "border border-line-strong bg-surface text-ink hover:border-brand hover:text-brand";
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-70 ${cls}`}
      >
        {pending ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <FlaskConical size={16} aria-hidden />}
        {pending ? "Running" : "Send test lead"}
      </button>
      {error && <p role="alert" className="text-sm text-red">{error}</p>}
    </div>
  );
}
