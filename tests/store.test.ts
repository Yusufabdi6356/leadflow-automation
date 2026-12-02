import { beforeEach, describe, expect, it } from "vitest";
import { normalizeEmail } from "@/lib/pipeline/dedupe";
import { getSeedState, parseClientLedger, resetServerState, submitLead, type ClientLedger, type RunResult } from "@/lib/store";

const lead = {
  name: "Nadia Ferreira",
  email: "nadia@quillmarsh.example",
  company: "Quillmarsh Logistics",
  budget: "50k+",
  message: "Our dispatch team retypes orders from email. We want an AI workflow that extracts them automatically.",
};

/** What the browser does with a result (mirrors lib/demoState.ts recordRun). */
function ledgerAfter(prev: ClientLedger, run: RunResult): ClientLedger {
  return {
    seen: run.row ? { ...prev.seen, [normalizeEmail(run.row.email)]: run.row.leadId } : prev.seen,
    leads: Math.max(prev.leads, run.row ? Number(run.row.leadId.slice(3)) : 0),
    executions: Math.max(prev.executions, run.execution.id),
  };
}

const EMPTY: ClientLedger = { seen: {}, leads: 0, executions: 0 };

beforeEach(() => resetServerState());

describe("stateless server store", () => {
  it("returns the full run and leaves the server's seed state unchanged", async () => {
    const before = await getSeedState();
    const counts = [before.executions.length, before.sheet.length, before.notifications.length];
    const run = await submitLead(lead, "form", EMPTY);
    expect(run.execution).toMatchObject({ id: 13, leadId: "LF-0011", status: "success" });
    expect(run.row?.leadId).toBe("LF-0011");
    const sheetStep = run.execution.steps.find((s) => s.key === "sheet")!.output as { rowNumber: number };
    expect(sheetStep.rowNumber).toBe(12); // header + 10 seeded rows + this one
    expect(run.notification?.executionId).toBe(13);
    const after = await getSeedState();
    expect([after.executions.length, after.sheet.length, after.notifications.length]).toEqual(counts);
    expect(counts).toEqual([12, 10, 9]);
  });

  it("dedupes and numbers correctly across separate instances using only the browser ledger", async () => {
    const first = await submitLead(lead, "form", EMPTY);
    const ledger = ledgerAfter(EMPTY, first);

    resetServerState(); // a different instance handles the next request
    const dup = await submitLead({ ...lead, email: "NADIA+again@Quillmarsh.example" }, "form", ledger);
    expect(dup.execution.status).toBe("stopped");
    expect(dup.execution.statusReason).toBe("Duplicate of LF-0011");
    expect(dup.execution.id).toBe(14);
    expect(dup.row).toBeNull();

    resetServerState();
    const next = await submitLead({ ...lead, email: "omar@quillmarsh.example" }, "form", ledgerAfter(ledger, dup));
    expect(next.execution.id).toBe(15);
    expect(next.row?.leadId).toBe("LF-0012");
  });

  it("without the ledger a fresh instance has no memory of earlier runs", async () => {
    await submitLead(lead, "form", EMPTY);
    resetServerState();
    const again = await submitLead(lead, "form", EMPTY);
    expect(again.execution.status).toBe("success");
  });

  it("still dedupes against seeded leads, and a ledger cannot override a seeded entry", async () => {
    const forged = { seen: { "priya@tidewaterortho.example": "LF-0999" }, leads: 0, executions: 0 };
    const run = await submitLead({ ...lead, name: "Priya", email: "priya@tidewaterortho.example" }, "form", forged);
    expect(run.execution.statusReason).toBe("Duplicate of LF-0001");
  });
});

describe("parseClientLedger", () => {
  it("keeps well-formed entries and drops the rest", () => {
    expect(
      parseClientLedger({ seen: { "a@b.co": "LF-0013", "c@d.co": "<script>", "e@f.co": 7 }, leads: 13, executions: -4 }),
    ).toEqual({ seen: { "a@b.co": "LF-0013" }, leads: 13, executions: 0 });
    expect(parseClientLedger("nope")).toEqual({ seen: {}, leads: 0, executions: 0 });
    expect(parseClientLedger({ leads: 1.5, executions: 1e9 })).toEqual({ seen: {}, leads: 0, executions: 0 });
  });

  it("caps the number of entries", () => {
    const seen = Object.fromEntries(Array.from({ length: 900 }, (_, i) => [`u${i}@x.co`, `LF-${i}`]));
    expect(Object.keys(parseClientLedger({ seen }).seen)).toHaveLength(500);
  });
});
