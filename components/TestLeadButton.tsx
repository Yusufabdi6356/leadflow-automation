"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Play } from "lucide-react";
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

  const cls = variant === "solid" ? "nb-btn nb-btn-primary" : "nb-btn";
  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={run} disabled={pending} aria-busy={pending} className={cls}>
        {pending ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
        {pending ? "Running" : "Send test lead"}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-red">{error}</p>}
    </div>
  );
}
