import { describe, it, expect } from "vitest";
import { intakeToDrafts, resolveModel } from "./resolve";
import { parseIntake } from "./schema";

describe("resolveModel", () => {
  it("maps legacy 'GPT-4-class' to the current mid-tier OpenAI model and marks it inferred", () => {
    const r = resolveModel(null, "GPT-4-class");
    expect(r).toMatchObject({ provider: "openai", modelId: "openai/gpt-6.2-sol", inferred: true });
  });
  it("matches an exact catalogue name without marking it inferred", () => {
    expect(resolveModel(null, "Claude Sonnet 5.5")).toMatchObject({ modelId: "anthropic/sonnet-5.5", inferred: false });
  });
  it("picks the small model for 'flash' hints and returns null when nothing is known", () => {
    expect(resolveModel("google", "gemini flash")?.modelId).toBe("google/gemini-3.1-flash-lite");
    expect(resolveModel(null, null)).toBeNull();
  });
});

describe("intakeToDrafts", () => {
  it("flags missing values and inferred values for the review step", () => {
    const f = (value: unknown, inferred = false) => ({ value, inferred });
    const parsed = parseIntake(JSON.stringify({ workloads: [{ label: "Bot", provider: f("openai", true), modelHint: f("GPT-4-class"),
      requestsPerMonth: f(null), inputTokens: f(3000, true), outputTokens: f(400, true), taskType: f("chat"),
      quality: f(null), prefixPct: f(60, true), batchPct: f(null) }], missingInfo: ["volume"] }));
    if (!parsed.ok) throw new Error("fixture must be valid");
    const [d] = intakeToDrafts(parsed.data);
    expect(d.missing).toContain("requests");
    expect(d.draft.requests).toBe("");
    expect(d.inferred.inputTokens).toBe(true);
    expect(d.inferred.quality).toBe(true); // defaulted, so user must check it
  });
});
