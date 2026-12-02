import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-lg py-10">
      <h1 className="font-display text-3xl font-semibold text-ink">Nothing at this stop</h1>
      <p className="mt-2 text-ink-2">
        That execution or page does not exist. Demo data lives in memory, so runs from an earlier server session are gone after a restart.
      </p>
      <Link href="/executions" className="mt-4 inline-block font-semibold text-brand underline-offset-4 hover:underline">
        Back to executions
      </Link>
    </div>
  );
}
