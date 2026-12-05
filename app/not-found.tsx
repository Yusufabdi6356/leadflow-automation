import Link from "next/link";

export default function NotFound() {
  return (
    <div className="nb-card max-w-lg p-6">
      <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Nothing at this stop</h1>
      <p className="mt-2 text-ink-2">
        That execution or page does not exist. Demo data lives in memory, so runs from an earlier server session are gone after a restart.
      </p>
      <Link href="/executions" className="nb-btn nb-btn-sm mt-5">
        Back to executions
      </Link>
    </div>
  );
}
