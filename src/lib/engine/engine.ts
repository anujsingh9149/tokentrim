import { CATALOGUE, getModel } from "@/lib/pricing/catalogue";
import type { ModelPricing, QualityRequirement, QualityTier, TaskType, WorkloadLine } from "@/lib/pricing/types";

/** Every assumption lives here so it can be shown to users and documented. */
export const ASSUMPTIONS = {
  /** Assignment assumption - NOT a verified real-world commercial offer. */
  COMMITTED_DISCOUNT: 0.2,
  /** Share of cacheable requests that hit the cache (the rest pay the cache-write price). */
  CACHE_HIT_RATE: 0.9,
  /** Used when a provider's minimum cacheable prefix has not been verified. */
  DEFAULT_CACHE_MIN_TOKENS: 1024,
} as const;

/** Share of requests assumed "easy" enough for the small model. PROVISIONAL judgement, documented in MODEL_TIERS.md. */
export const ROUTING_SPLIT: Record<TaskType, number> = {
  classification: 0.7, summarization: 0.5, chat: 0.5, rag: 0.4, code: 0.25, agentic: 0.15,
};

/** Highest (i.e. lightest) quality tier number acceptable for each task + requirement. PROVISIONAL. */
export const MAX_TIER: Record<TaskType, Record<QualityRequirement, QualityTier>> = {
  chat: { frontier: 1, good_enough: 2, cheapest: 3 },
  classification: { frontier: 1, good_enough: 3, cheapest: 3 },
  summarization: { frontier: 1, good_enough: 2, cheapest: 3 },
  code: { frontier: 1, good_enough: 2, cheapest: 2 },
  rag: { frontier: 1, good_enough: 2, cheapest: 3 },
  agentic: { frontier: 1, good_enough: 2, cheapest: 2 },
};

export interface Segment { model: ModelPricing; share: number }
export interface CostStages { standard: number; afterBatch: number; final: number }

export interface LineResult {
  lineId: string;
  currentModel: ModelPricing;
  currentCost: number;
  strategy: "stay" | "downgrade" | "routing";
  segments: Segment[];
  /** Cost after downgrade/routing + batch + caching, BEFORE Meterline committed capacity. */
  optimizedCost: number;
  levers: { downgrade: number; routing: number; batch: number; caching: number };
  monthlySavings: number;
  committedExtraSavings: number;
  topOptions: { model: ModelPricing; monthlyCost: number }[];
  steps: string[];
  assumptions: string[];
}

const M = 1_000_000;

/** A. Current cost at standard prices. */
export function standardCost(model: ModelPricing, requests: number, inTok: number, outTok: number): number {
  return (requests * (inTok * model.inputPerM + outTok * model.outputPerM)) / M;
}

/** Cost of `requests` on ONE model with batch then caching applied to disjoint spend. */
export function stagedCost(model: ModelPricing, requests: number, line: WorkloadLine): CostStages {
  const standard = standardCost(model, requests, line.inputTokens, line.outputTokens);
  const canBatch = model.batchInputPerM !== null && model.batchOutputPerM !== null;
  const batchReqs = canBatch ? requests * (line.batchPct / 100) : 0;
  const rtReqs = requests - batchReqs;
  const batchCost = canBatch
    ? (batchReqs * (line.inputTokens * model.batchInputPerM! + line.outputTokens * model.batchOutputPerM!)) / M
    : 0;
  const rtPlain = standardCost(model, rtReqs, line.inputTokens, line.outputTokens);
  const afterBatch = batchCost + rtPlain;

  // Caching only on the real-time share of the model that is actually used.
  const prefix = line.inputTokens * (line.prefixPct / 100);
  const minTokens = model.cacheMinTokens ?? ASSUMPTIONS.DEFAULT_CACHE_MIN_TOKENS;
  const cacheable = model.cacheReadPerM !== null && prefix > 0 && prefix >= minTokens;
  let rtFinal = rtPlain;
  if (cacheable) {
    const write = model.cacheWritePerM ?? model.inputPerM;
    const hit = ASSUMPTIONS.CACHE_HIT_RATE;
    const prefixCost = prefix * (hit * model.cacheReadPerM! + (1 - hit) * write);
    const perReq = ((line.inputTokens - prefix) * model.inputPerM + prefixCost + line.outputTokens * model.outputPerM) / M;
    rtFinal = Math.min(rtPlain, rtReqs * perReq);
  }
  return { standard, afterBatch, final: batchCost + rtFinal };
}

function mixCost(segments: Segment[], line: WorkloadLine): CostStages {
  return segments.reduce<CostStages>(
    (acc, s) => {
      const c = stagedCost(s.model, line.requestsPerMonth * s.share, line);
      return { standard: acc.standard + c.standard, afterBatch: acc.afterBatch + c.afterBatch, final: acc.final + c.final };
    },
    { standard: 0, afterBatch: 0, final: 0 },
  );
}

export function eligibleModels(line: WorkloadLine, catalogue: ModelPricing[]): ModelPricing[] {
  const maxTier = MAX_TIER[line.taskType][line.quality];
  return catalogue.filter((m) => m.qualityTier <= maxTier);
}

