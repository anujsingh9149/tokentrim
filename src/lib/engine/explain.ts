import type { ModelPricing, QualityTier } from "@/lib/pricing/types";
import type { LineResult } from "./engine";

export const TIER_LABEL: Record<QualityTier, string> = { 1: "Frontier", 2: "Strong", 3: "Light" };

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** One deterministic sentence explaining the recommendation. No AI involved. */
export function explainLine(r: LineResult): string {
  const extras: string[] = [];
  if (r.levers.batch > 0.005) extras.push("batch pricing on the requests that can wait");
  if (r.levers.caching > 0.005) extras.push("prompt caching on the repeated prefix");
  const tail = extras.length ? ` Plus ${extras.join(" and ")}.` : "";

  if (r.strategy === "downgrade") {
    return `Move from ${r.currentModel.name} to ${r.segments[0].model.name}: it meets your quality requirement for this task and cuts this line by ${pct(r.monthlySavings, r.currentCost)}%.${tail}`;
  }
  if (r.strategy === "routing") {
    const easy = r.segments.find((s) => s.model.id !== r.currentModel.id)!;
    return `Keep ${r.currentModel.name} for the harder ${Math.round((1 - easy.share) * 100)}% of requests and route the easy ${Math.round(easy.share * 100)}% to ${easy.model.name}.${tail}`;
  }
  if (r.monthlySavings > 0.005) return `No cheaper model meets your quality requirement, so you stay on ${r.currentModel.name}.${tail}`;
  return `${r.currentModel.name} is already the cheapest eligible option, and no batch or caching lever applies, so we found no savings.`;
}

export function describeOption(model: ModelPricing, current: ModelPricing, cost: number, currentCost: number) {
  const advantages: string[] = [];
  const tradeoffs: string[] = [];
  if (model.id === current.id) tradeoffs.push("This is your current model.");
  if (currentCost > 0 && cost < currentCost * 0.999) advantages.push(`${pct(currentCost - cost, currentCost)}% cheaper than your current setup`);
  if (model.cacheReadPerM !== null) advantages.push(`Cached input at $${model.cacheReadPerM}/M tokens`);
  if (model.batchInputPerM !== null) advantages.push("Batch pricing available");
  if (model.qualityTier > current.qualityTier) tradeoffs.push(`Lighter quality tier (${TIER_LABEL[model.qualityTier]} vs ${TIER_LABEL[current.qualityTier]}) - test on your own data`);
  if (model.cacheReadPerM === null) tradeoffs.push("No verified caching price");
  if (model.batchInputPerM === null) tradeoffs.push("No verified batch price");
  return { advantages, tradeoffs };
}
