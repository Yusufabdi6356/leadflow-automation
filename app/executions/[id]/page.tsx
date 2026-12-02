import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { ExecutionView } from "@/components/views";
import { getSeedExecution } from "@/lib/store";

export const metadata: Metadata = { title: "Execution" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!/^\d{1,6}$/.test(id)) notFound();
  // Seeded runs render on the server. Runs made in this browser are looked up in its local state.
  const seed = (await getSeedExecution(Number(id))) ?? null;
  return <ExecutionView id={Number(id)} seed={seed} />;
}

export default function ExecutionPage({ params }: PageProps<"/executions/[id]">) {
  return (
    <div>
      <Link href="/executions" className="inline-flex items-center gap-1 text-sm font-semibold text-brand underline-offset-4 hover:underline">
        <ArrowLeft size={16} aria-hidden /> All executions
      </Link>
      <div className="mt-4">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-surface" aria-label="Loading execution" />}>
          <Detail params={params} />
        </Suspense>
      </div>
    </div>
  );
}
