import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { NotificationsView } from "@/components/views";
import { getSeedState } from "@/lib/store";

export const metadata: Metadata = { title: "Notifications", alternates: { canonical: "/notifications" } };

async function SeededLog() {
  await connection();
  const { notifications } = await getSeedState();
  return <NotificationsView seed={notifications} />;
}

export default function NotificationsPage() {
  return (
    <div>
      <h1 className="text-[40px] leading-none font-bold tracking-[-0.035em] text-ink sm:text-5xl">Notification log</h1>
      <p className="mt-3 max-w-2xl font-medium text-ink-2">
        The Slack message each routed lead produced, newest first. In demo mode the message is only logged here. In live mode the same payload goes to your incoming webhook.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-64 nb-card animate-pulse" aria-label="Loading notifications" />}>
          <SeededLog />
        </Suspense>
      </div>
    </div>
  );
}
