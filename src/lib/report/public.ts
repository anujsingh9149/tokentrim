import { CATALOGUE } from "@/lib/pricing/catalogue";
import type { WorkloadLine } from "@/lib/pricing/types";
import { calculateReport, type ReportTotals } from "@/lib/engine/engine";
import { TIER_LABEL, explainLine } from "@/lib/engine/explain";

/** Everything here is safe to show on a public page. It deliberately has no email, company or lead fields. */
export interface PublicLine {
  position: number;
  provider: string; modelName: string;
  taskType: string; quality: string;
  requestsPerMonth: number; inputTokens: number; outputTokens: number; prefixPct: number; batchPct: number;
  currentCost: number; optimizedCost: number; monthlySavings: number; committedExtraSavings: number;
  strategy: "stay" | "downgrade" | "routing";
  recommended: string;
  levers: { downgrade: number; routing: number; batch: number; caching: number };
  reason: string;
  topOptions: { name: string; provider: string; tier: string; monthlyCost: number }[];
}
export interface PublicReport { id: string; totals: ReportTotals; lines: PublicLine[]; pricingCheckedOn: string }

export function buildPublicReport(id: string, lines: WorkloadLine[]): PublicReport {
  const { results, totals } = calculateReport(lines);
  const used = new Set<string>();
  const publicLines = results.map((r, i): PublicLine => {
    const line = lines[i];
    used.add(r.currentModel.id);
    r.segments.forEach((s) => used.add(s.model.id));
    r.topOptions.forEach((o) => used.add(o.model.id));
    return {
      position: i, provider: r.currentModel.provider, modelName: r.currentModel.name,
      taskType: line.taskType, quality: line.quality,
      requestsPerMonth: line.requestsPerMonth, inputTokens: line.inputTokens, outputTokens: line.outputTokens,
      prefixPct: line.prefixPct, batchPct: line.batchPct,
      currentCost: r.currentCost, optimizedCost: r.optimizedCost, monthlySavings: r.monthlySavings,
      committedExtraSavings: r.committedExtraSavings, strategy: r.strategy,
      recommended: r.strategy === "stay" ? r.currentModel.name : r.segments.map((s) => s.model.name).join(" + "),
      levers: r.levers, reason: explainLine(r),
      topOptions: r.topOptions.map((o) => ({ name: o.model.name, provider: o.model.provider, tier: TIER_LABEL[o.model.qualityTier], monthlyCost: o.monthlyCost })),
    };
  });
  // Report the OLDEST price check among the models used, so the date is never flattering.
  const checked = CATALOGUE.filter((m) => used.has(m.id)).map((m) => m.verifiedOn).sort()[0] ?? "unknown";
  return { id, totals, lines: publicLines, pricingCheckedOn: checked };
}
