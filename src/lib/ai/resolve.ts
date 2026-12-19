import { CATALOGUE } from "@/lib/pricing/catalogue";
import type { ModelCategory, ModelPricing, Provider } from "@/lib/pricing/types";
import type { IntakeResult } from "./schema";

export interface Resolved { provider: Provider; modelId: string; inferred: boolean }

const PROVIDER_HINTS: [RegExp, Provider][] = [
  [/gpt|openai|chatgpt|o[134]\b/i, "openai"], [/claude|sonnet|opus|haiku|anthropic|fable/i, "anthropic"],
  [/gemini|google/i, "google"], [/mistral|ministral|magistral/i, "mistral"],
  [/deepseek/i, "deepseek"], [/llama|gpt-oss|groq|together|open-weight/i, "groq"],
];

function categoryFromHint(hint: string, provider: Provider): ModelCategory {
  const h = hint.toLowerCase();
  if (/mini|small|flash|lite|haiku|nano|luna|ministral|instant|8b|20b/.test(h)) return "small";
  if (/sonnet|medium|terra|sol|pro\b/.test(h)) return "mid";
  // Older "GPT-4 / 4o / 4.1-class" models were priced like today's mid-tier, not today's flagship.
  if (provider === "openai" && /gpt-?4/.test(h)) return "mid";
  return "flagship";
}

/** Deterministic mapping from a user's model wording to a catalogue model. Always flagged as editable. */
export function resolveModel(providerHint: Provider | null, modelHint: string | null, catalogue: ModelPricing[] = CATALOGUE): Resolved | null {
  const hint = (modelHint ?? "").trim();
  if (hint) {
    const exact = catalogue.find((m) => hint.toLowerCase().includes(m.name.toLowerCase()) || m.name.toLowerCase().includes(hint.toLowerCase()));
    if (exact && hint.length >= 4) return { provider: exact.provider, modelId: exact.id, inferred: false };
  }
  const provider = providerHint ?? PROVIDER_HINTS.find(([re]) => re.test(hint))?.[1] ?? null;
  if (!provider) return null;
  const category = hint ? categoryFromHint(hint, provider) : "flagship";
  const options = catalogue.filter((m) => m.provider === provider);
  const pick = options.find((m) => m.category === category) ?? options.find((m) => m.category === "flagship") ?? options[0];
  return pick ? { provider, modelId: pick.id, inferred: true } : null;
}

export type DraftField = "provider" | "modelId" | "requests" | "inputTokens" | "outputTokens" | "taskType" | "quality" | "prefixPct" | "batchPct";
export interface ExtractedDraft {
  draft: { provider: Provider; modelId: string; requests: string; inputTokens: string; outputTokens: string;
    taskType: string; quality: string; prefixPct: string; batchPct: string };
  inferred: Partial<Record<DraftField, boolean>>;
  missing: DraftField[];
  label: string;
}

/** Turns validated AI output into form values. Fields the AI could not determine stay empty and are flagged missing. */
export function intakeToDrafts(data: IntakeResult): ExtractedDraft[] {
  return data.workloads.map((w) => {
    const inferred: ExtractedDraft["inferred"] = {};
    const missing: DraftField[] = [];
    const resolved = resolveModel(w.provider.value, w.modelHint.value);
    const provider = resolved?.provider ?? "openai";
    const modelId = resolved?.modelId ?? CATALOGUE.find((m) => m.provider === provider)!.id;
    if (!resolved || resolved.inferred || !w.modelHint.value) { inferred.modelId = true; inferred.provider = true; }

    const take = (key: DraftField, f: { value: number | string | null; inferred: boolean }, fallback: string, markDefault = false) => {
      if (f.value === null) {
        if (markDefault) inferred[key] = true; else missing.push(key);
        return fallback;
      }
      if (f.inferred) inferred[key] = true;
      return String(f.value);
    };
    return {
      label: w.label,
      inferred, missing,
      draft: {
        provider, modelId,
        requests: take("requests", w.requestsPerMonth, ""),
        inputTokens: take("inputTokens", w.inputTokens, ""),
        outputTokens: take("outputTokens", w.outputTokens, ""),
        taskType: take("taskType", w.taskType, "chat", true),
        quality: take("quality", w.quality, "good_enough", true),
        prefixPct: take("prefixPct", w.prefixPct, "0", true),
        batchPct: take("batchPct", w.batchPct, "0", true),
      },
    };
  });
}
