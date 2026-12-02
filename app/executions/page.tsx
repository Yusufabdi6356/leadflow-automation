import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TestLeadButton } from "@/components/TestLeadButton";
import { ExecutionsList, ResetLocalRuns } from "@/components/views";
import { getSeedState } from "@/lib/store";

export const metadata: Metadata = { title: "Executions" };

async function SeededList() {
  await connection();
  const { executions } = await getSeedState();
  return <ExecutionsList seed={executions} />;
}

export default function ExecutionsPage() {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Executions</h1>
          <p className="mt-1 max-w-xl text-ink-2">Every run of the pipeline, newest first. Open one to see each step with its timing and the data that went in and out.</p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <ResetLocalRuns />
          <TestLeadButton />
        </div>
      </div>
      <div className="mt-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface" aria-label="Loading executions" />}>
          <SeededList />
        </Suspense>
      </div>
    </div>
  );
}
