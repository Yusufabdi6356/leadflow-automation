import { DESKS } from "../constants";
import type { Budget, Category, Classification, Enrichment, LeadInput, Route, ScoreResult, ScoreRule, Tier } from "../types";
import { isUrgent } from "./classify";

const BUDGET_POINTS: Record<Budget, number> = {
  lt5k: 5,
  "5-15k": 15,
  "15-50k": 25,
  "50k+": 35,
  unsure: 8,
};

const CATEGORY_POINTS: Record<Category, number> = {
  automation: 15,
  web_build: 15,
  data_analytics: 15,
  design_brand: 10,
  partnership: 5,
  support: 0,
  other: 0,
  careers: -10,
  spam: -40,
};

const PRIORITY_POINTS = { high: 15, medium: 8, low: 0 } as const;

export function tierFor(score: number): Tier {
  if (score >= 70) return "hot";
  if (score >= 40) return "warm";
  return "cold";
}

export function routeFor(category: Category, tier: Tier): Route | null {
  if (category === "spam") return null;
  const desk = DESKS[category];
  return { ...desk, mention: tier === "hot" };
}

/** Plain additive rules, so every point on the sheet can be traced back to a reason. */
export function scoreLead(lead: LeadInput, enrichment: Enrichment, classification: Classification): ScoreResult {
  const breakdown: ScoreRule[] = [];
  const add = (rule: string, points: number) => {
    if (points !== 0) breakdown.push({ rule, points });
  };

  add(`Budget: ${lead.budget}`, BUDGET_POINTS[lead.budget]);
  if (enrichment.disposable) add("Disposable inbox", -20);
  else if (!enrichment.freeMail) add("Business email domain", 15);
  if (enrichment.companyDomainMatch) add("Company matches domain", 5);
  add(`Category: ${classification.category}`, CATEGORY_POINTS[classification.category]);
  add(`Priority: ${classification.priority}`, PRIORITY_POINTS[classification.priority]);
  if (lead.message.length >= 120) add("Detailed message (120+ chars)", 5);
  if (isUrgent(lead.message)) add("Mentions a timeline", 5);

  const raw = breakdown.reduce((sum, r) => sum + r.points, 0);
  const score = Math.max(0, Math.min(100, raw));
  const tier = tierFor(score);
  return { score, tier, breakdown, route: routeFor(classification.category, tier) };
}
