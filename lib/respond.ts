import type { ScoreResult } from "./types";
import type { RunResult } from "./store";

/**
 * Shape returned to the browser after a run: a short summary plus the full
 * execution, sheet row and alert, which the browser keeps as its demo state.
 */
export function executionResponse({ execution, row, notification }: RunResult) {
  const validate = execution.steps.find((s) => s.key === "validate");
  const score = execution.steps.find((s) => s.key === "score")?.output as ScoreResult | null | undefined;
  const errors =
    validate?.status === "stopped" ? ((validate.output as { errors?: Record<string, string> })?.errors ?? {}) : undefined;
  const body = {
    executionId: execution.id,
    status: execution.status,
    statusReason: execution.statusReason ?? null,
    leadId: execution.leadId,
    score: execution.score,
    tier: execution.tier,
    category: execution.category,
    desk: score?.route?.desk ?? null,
    owner: score?.route?.owner ?? null,
    ...(errors ? { errors } : {}),
    run: { execution, row, notification },
  };
  const status = errors ? 422 : execution.status === "error" ? 502 : 200;
  return Response.json(body, { status });
}