/**
 * Lever order (documented in ARCHITECTURE.md):
 *  1. Model change: downgrade OR routing (mutually exclusive, cheapest wins) - chooses the model(s) actually used.
 *  2. Batch on the batch-eligible share of those models.
 *  3. Caching on the remaining real-time share of those models (never on a replaced model).
 *  4. Meterline committed capacity: flat discount on what remains, reported separately.
 */
export function calculateLine(line: WorkloadLine, catalogue: ModelPricing[] = CATALOGUE): LineResult {
  const current = getModel(line.modelId, catalogue);
  const currentCost = standardCost(current, line.requestsPerMonth, line.inputTokens, line.outputTokens);
  const stay: Segment[] = [{ model: current, share: 1 }];
  const stayStages = mixCost(stay, line);

  let best = { strategy: "stay" as LineResult["strategy"], segments: stay, stages: stayStages };

  const eligible = eligibleModels(line, catalogue);
  for (const m of eligible) {
    if (m.id === current.id) continue;
    const seg: Segment[] = [{ model: m, share: 1 }];
    const st = mixCost(seg, line);
    if (st.final < best.stages.final) best = { strategy: "downgrade", segments: seg, stages: st };
  }

  if (line.quality !== "frontier") {
    const smalls = catalogue.filter((m) => m.provider === current.provider && m.category === "small" && m.id !== current.id);
    const split = ROUTING_SPLIT[line.taskType];
    for (const small of smalls) {
      const seg: Segment[] = [{ model: small, share: split }, { model: current, share: 1 - split }];
      const st = mixCost(seg, line);
      if (st.final < best.stages.final) best = { strategy: "routing", segments: seg, stages: st };
    }
  }

  const modelLever = currentCost - best.stages.standard;
  const levers = {
    downgrade: best.strategy === "downgrade" ? modelLever : 0,
    routing: best.strategy === "routing" ? modelLever : 0,
    batch: best.stages.standard - best.stages.afterBatch,
    caching: best.stages.afterBatch - best.stages.final,
  };
  const optimizedCost = best.stages.final;

  const topOptions = eligible
    .map((model) => ({ model, monthlyCost: mixCost([{ model, share: 1 }], line).final }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  const steps = [
    `Current: ${current.name} at list price = $${currentCost.toFixed(2)}/month.`,
    best.strategy === "stay"
      ? "Step 1 (model): no eligible cheaper option for your quality requirement - staying on the current model."
      : `Step 1 (model): ${best.strategy} -> ${best.segments.map((s) => `${Math.round(s.share * 100)}% ${s.model.name}`).join(" + ")}; saves $${modelLever.toFixed(2)}.`,
    `Step 2 (batch): saves $${levers.batch.toFixed(2)} on ${line.batchPct}% of requests where the model has batch pricing.`,
    `Step 3 (caching): saves $${levers.caching.toFixed(2)} on the real-time share of the models actually used.`,
    `Step 4 (Meterline committed capacity, assumed ${ASSUMPTIONS.COMMITTED_DISCOUNT * 100}%): further $${(optimizedCost * ASSUMPTIONS.COMMITTED_DISCOUNT).toFixed(2)}/month - shown separately.`,
  ];
  const assumptions = [
    `Committed capacity: flat ${ASSUMPTIONS.COMMITTED_DISCOUNT * 100}% is an assignment assumption, not a verified commercial offer.`,
    `Cache hit rate assumed ${ASSUMPTIONS.CACHE_HIT_RATE * 100}%; unverified minimum cacheable prefix defaults to ${ASSUMPTIONS.DEFAULT_CACHE_MIN_TOKENS} tokens.`,
    ...(best.strategy === "routing" ? [`Routing assumes ${Math.round(ROUTING_SPLIT[line.taskType] * 100)}% of ${line.taskType} requests are easy enough for the small model (provisional judgement).`] : []),
  ];

  return {
    lineId: line.id, currentModel: current, currentCost, strategy: best.strategy, segments: best.segments,
    optimizedCost, levers, monthlySavings: currentCost - optimizedCost,
    committedExtraSavings: optimizedCost * ASSUMPTIONS.COMMITTED_DISCOUNT, topOptions, steps, assumptions,
  };
}

export interface ReportTotals {
  currentMonthly: number; optimizedMonthly: number; monthlySavings: number; annualSavings: number;
  savingsPct: number; committedExtraMonthly: number;
  levers: { downgrade: number; routing: number; batch: number; caching: number };
}

export function calculateReport(lines: WorkloadLine[], catalogue: ModelPricing[] = CATALOGUE) {
  const results = lines.map((l) => calculateLine(l, catalogue));
  const sum = (f: (r: LineResult) => number) => results.reduce((a, r) => a + f(r), 0);
  const currentMonthly = sum((r) => r.currentCost);
  const optimizedMonthly = sum((r) => r.optimizedCost);
  const monthlySavings = currentMonthly - optimizedMonthly;
  const totals: ReportTotals = {
    currentMonthly, optimizedMonthly, monthlySavings, annualSavings: monthlySavings * 12,
    savingsPct: currentMonthly > 0 ? (monthlySavings / currentMonthly) * 100 : 0,
    committedExtraMonthly: sum((r) => r.committedExtraSavings),
    levers: {
      downgrade: sum((r) => r.levers.downgrade), routing: sum((r) => r.levers.routing),
      batch: sum((r) => r.levers.batch), caching: sum((r) => r.levers.caching),
    },
  };
  return { results, totals };
}
