import { describe, it, expect, vi } from "vitest";
import { LlmHttpError, runIntake, worstCaseCostUsd, type IntakeDeps } from "./intake";

const MODEL = "openai/gpt-6-luna";
const goodJson = JSON.stringify({
  workloads: [{
    label: "Support bot",
    provider: { value: "openai", inferred: true }, modelHint: { value: "GPT-4-class", inferred: false },
    requestsPerMonth: { value: 40000, inferred: false }, inputTokens: { value: 3000, inferred: true },
    outputTokens: { value: 400, inferred: true }, taskType: { value: "chat", inferred: false },
    quality: { value: "good_enough", inferred: true }, prefixPct: { value: 60, inferred: true }, batchPct: { value: 0, inferred: true },
  }],
  missingInfo: [],
});
const text = "We run a support chatbot with about 40,000 chats a month and long system prompts.";

function deps(over: Partial<IntakeDeps> = {}): IntakeDeps & { callLlm: ReturnType<typeof vi.fn>; adjustBudget: ReturnType<typeof vi.fn> } {
  return {
    ipKey: "k", catalogueModelId: MODEL, llmConfigured: true,
    rateLimit: vi.fn().mockResolvedValue(true),
    reserveBudget: vi.fn().mockResolvedValue(true),
    adjustBudget: vi.fn().mockResolvedValue(undefined),
    callLlm: vi.fn().mockResolvedValue({ content: goodJson, promptTokens: 900, completionTokens: 300 }),
    ...over,
  } as never;
}

describe("intake endpoint logic", () => {
  it("returns validated data and settles the reservation to the real cost", async () => {
    const d = deps();
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(200);
    const reserve = worstCaseCostUsd(MODEL, text);
    const actual = (900 * 0.1 + 300 * 0.5) / 1e6;
    expect(d.adjustBudget).toHaveBeenCalledWith(expect.closeTo(actual - reserve, 10));
  });

  it("never calls the LLM once the daily cap is reached", async () => {
    const d = deps({ reserveBudget: vi.fn().mockResolvedValue(false) });
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(503);
    if (!r.body.ok) { expect(r.body.code).toBe("daily_cap_reached"); expect(r.body.fallback).toBe("manual_form"); }
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("never calls the LLM when the budget database errors (fails closed)", async () => {
    const d = deps({ reserveBudget: vi.fn().mockRejectedValue(new Error("db down")) });
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(503);
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("rate limits before spending any budget", async () => {
    const d = deps({ rateLimit: vi.fn().mockResolvedValue(false) });
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(429);
    expect(d.reserveBudget).not.toHaveBeenCalled();
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("rejects empty and over-long input without any LLM or budget activity", async () => {
    const d = deps();
    expect((await runIntake({ description: "hi" }, d)).status).toBe(400);
    expect((await runIntake({ description: "x".repeat(2001) }, d)).status).toBe(400);
    expect(d.reserveBudget).not.toHaveBeenCalled();
  });

  it("falls back to the manual form on invalid JSON from the model", async () => {
    const d = deps({ callLlm: vi.fn().mockResolvedValue({ content: "Sure! {nope", promptTokens: 10, completionTokens: 10 }) });
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(502);
    if (!r.body.ok) { expect(r.body.code).toBe("invalid_json"); expect(r.body.fallback).toBe("manual_form"); }
  });

  it("falls back on timeout and keeps the reservation (the call may still be billed)", async () => {
    const d = deps({ callLlm: vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError")) });
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(504);
    expect(d.adjustBudget).not.toHaveBeenCalled();
  });

  it("releases the reservation when the provider rejects the request", async () => {
    const d = deps({ callLlm: vi.fn().mockRejectedValue(new LlmHttpError(500)) });
    const r = await runIntake({ description: text }, d);
    expect(r.status).toBe(502);
    expect(d.adjustBudget).toHaveBeenCalledWith(-worstCaseCostUsd(MODEL, text));
  });

  it("makes no call when AI is not configured", async () => {
    const d = deps({ llmConfigured: false });
    expect((await runIntake({ description: text }, d)).status).toBe(503);
    expect(d.callLlm).not.toHaveBeenCalled();
  });

  it("under concurrency, calls the LLM at most cap/cost times", async () => {
    const one = worstCaseCostUsd(MODEL, text);
    let spent = 0;
    const cap = one * 3.5; // room for exactly 3 calls
    const d = deps({ reserveBudget: async (usd: number) => { if (spent + usd <= cap) { spent += usd; return true; } return false; } });
    await Promise.all(Array.from({ length: 20 }, () => runIntake({ description: text }, d)));
    expect(d.callLlm).toHaveBeenCalledTimes(3);
  });
});
