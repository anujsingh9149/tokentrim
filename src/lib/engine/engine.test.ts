import { describe, it, expect } from "vitest";
import { calculateLine, calculateReport, ASSUMPTIONS } from "./engine";
import type { ModelPricing, WorkloadLine } from "@/lib/pricing/types";

const mk = (o: Partial<ModelPricing> & Pick<ModelPricing, "id" | "category" | "qualityTier" | "inputPerM" | "outputPerM">): ModelPricing => ({
  provider: "openai", name: o.id, cacheWritePerM: null, cacheReadPerM: null, cacheMinTokens: 1024,
  batchInputPerM: null, batchOutputPerM: null, sourceUrl: "https://example.test", verifiedOn: "2026-12-17", ...o,
});

const big = mk({ id: "big", category: "flagship", qualityTier: 1, inputPerM: 10, outputPerM: 30,
  cacheWritePerM: 12.5, cacheReadPerM: 1, batchInputPerM: 5, batchOutputPerM: 15 });
const mid = mk({ id: "mid", category: "mid", qualityTier: 2, inputPerM: 2, outputPerM: 6 });
const small = mk({ id: "small", category: "small", qualityTier: 3, inputPerM: 1, outputPerM: 3 });
const CAT = [big, mid, small];

const line = (o: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: "l1", modelId: "big", requestsPerMonth: 100_000, inputTokens: 1000, outputTokens: 500,
  taskType: "chat", quality: "frontier", prefixPct: 0, batchPct: 0, ...o,
});

describe("cost engine", () => {
  it("calculates current monthly cost from per-token prices", () => {
    // 1e5 * (1000*$10 + 500*$30) / 1e6 = $2,500
    expect(calculateLine(line(), CAT).currentCost).toBeCloseTo(2500, 6);
  });

  it("downgrades to the cheapest model that meets the quality requirement", () => {
    const r = calculateLine(line({ taskType: "classification", quality: "good_enough" }), CAT);
    expect(r.strategy).toBe("downgrade");
    expect(r.segments[0].model.id).toBe("small");
    expect(r.optimizedCost).toBeCloseTo(250, 6);
    expect(r.levers.downgrade).toBeCloseTo(2250, 6);
  });

  it("never downgrades when the requirement is 'must stay frontier'", () => {
    const r = calculateLine(line({ taskType: "classification", quality: "frontier" }), CAT);
    expect(r.strategy).toBe("stay");
  });

  it("prices prompt caching using read, write and hit-rate", () => {
    const r = calculateLine(line({ inputTokens: 2000, prefixPct: 80 }), CAT);
    // per request: 400*10 + 1600*(0.9*1 + 0.1*12.5) + 500*30 = 22,440 -> *1e5/1e6 = 2,244
    expect(r.optimizedCost).toBeCloseTo(2244, 6);
    expect(r.levers.caching).toBeCloseTo(3500 - 2244, 6);
  });

  it("skips caching when the prefix is below the minimum token threshold", () => {
    const r = calculateLine(line({ inputTokens: 1000, prefixPct: 50 }), CAT); // 500 < 1024
    expect(r.levers.caching).toBe(0);
  });

  it("applies batch pricing only to the batch-eligible share", () => {
    const r = calculateLine(line({ batchPct: 50 }), CAT);
    // 5e4 batch reqs * 12,500/1e6 = 625 ; 5e4 realtime * 25,000/1e6 = 1,250
    expect(r.optimizedCost).toBeCloseTo(1875, 6);
    expect(r.levers.batch).toBeCloseTo(625, 6);
  });

  it("routes a share of easy requests to the small model and keeps the rest", () => {
    const r = calculateLine(line({ modelId: "mid", taskType: "code", quality: "good_enough" }), CAT);
    // code split 25%: 0.25*250 + 0.75*500 = 437.5
    expect(r.strategy).toBe("routing");
    expect(r.optimizedCost).toBeCloseTo(437.5, 6);
    expect(r.levers.routing).toBeCloseTo(62.5, 6);
  });

  it("does not double-count levers: no caching/batch savings on a replaced model", () => {
    const r = calculateLine(
      line({ inputTokens: 2000, prefixPct: 80, batchPct: 50, taskType: "classification", quality: "good_enough" }), CAT);
    expect(r.strategy).toBe("downgrade");
    // The recommended model has no cache or batch pricing, so those levers must be zero.
    expect(r.levers.caching).toBe(0);
    expect(r.levers.batch).toBe(0);
    const leverSum = r.levers.downgrade + r.levers.routing + r.levers.batch + r.levers.caching;
    expect(leverSum).toBeCloseTo(r.monthlySavings, 6);
    // Committed capacity is extra, applied once to what remains, and not folded into headline savings.
    expect(r.committedExtraSavings).toBeCloseTo(r.optimizedCost * ASSUMPTIONS.COMMITTED_DISCOUNT, 6);
  });

  it("report totals equal the sum of lever contributions", () => {
    const { totals } = calculateReport(
      [line({ taskType: "classification", quality: "good_enough" }), line({ id: "l2", inputTokens: 2000, prefixPct: 80, batchPct: 30 })], CAT);
    const sum = totals.levers.downgrade + totals.levers.routing + totals.levers.batch + totals.levers.caching;
    expect(sum).toBeCloseTo(totals.monthlySavings, 6);
    expect(totals.annualSavings).toBeCloseTo(totals.monthlySavings * 12, 6);
  });
});
