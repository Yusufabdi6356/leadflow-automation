import Anthropic from "@anthropic-ai/sdk";
import type { ClaudeClientLike } from "./pipeline/classify";
import { createLogNotifier, createSlackNotifier, type Notifier } from "./pipeline/notify";
import type { ClassifierChoice } from "./pipeline/run";
import { createGoogleSheet, createMemorySheet, type SheetAdapter } from "./pipeline/sheet";
import type { SheetRow } from "./types";

type Env = Record<string, string | undefined>;

export interface IntegrationStatus {
  key: "classifier" | "sheet" | "notify";
  label: string;
  live: boolean;
  adapter: string;
  detail: string;
}

const has = (env: Env, ...keys: string[]) => keys.every((k) => (env[k] ?? "").trim().length > 0);

/** Demo mode unless LEADFLOW_MODE=live and the integration's own env vars are set. */
export function isLiveMode(env: Env = process.env): boolean {
  return (env.LEADFLOW_MODE ?? "demo").toLowerCase() === "live";
}

export function integrationStatus(env: Env = process.env): IntegrationStatus[] {
  const live = isLiveMode(env);
  const claude = live && has(env, "ANTHROPIC_API_KEY");
  const sheets = live && has(env, "GOOGLE_SERVICE_ACCOUNT_EMAIL", "GOOGLE_PRIVATE_KEY", "GOOGLE_SHEET_ID");
  const slack = live && has(env, "SLACK_WEBHOOK_URL");
  return [
    {
      key: "classifier",
      label: "Classifier",
      live: claude,
      adapter: claude ? "Claude structured output" : "Keyword rules",
      detail: claude ? "claude-opus-5-5 via the Anthropic SDK" : "Needs LEADFLOW_MODE=live and ANTHROPIC_API_KEY",
    },
    {
      key: "sheet",
      label: "Sheet",
      live: sheets,
      adapter: sheets ? "Google Sheets API" : "In-memory sheet",
      detail: sheets
        ? `Appending to tab "${env.GOOGLE_SHEET_TAB || "Leads"}"`
        : "Needs LEADFLOW_MODE=live and the GOOGLE_* service-account vars",
    },
    {
      key: "notify",
      label: "Alerts",
      live: slack,
      adapter: slack ? "Slack incoming webhook" : "Notification log",
      detail: slack ? "Posting to the configured webhook" : "Needs LEADFLOW_MODE=live and SLACK_WEBHOOK_URL",
    },
  ];
}

/** Wraps a live sheet so the app still shows the rows it appended in this instance. */
function mirrored(adapter: SheetAdapter, rows: SheetRow[]): SheetAdapter {
  return {
    name: adapter.name,
    async append(row) {
      const result = await adapter.append(row);
      rows.push(row);
      return result;
    },
  };
}

export interface Adapters {
  classifier: ClassifierChoice;
  sheet: SheetAdapter;
  notifier: Notifier;
  hotNotifier?: Notifier;
}

export function demoAdapters(rows: SheetRow[]): Adapters {
  return { classifier: { name: "rules" }, sheet: createMemorySheet(rows), notifier: createLogNotifier() };
}

export function buildAdapters(rows: SheetRow[], env: Env = process.env): Adapters {
  const status = Object.fromEntries(integrationStatus(env).map((s) => [s.key, s.live]));
  const adapters = demoAdapters(rows);

  if (status.classifier) {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    adapters.classifier = { name: "claude", client: client as unknown as ClaudeClientLike };
  }
  if (status.sheet) {
    adapters.sheet = mirrored(
      createGoogleSheet({
        clientEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
        privateKey: env.GOOGLE_PRIVATE_KEY!,
        spreadsheetId: env.GOOGLE_SHEET_ID!,
        tab: env.GOOGLE_SHEET_TAB || "Leads",
      }),
      rows,
    );
  }
  if (status.notify) {
    adapters.notifier = createSlackNotifier(env.SLACK_WEBHOOK_URL!);
    if (has(env, "SLACK_WEBHOOK_URL_HOT")) adapters.hotNotifier = createSlackNotifier(env.SLACK_WEBHOOK_URL_HOT!);
  }
  return adapters;
}
