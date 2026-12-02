import { BUDGET_LABELS, CATEGORY_LABELS } from "../constants";
import type { Classification, LeadInput, Route, ScoreResult, SlackPayload } from "../types";

const TIER_WORD = { hot: "Hot", warm: "Warm", cold: "Cold" } as const;

/** Slack Block Kit message. The same payload is logged in demo mode and posted in live mode. */
export function buildSlackPayload(
  leadId: string,
  lead: LeadInput,
  classification: Classification,
  score: ScoreResult,
  route: Route,
): SlackPayload {
  const who = lead.company ? `${lead.name} (${lead.company})` : lead.name;
  const mention = route.mention ? "<!here> " : "";
  const text = `${mention}${TIER_WORD[score.tier]} lead ${leadId}: ${who}, score ${score.score}. Routed to ${route.desk}.`;
  return {
    text,
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: `${mention}*${TIER_WORD[score.tier]} lead* ${leadId}: *${who}*` },
      },
      { type: "section", text: { type: "mrkdwn", text: `> ${classification.summary}` } },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Score*\n${score.score} (${score.tier})` },
          { type: "mrkdwn", text: `*Category*\n${CATEGORY_LABELS[classification.category]}` },
          { type: "mrkdwn", text: `*Budget*\n${BUDGET_LABELS[lead.budget]}` },
          { type: "mrkdwn", text: `*Owner*\n${route.owner}, ${route.desk}` },
        ],
      },
      { type: "context", elements: [{ type: "mrkdwn", text: `Reply to <mailto:${lead.email}|${lead.email}>` }] },
    ],
  };
}

export interface NotifyResult {
  adapter: "log" | "slack";
  delivered: boolean;
  status: number | null;
}

export interface Notifier {
  name: "log" | "slack";
  send(payload: SlackPayload): Promise<NotifyResult>;
}

/* Demo adapter: the payload goes to the notification log only. */
export function createLogNotifier(): Notifier {
  return {
    name: "log",
    async send() {
      return { adapter: "log", delivered: true, status: null };
    },
  };
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/* Live adapter: Slack incoming webhook. Hot leads can go to a second webhook. */
export function createSlackNotifier(webhookUrl: string, fetchImpl: FetchLike = fetch): Notifier {
  return {
    name: "slack",
    async send(payload) {
      const res = await fetchImpl(webhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Slack webhook returned HTTP ${res.status}.`);
      return { adapter: "slack", delivered: true, status: res.status };
    },
  };
}
