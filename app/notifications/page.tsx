import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { NotificationsView } from "@/components/views";
import { getSeedState } from "@/lib/store";

export const metadata: Metadata = { title: "Notifications" };

async function SeededLog() {
  await connection();
  const { notifications } = await getSeedState();
  return <NotificationsView seed={notifications} />;
}

export default function NotificationsPage() {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Notification log</h1>
      <p className="mt-1 max-w-2xl text-ink-2">
        The Slack message each routed lead produced, newest first. In demo mode the message is only logged here. In live mode the same payload goes to your incoming webhook.
      </p>
      <div className="mt-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface" aria-label="Loading notifications" />}>
          <SeededLog />
        </Suspense>
      </div>
    </div>
  );
}
