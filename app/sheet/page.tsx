import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SheetView } from "@/components/views";
import { integrationStatus } from "@/lib/config";
import { getSeedState } from "@/lib/store";

export const metadata: Metadata = { title: "Sheet" };

async function SeededSheet() {
  await connection();
  const { sheet, executions } = await getSeedState();
  return <SheetView seedRows={sheet} seedExecutions={executions} />;
}

export default function SheetPage() {
  const sheet = integrationStatus().find((s) => s.key === "sheet");
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Leads sheet</h1>
      <p className="mt-1 max-w-2xl text-ink-2">
        Each lead that passes validation and dedupe lands here as one row, newest at the top. Writing to: <span className="font-semibold text-ink">{sheet?.adapter}</span>.
        Duplicates and invalid submissions never get a row.
      </p>
      <div className="mt-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface" aria-label="Loading sheet" />}>
          <SeededSheet />
        </Suspense>
      </div>
    </div>
  );
}
