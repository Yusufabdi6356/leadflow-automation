import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { classifyWithClaude, classifyWithRules, ClassifierError, type ClaudeClientLike } from "@/lib/pipeline/classify";
import { dedupeLead, normalizeEmail } from "@/lib/pipeline/dedupe";
import { enrichLead } from "@/lib/pipeline/enrich";
import { buildSlackPayload, createLogNotifier, createSlackNotifier } from "@/lib/pipeline/notify";
import { routeFor, scoreLead, tierFor } from "@/lib/pipeline/score";
import { buildServiceAccountJwt, createGoogleSheet, createMemorySheet, normalizePrivateKey, toSheetValues } from "@/lib/pipeline/sheet";
import { validateLead } from "@/lib/pipeline/validate";
import type { LeadInput, SheetRow } from "@/lib/types";

const lead: LeadInput = {
  name: "Dara Whitlock",
  email: "dara@ashgrovevets.example",
  company: "Ashgrove Vets",
  budget: "15-50k",
  message: "We run four vet clinics and want booking reminders automated before the new year. All manual today.",
};

describe("1. validate", () => {
  it("accepts a good lead and normalises email case", () => {
    const r = validateLead({ ...lead, email: "  Dara@AshgroveVets.example " });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lead.email).toBe("dara@ashgrovevets.example");
  });
  it("returns one message per bad field", () => {
    const r = validateLead({ name: "R", email: "not-an-email", budget: "cheap", message: "hi" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["budget", "email", "message", "name"]);
  });
  it("defaults company to empty and rejects a filled honeypot", () => {
    const noCompany: Record<string, unknown> = { ...lead };
    delete noCompany.company;
    const r = validateLead(noCompany);
    expect(r.ok && r.lead.company).toBe("");
    const bot = validateLead({ ...lead, website: "http://spam.example" });
    expect(bot.ok).toBe(false);
    if (!bot.ok) expect(bot.errors.website).toBeDefined();
  });
});

describe("2. dedupe", () => {
  it("normalises case and +tags", () => {
    expect(normalizeEmail(" Priya+site@TidewaterOrtho.example ")).toBe("priya@tidewaterortho.example");
  });
  it("flags a lead already in the index", () => {
    const seen = new Map([["priya@tidewaterortho.example", "LF-0001"]]);
    expect(dedupeLead("Priya@TidewaterOrtho.example", seen)).toMatchObject({ duplicate: true, duplicateOf: "LF-0001", checkedAgainst: 1 });
    expect(dedupeLead("someone@else.com", seen).duplicate).toBe(false);
  });
});

describe("3. enrich", () => {
  it("reads the company domain and signals", () => {
    const e = enrichLead("dara@ashgrovevets.example", "Ashgrove Vets");
    expect(e).toMatchObject({ domain: "ashgrovevets.example", freeMail: false, disposable: false, companyDomainMatch: true, industryHint: "Healthcare" });
    expect(e.signals).toContain("Business email domain");
  });
  it("detects free mail and disposable inboxes", () => {
    expect(enrichLead("marcus@gmail.com", "").freeMail).toBe(true);
    expect(enrichLead("x@mailinator.com", "").disposable).toBe(true);
  });
  it("uses TLD hints for region and industry", () => {
    expect(enrichLead("jonas@kleinwerk.de", "Kleinwerk GmbH").region).toBe("Germany");
    expect(enrichLead("g@fernhill.edu", "Fernhill Community College").industryHint).toBe("Education");
  });
});

describe("4. classify (rules)", () => {
  const e = enrichLead(lead.email, lead.company);
  it("finds automation intent and urgency", () => {
    const c = classifyWithRules(lead, e);
    expect(c.category).toBe("automation");
    expect(c.urgent).toBe(true);
    expect(c.priority).toBe("high");
    expect(c.summary).toContain("Ashgrove Vets");
  });
  it("marks link-stuffed pitches as spam", () => {
    const spam = { ...lead, message: "Guaranteed first page SEO ranking, click here http://a.example http://b.example" };
    expect(classifyWithRules(spam, e).category).toBe("spam");
  });
  it("routes job requests to careers with low priority", () => {
    const c = classifyWithRules({ ...lead, message: "Are you hiring junior developers? I can send my CV and portfolio." }, e);
    expect(c).toMatchObject({ category: "careers", priority: "low" });
  });
});

describe("4. classify (Claude adapter, stubbed client)", () => {
  const e = enrichLead(lead.email, lead.company);
  const stub = (res: Awaited<ReturnType<ClaudeClientLike["messages"]["parse"]>>) => {
    const parse = vi.fn().mockResolvedValue(res);
    return { client: { messages: { parse } } as ClaudeClientLike, parse };
  };

  it("sends model, schema format and no temperature, then reads parsed output", async () => {
    const { client, parse } = stub({
      stop_reason: "end_turn",
      parsed_output: { category: "automation", priority: "high", summary: "Ashgrove Vets wants  reminders automated." },
      model: "claude-opus-5-5",
      usage: { input_tokens: 300, output_tokens: 40 },
    });
    const c = await classifyWithClaude(lead, e, client);
    expect(c).toMatchObject({ category: "automation", priority: "high", summary: "Ashgrove Vets wants reminders automated." });
    const params = parse.mock.calls[0][0] as Record<string, unknown>;
    expect(params.model).toBe("claude-opus-5-5");
    expect(params).not.toHaveProperty("temperature");
    expect((params.output_config as { format: unknown }).format).toBeDefined();
  });
  it("throws on a refusal before reading content", async () => {
    const { client } = stub({ stop_reason: "refusal", parsed_output: { category: "spam", priority: "low", summary: "x" } });
    await expect(classifyWithClaude(lead, e, client)).rejects.toBeInstanceOf(ClassifierError);
  });
  it("throws when the model stops for max_tokens", async () => {
    const { client } = stub({ stop_reason: "max_tokens", parsed_output: null });
    await expect(classifyWithClaude(lead, e, client)).rejects.toThrow(/max_tokens/);
  });
});

