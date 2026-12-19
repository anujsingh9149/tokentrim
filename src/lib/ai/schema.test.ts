import { describe, it, expect } from "vitest";
import { parseIntake } from "./schema";

const f = <T,>(value: T, inferred = false) => ({ value, inferred });
const valid = {
  workloads: [{
    label: "Support chatbot", provider: f("openai", true), modelHint: f("GPT-4-class", false),
    requestsPerMonth: f(40000), inputTokens: f(3000, true), outputTokens: f(400, true),
    taskType: f("chat"), quality: f("good_enough", true), prefixPct: f(60, true), batchPct: f(0, true),
  }],
  missingInfo: ["Exact model name"],
};

describe("AI intake validation", () => {
  it("accepts valid structured output and keeps inferred flags", () => {
    const r = parseIntake(JSON.stringify(valid));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.workloads[0].inputTokens.inferred).toBe(true);
  });

  it("rejects schema-invalid output and falls back to the manual form", () => {
    const bad = structuredClone(valid) as typeof valid;
    (bad.workloads[0].requestsPerMonth as { value: number }).value = -5;
    const r = parseIntake(JSON.stringify(bad));
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.reason).toBe("schema_validation"); expect(r.fallback).toBe("manual_form"); }
  });

  it("rejects unparseable JSON and falls back to the manual form", () => {
    const r = parseIntake("Sure! Here is your JSON: {oops");
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.reason).toBe("invalid_json"); expect(r.fallback).toBe("manual_form"); }
  });

  it("rejects unknown extra fields (strict schema)", () => {
    const r = parseIntake(JSON.stringify({ ...valid, monthlyCostUsd: 123 }));
    expect(r.ok).toBe(false);
  });
});

import { readFileSync } from "node:fs";
import { SYSTEM_PROMPT } from "./prompt";

describe("PROMPTS.md", () => {
  it("contains the exact system prompt used in code (no drift)", () => {
    expect(readFileSync("PROMPTS.md", "utf8")).toContain(SYSTEM_PROMPT);
  });
});
