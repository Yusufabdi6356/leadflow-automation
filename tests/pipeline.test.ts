import { describe, expect, it, vi } from "vitest";
import { buildAdapters, integrationStatus } from "@/lib/config";
import { STEP_ORDER } from "@/lib/constants";
import type { ClaudeClientLike } from "@/lib/pipeline/classify";
import { createLogNotifier } from "@/lib/pipeline/notify";
import { runPipeline, sanitizePayload, type PipelineDeps } from "@/lib/pipeline/run";
import { createMemorySheet } from "@/lib/pipeline/sheet";
import { SEED_LEADS, randomTestLead } from "@/lib/seed";
import type { NotificationEntry, SheetRow } from "@/lib/types";

function deps(overrides: Partial<PipelineDeps> = {}) {
  const rows: SheetRow[] = [];
  const notifications: NotificationEntry[] = [];
  let lead = 0;
  let exec = 0;
  const d: PipelineDeps = {
    ledger: { seen: new Map(), notifications, nextLeadId: () => `LF-${++lead}`, nextExecutionId: () => ++exec },
    classifier: { name: "rules" },
    sheet: createMemorySheet(rows),
    notifier: createLogNotifier(),
    ...overrides,
  };
  return { d, rows, notifications };
}

const good = {
  name: "Hana Kobayashi",
  email: "hana@lumenpath.ai",
  company: "Lumenpath AI",
  budget: "50k+",
  message: "We need a support chatbot that answers from our docs (RAG) and hands off to a human. Launch ASAP.",
};

describe("runPipeline", () => {
  it("runs all eight steps for a good lead and writes a row and an alert", async () => {
    const { d, rows, notifications } = deps();
    const ex = await runPipeline(good, "form", d);
    expect(ex.status).toBe("success");
    expect(ex.steps.map((s) => s.key)).toEqual(STEP_ORDER);
    expect(ex.steps.every((s) => s.status === "success")).toBe(true);
    expect(ex.steps.every((s) => typeof s.durationMs === "number")).toBe(true);
    expect(rows).toHaveLength(1);
    expect(notifications[0]).toMatchObject({ leadId: "LF-1", executionId: ex.id, channel: "#leads-automation" });
  });

  it("stops at dedupe for the same email and writes nothing new", async () => {
    const { d, rows, notifications } = deps();
    await runPipeline(good, "form", d);
    const again = await runPipeline({ ...good, email: "HANA+followup@LumenPath.ai" }, "form", d);
    expect(again.status).toBe("stopped");
    expect(again.statusReason).toBe("Duplicate of LF-1");
    expect(again.steps.find((s) => s.key === "enrich")?.status).toBe("skipped");
    expect(rows).toHaveLength(1);
    expect(notifications).toHaveLength(1);
  });

  it("stops at validate with field errors", async () => {
    const { d, rows } = deps();
    const ex = await runPipeline({ name: "R", email: "nope" }, "api", d);
    expect(ex.status).toBe("stopped");
    expect(ex.steps.find((s) => s.key === "validate")?.status).toBe("stopped");
    expect(rows).toHaveLength(0);
  });

  it("logs spam to the sheet but skips the alert", async () => {
    const { d, rows, notifications } = deps();
    const ex = await runPipeline(
      { ...good, email: "offers@rankboost.example", message: "Guaranteed first page SEO ranking! Click here http://a.example http://b.example" },
      "api",
      d,
    );
    expect(ex.category).toBe("spam");
    expect(rows).toHaveLength(1);
    expect(ex.steps.find((s) => s.key === "notify")?.status).toBe("skipped");
    expect(notifications).toHaveLength(0);
  });

  it("falls back to rules when Claude refuses, and says so", async () => {
    const parse = vi.fn().mockResolvedValue({ stop_reason: "refusal", stop_details: { explanation: "test" } });
    const { d } = deps({ classifier: { name: "claude", client: { messages: { parse } } as ClaudeClientLike } });
    const ex = await runPipeline(good, "form", d);
    const classify = ex.steps.find((s) => s.key === "classify")!;
    expect(classify.adapter).toBe("keyword rules (fallback)");
    expect(classify.note).toMatch(/declined/);
    expect(ex.status).toBe("success");
  });

  it("marks the run as error when the sheet append fails, and sends no alert", async () => {
    const { d, notifications } = deps({ sheet: { name: "google-sheets", append: async () => { throw new Error("HTTP 403"); } } });
    const ex = await runPipeline(good, "form", d);
    expect(ex.status).toBe("error");
    expect(ex.steps.find((s) => s.key === "sheet")?.error).toBe("HTTP 403");
    expect(notifications).toHaveLength(0);
  });

  it("drops unknown fields before storing the payload", () => {
    expect(sanitizePayload({ name: "a", isAdmin: true })).toEqual({ name: "a", _ignoredFields: ["isAdmin"] });
  });
});

describe("seed data and config", () => {
  it("has 12 sample leads; one duplicate and one invalid stop early", async () => {
    expect(SEED_LEADS).toHaveLength(12);
    const { d, rows } = deps();
    const results = [];
    for (const s of SEED_LEADS) results.push(await runPipeline(s.payload, s.trigger, d));
    expect(results.filter((r) => r.status === "stopped")).toHaveLength(2);
    expect(rows).toHaveLength(10);
  });

  it("every test lead in the pool passes validation (no accents in emails)", async () => {
    for (let i = 0; i < 4; i++) {
      const lead = randomTestLead(() => (i + 0.5) / 4);
      const { d } = deps();
      expect((await runPipeline(lead, "test", d)).status, String(lead.email)).toBe("success");
    }
  });

  it("test leads never dedupe against each other", () => {
    const emails = new Set(Array.from({ length: 50 }, () => randomTestLead().email));
    expect(emails.size).toBeGreaterThan(45);
  });

  it("stays in demo mode without LEADFLOW_MODE=live, even with keys set", () => {
    const env = { ANTHROPIC_API_KEY: "x", SLACK_WEBHOOK_URL: "https://hooks.example" };
    expect(integrationStatus(env).every((s) => !s.live)).toBe(true);
    const a = buildAdapters([], env);
    expect([a.classifier.name, a.sheet.name, a.notifier.name]).toEqual(["rules", "in-memory", "log"]);
  });

  it("switches each integration on separately in live mode", () => {
    const env = { LEADFLOW_MODE: "live", SLACK_WEBHOOK_URL: "https://hooks.example" };
    const live = Object.fromEntries(integrationStatus(env).map((s) => [s.key, s.live]));
    expect(live).toEqual({ classifier: false, sheet: false, notify: true });
    expect(buildAdapters([], env).notifier.name).toBe("slack");
  });
});
