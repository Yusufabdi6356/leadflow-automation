export const BUDGETS = ["lt5k", "5-15k", "15-50k", "50k+", "unsure"] as const;
export type Budget = (typeof BUDGETS)[number];

export const CATEGORIES = [
  "automation",
  "web_build",
  "data_analytics",
  "design_brand",
  "support",
  "partnership",
  "careers",
  "spam",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const PRIORITIES = ["high", "medium", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Tier = "hot" | "warm" | "cold";
export type Trigger = "form" | "test" | "seed" | "api";

/** Raw payload as it arrives from the form or a webhook. Nothing is trusted yet. */
export type RawLead = Record<string, unknown>;

export interface LeadInput {
  name: string;
  email: string;
  company: string;
  budget: Budget;
  message: string;
}

export interface Enrichment {
  domain: string;
  freeMail: boolean;
  disposable: boolean;
  companyDomainMatch: boolean;
  tld: string;
  signals: string[];
  industryHint: string | null;
  region: string | null;
}

export interface Classification {
  category: Category;
  priority: Priority;
  summary: string;
}

export interface ScoreRule {
  rule: string;
  points: number;
}

export interface Route {
  desk: string;
  owner: string;
  channel: string;
  mention: boolean;
}

export interface ScoreResult {
  score: number;
  tier: Tier;
  breakdown: ScoreRule[];
  route: Route | null;
}

export interface SheetRow {
  timestamp: string;
  leadId: string;
  name: string;
  email: string;
  company: string;
  domain: string;
  budget: Budget;
  category: Category;
  priority: Priority;
  score: number;
  tier: Tier;
  desk: string;
  summary: string;
  source: Trigger;
}

export interface SlackPayload {
  text: string;
  blocks: unknown[];
}

export interface NotificationEntry {
  id: string;
  sentAt: string;
  leadId: string;
  executionId: number;
  channel: string;
  adapter: "log" | "slack";
  delivered: boolean;
  tier: Tier;
  payload: SlackPayload;
}

export type StepKey =
  | "trigger"
  | "validate"
  | "dedupe"
  | "enrich"
  | "classify"
  | "score"
  | "sheet"
  | "notify";

/** "stopped" means the step ran fine and ended the flow on purpose (invalid input, duplicate). */
export type StepStatus = "success" | "stopped" | "error" | "skipped";

export interface StepRun {
  key: StepKey;
  name: string;
  status: StepStatus;
  adapter: string;
  startedAt: string;
  durationMs: number;
  input: unknown;
  output: unknown;
  note?: string;
  error?: string;
}

export type ExecutionStatus = "success" | "stopped" | "error";

export interface Execution {
  id: number;
  trigger: Trigger;
  status: ExecutionStatus;
  statusReason?: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  leadId: string | null;
  lead: { name: string; email: string; company: string };
  score: number | null;
  tier: Tier | null;
  category: Category | null;
  steps: StepRun[];
}
