import { describe, it, expect } from "vitest";
import { EXAMPLE_DRAFTS, newDraft, parseDraft } from "./state";

describe("workload form validation", () => {
  it("accepts the example workloads", () => {
    for (const d of EXAMPLE_DRAFTS) expect(parseDraft(d).ok).toBe(true);
  });
  it("rejects negative, fractional, empty and out-of-range numbers", () => {
    const r = parseDraft({ ...newDraft("x"), requests: "-5", inputTokens: "1.5", outputTokens: "", prefixPct: "120", batchPct: "-1" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["batchPct", "inputTokens", "outputTokens", "prefixPct", "requests"]);
  });
  it("rejects a model that does not belong to the chosen provider", () => {
    const r = parseDraft({ ...EXAMPLE_DRAFTS[0], provider: "anthropic" });
    expect(r.ok).toBe(false);
  });
});
