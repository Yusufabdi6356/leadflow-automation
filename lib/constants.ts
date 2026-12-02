import type { Budget, Category, StepKey } from "./types";

export const AGENCY = {
  name: "Kestrel & Fig",
  tagline: "A small studio for web builds, workflow automation and data work.",
};

export const BUDGET_LABELS: Record<Budget, string> = {
  lt5k: "Under $5k",
  "5-15k": "$5k to $15k",
  "15-50k": "$15k to $50k",
  "50k+": "$50k or more",
  unsure: "Not sure yet",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  automation: "Automation",
  web_build: "Web build",
  data_analytics: "Data and analytics",
  design_brand: "Design and brand",
  support: "Existing client support",
  partnership: "Partnership",
  careers: "Careers",
  spam: "Spam",
  other: "Other",
};

/** Which desk picks up which kind of lead. Spam is never routed. */
export const DESKS: Record<Exclude<Category, "spam">, { desk: string; owner: string; channel: string }> = {
  automation: { desk: "Automation desk", owner: "Mara Quinn", channel: "#leads-automation" },
  web_build: { desk: "Web desk", owner: "Theo Lindqvist", channel: "#leads-web" },
  data_analytics: { desk: "Data desk", owner: "Ines Barros", channel: "#leads-data" },
  design_brand: { desk: "Design desk", owner: "Kofi Mensah", channel: "#leads-design" },
  support: { desk: "Client success", owner: "Ruth Adeyemi", channel: "#client-success" },
  partnership: { desk: "Founders", owner: "Sam Hartley", channel: "#partnerships" },
  careers: { desk: "Hiring", owner: "Ruth Adeyemi", channel: "#hiring" },
  other: { desk: "Web desk", owner: "Theo Lindqvist", channel: "#leads-general" },
};

export const STEP_NAMES: Record<StepKey, string> = {
  trigger: "Form webhook",
  validate: "Validate",
  dedupe: "Dedupe by email",
  enrich: "Enrich",
  classify: "Classify",
  score: "Score and route",
  sheet: "Append to sheet",
  notify: "Notify",
};

export const STEP_ORDER: StepKey[] = [
  "trigger",
  "validate",
  "dedupe",
  "enrich",
  "classify",
  "score",
  "sheet",
  "notify",
];

export const SHEET_COLUMNS = [
  "Timestamp",
  "Lead ID",
  "Name",
  "Email",
  "Company",
  "Domain",
  "Budget",
  "Category",
  "Priority",
  "Score",
  "Tier",
  "Desk",
  "Summary",
  "Source",
] as const;
