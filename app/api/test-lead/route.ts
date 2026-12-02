import { executionResponse } from "@/lib/respond";
import { randomTestLead } from "@/lib/seed";
import { parseClientLedger, submitLead } from "@/lib/store";

/** Body is optional: `{ ledger }` with the runs this browser already made. */
export async function POST(request: Request) {
  const text = await request.text();
  let body: unknown = null;
  if (text && text.length <= 60_000) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  const ledger = parseClientLedger((body as { ledger?: unknown } | null)?.ledger);
  return executionResponse(await submitLead(randomTestLead(), "test", ledger));
}