describe("5. score", () => {
  it("adds up traceable rules and routes hot leads with a mention", () => {
    const e = enrichLead(lead.email, lead.company);
    const s = scoreLead(lead, e, { category: "automation", priority: "high", summary: "" });
    expect(s.score).toBe(s.breakdown.reduce((n, r) => n + r.points, 0));
    expect(s.tier).toBe("hot");
    expect(s.route).toMatchObject({ desk: "Automation desk", mention: true });
  });
  it("clamps to 0..100 and never routes spam", () => {
    const e = enrichLead("x@mailinator.com", "");
    const s = scoreLead({ ...lead, budget: "lt5k", message: "short" }, e, { category: "spam", priority: "low", summary: "" });
    expect(s.score).toBe(0);
    expect(s.route).toBeNull();
  });
  it("has tier thresholds at 40 and 70", () => {
    expect([tierFor(39), tierFor(40), tierFor(69), tierFor(70)]).toEqual(["cold", "warm", "warm", "hot"]);
    expect(routeFor("web_build", "warm")?.mention).toBe(false);
  });
});

const row: SheetRow = {
  timestamp: "2026-12-02T10:00:00.000Z", leadId: "LF-0001", name: "Dara", email: "dara@ashgrovevets.example", company: "Ashgrove Vets",
  domain: "ashgrovevets.example", budget: "15-50k", category: "automation", priority: "high", score: 80, tier: "hot",
  desk: "Automation desk", summary: "s", source: "form",
};

describe("6. sheet", () => {
  it("memory sheet appends with a header offset", async () => {
    const rows: SheetRow[] = [];
    const r = await createMemorySheet(rows).append(row);
    expect(rows).toHaveLength(1);
    expect(r).toMatchObject({ rowNumber: 2, updatedRange: "Leads!A2:N2" });
    expect(toSheetValues(row)).toHaveLength(14);
  });
  it("Google adapter signs a verifiable JWT, gets a token once and appends", async () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const jwt = buildServiceAccountJwt("svc@example.iam", pem, 1_700_000_000_000);
    const [h, c, sig] = jwt.split(".");
    const ok = createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(sig, "base64url"));
    expect(ok).toBe(true);
    expect(normalizePrivateKey("a\\nb")).toBe("a\nb");

    const fetchImpl = vi.fn(async (url: string) => {
      if (url.includes("oauth2")) return Response.json({ access_token: "tok", expires_in: 3600 });
      return Response.json({ updates: { updatedRange: "Leads!A7:N7" } });
    });
    const sheet = createGoogleSheet({ clientEmail: "svc@example.iam", privateKey: pem, spreadsheetId: "abc", tab: "Leads" }, fetchImpl, () => 1_700_000_000_000);
    expect((await sheet.append(row)).rowNumber).toBe(7);
    await sheet.append(row);
    expect(fetchImpl.mock.calls.filter(([u]) => String(u).includes("oauth2"))).toHaveLength(1);
    const [, init] = fetchImpl.mock.calls[1] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer tok");
  });
  it("Google adapter surfaces HTTP errors", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const fetchImpl = vi.fn(async () => new Response("no", { status: 403 }));
    const sheet = createGoogleSheet({ clientEmail: "a", privateKey: pem, spreadsheetId: "b", tab: "Leads" }, fetchImpl);
    await expect(sheet.append(row)).rejects.toThrow(/403/);
  });
});

describe("7. notify", () => {
  const e = enrichLead(lead.email, lead.company);
  const c = { category: "automation" as const, priority: "high" as const, summary: "Ashgrove Vets wants reminders automated." };
  const s = scoreLead(lead, e, c);
  const payload = buildSlackPayload("LF-0009", lead, c, s, s.route!);

  it("builds a Block Kit payload with @here for hot leads", () => {
    expect(payload.text).toMatch(/^<!here> Hot lead LF-0009/);
    expect(payload.blocks).toHaveLength(4);
  });
  it("log notifier never touches the network", async () => {
    expect(await createLogNotifier().send(payload)).toEqual({ adapter: "log", delivered: true, status: null });
  });
  it("Slack notifier posts JSON and throws on failure", async () => {
    const ok = vi.fn(async () => new Response("ok", { status: 200 }));
    expect(await createSlackNotifier("https://hooks.example/x", ok).send(payload)).toMatchObject({ delivered: true, status: 200 });
    expect(JSON.parse((ok.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).text).toBe(payload.text);
    const bad = vi.fn(async () => new Response("no", { status: 404 }));
    await expect(createSlackNotifier("https://hooks.example/x", bad).send(payload)).rejects.toThrow(/404/);
  });
});
