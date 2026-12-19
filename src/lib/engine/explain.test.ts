import { describe, it, expect } from "vitest";
import { calculateLine } from "./engine";
import { explainLine } from "./explain";
import { parseDraft, EXAMPLE_DRAFTS } from "@/lib/workload/state";

describe("explainLine", () => {
  it("gives a one-line, honest explanation for a real workload", () => {
    const p = parseDraft(EXAMPLE_DRAFTS[1]);
    if (!p.ok) throw new Error("example must be valid");
    const r = calculateLine(p.line);
    const text = explainLine(r);
    expect(text.length).toBeGreaterThan(20);
    expect(r.monthlySavings).toBeGreaterThan(0);
    expect(r.optimizedCost).toBeLessThanOrEqual(r.currentCost);
  });
});
