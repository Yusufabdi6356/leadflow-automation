import { executionResponse } from "@/lib/respond";
import { parseClientLedger, submitLead } from "@/lib/store";

const MAX_BODY = 60_000;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Accepts either a plain lead object (webhook callers) or
 * `{ lead, ledger }` from the LeadFlow form, where `ledger` lists the runs this
 * browser already made so dedupe and IDs carry on without server-side storage.
 */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return Response.json({ error: "Send the lead as a JSON object." }, { status: 400 });
  }
  if (!isObject(raw)) {
    return Response.json({ error: "Send the lead as a JSON object." }, { status: 400 });
  }
  const wrapped = isObject(raw.lead);
  const lead = wrapped ? (raw.lead as Record<string, unknown>) : raw;
  const ledger = parseClientLedger(wrapped ? raw.ledger : undefined);
  const source = request.headers.get("x-leadflow-source") === "form" ? "form" : "api";
  return executionResponse(await submitLead(lead, source, ledger));
}
