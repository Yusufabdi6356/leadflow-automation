import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SheetView } from "@/components/views";
import { integrationStatus } from "@/lib/config";
import { getSeedState } from "@/lib/store";

export const metadata: Metadata = { title: "Sheet", alternates: { canonical: "/sheet" } };

async function SeededSheet() {
  await connection();
  const { sheet, executions } = await getSeedState();
  return <SheetView seedRows={sheet} seedExecutions={executions} />;
}

export default function SheetPage() {
  const sheet = integrationStatus().find((s) => s.key === "sheet");
  return (
    <div>
      <h1 className="text-[40px] leading-none font-bold tracking-[-0.035em] text-ink sm:text-5xl">Leads sheet</h1>
      <p className="mt-3 max-w-2xl font-medium text-ink-2">
        Each lead that passes validation and dedupe lands here as one row, newest at the top. Writing to: <span className="font-mono font-bold text-ink">{sheet?.adapter}</span>.
        Duplicates and invalid submissions never get a row.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-64 nb-card animate-pulse" aria-label="Loading sheet" />}>
          <SeededSheet />
        </Suspense>
      </div>
    </div>
  );
}
