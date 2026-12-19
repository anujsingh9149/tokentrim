import { getModel } from "@/lib/pricing/catalogue";
import { MAX_DESCRIPTION_CHARS, MAX_OUTPUT_TOKENS, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { parseIntake, type IntakeResult } from "@/lib/ai/schema";

export const DAILY_CAP_USD = 5;
export const LLM_TIMEOUT_MS = 15_000;
export const RATE_LIMITS = { perWindow: { limit: 5, seconds: 600 }, perDay: { limit: 20, seconds: 86_400 } };

export class LlmHttpError extends Error { constructor(public status: number) { super(`LLM HTTP ${status}`); } }
export interface LlmReply { content: string; promptTokens: number; completionTokens: number }

export interface IntakeDeps {
  /** Hashed client key, never the raw IP. */
  ipKey: string;
  /** Model id used for the call; its price must exist in the catalogue or no call is made. */
  catalogueModelId: string;
  llmConfigured: boolean;
  rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean>;
  reserveBudget(usd: number): Promise<boolean>;
  adjustBudget(deltaUsd: number): Promise<void>;
  callLlm(system: string, user: string, signal: AbortSignal): Promise<LlmReply>;
}

export type IntakeCode = "invalid_input" | "ai_unavailable" | "rate_limited" | "daily_cap_reached" | "timeout"
  | "provider_rate_limited" | "ai_failed" | "invalid_json" | "schema_validation";
export type IntakeOutcome =
  | { status: 200; body: { ok: true; data: IntakeResult } }
  | { status: number; body: { ok: false; code: IntakeCode; message: string; fallback: "manual_form" } };

const fail = (status: number, code: IntakeCode, message: string): IntakeOutcome =>
  ({ status, body: { ok: false, code, message: `${message} You can fill in the form manually - the calculator works without AI.`, fallback: "manual_form" } });

/** Worst-case cost of one call, used to reserve budget BEFORE calling the LLM. Deliberately pessimistic. */
export function worstCaseCostUsd(catalogueModelId: string, userText: string): number {
  const m = getModel(catalogueModelId);
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + userText.length) / 2); // 2 chars/token is pessimistic
  return (inputTokens * m.inputPerM + MAX_OUTPUT_TOKENS * m.outputPerM) / 1_000_000;
}

export async function runIntake(body: unknown, deps: IntakeDeps): Promise<IntakeOutcome> {
  const text = typeof (body as { description?: unknown })?.description === "string" ? (body as { description: string }).description.trim() : "";
  if (text.length < 10) return fail(400, "invalid_input", "Please describe your workload in at least a sentence.");
  if (text.length > MAX_DESCRIPTION_CHARS) return fail(400, "invalid_input", `Descriptions are limited to ${MAX_DESCRIPTION_CHARS} characters.`);
  if (!deps.llmConfigured) return fail(503, "ai_unavailable", "AI intake is not available right now.");

  let reserve: number;
  try { reserve = worstCaseCostUsd(deps.catalogueModelId, text); }
  catch { return fail(503, "ai_unavailable", "AI intake is not available right now."); } // unknown price => no call

  try {
    const okWindow = await deps.rateLimit(`intake:w:${deps.ipKey}`, RATE_LIMITS.perWindow.limit, RATE_LIMITS.perWindow.seconds);
    const okDay = okWindow && await deps.rateLimit(`intake:d:${deps.ipKey}`, RATE_LIMITS.perDay.limit, RATE_LIMITS.perDay.seconds);
    if (!okWindow || !okDay) return fail(429, "rate_limited", "Too many requests from your network. Please try again later.");
    // Fail closed: if we cannot prove there is budget, we do not call the LLM.
    if (!(await deps.reserveBudget(reserve))) return fail(503, "daily_cap_reached", "Today's AI budget has been used up.");
  } catch {
    return fail(503, "ai_unavailable", "AI intake is not available right now.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);
  let reply: LlmReply;
  try {
    reply = await deps.callLlm(SYSTEM_PROMPT, text, controller.signal);
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof LlmHttpError) {
      await deps.adjustBudget(-reserve).catch(() => {}); // rejected request: not billed, release the reservation
      return err.status === 429
        ? fail(503, "provider_rate_limited", "The AI provider is busy right now.")
        : fail(502, "ai_failed", "The AI request failed.");
    }
    // Timeout/network error: the request may still be billed, so the reservation stays.
    return fail(504, "timeout", "The AI took too long to answer.");
  }
  clearTimeout(timer);

  const m = getModel(deps.catalogueModelId);
  const actual = (reply.promptTokens * m.inputPerM + reply.completionTokens * m.outputPerM) / 1_000_000;
  await deps.adjustBudget(actual - reserve).catch(() => {});

  const parsed = parseIntake(reply.content);
  if (!parsed.ok) return fail(502, parsed.reason, parsed.message);
  return { status: 200, body: { ok: true, data: parsed.data } };
}
