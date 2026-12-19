import type { ModelPricing } from "./types";

const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const MISTRAL_URL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_URL = "https://console.groq.com/docs/models";
const GEMINI_URL = "https://ai.google.dev/gemini-api/docs/pricing";

/**
 * Do NOT add a price here unless it is copied from the official page (see PRICING_SOURCES.md).
 * qualityTier values are PROVISIONAL (derived from provider's own category) until MODEL_TIERS.md is written.
 */
export const CATALOGUE: ModelPricing[] = [
  // ---- OpenAI (page copy retrieved 2026-12-16; Standard tier, short context) ----
  { id: "openai/gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", category: "flagship", qualityTier: 1,
    inputPerM: 8, outputPerM: 40, cacheWritePerM: 10, cacheReadPerM: 0.4, cacheMinTokens: null,
    batchInputPerM: 4, batchOutputPerM: 20, sourceUrl: OPENAI_URL, verifiedOn: "2026-12-16",
    notes: "Cache write = 30-minute write price. Long-context (>272K) rates differ." },
  { id: "openai/gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", category: "mid", qualityTier: 2,
    inputPerM: 2, outputPerM: 10, cacheWritePerM: 2.5, cacheReadPerM: 0.1, cacheMinTokens: null,
    batchInputPerM: 1, batchOutputPerM: 5, sourceUrl: OPENAI_URL, verifiedOn: "2026-12-16" },
  { id: "openai/gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", category: "mid", qualityTier: 2,
    inputPerM: 1, outputPerM: 5, cacheWritePerM: 1.25, cacheReadPerM: 0.05, cacheMinTokens: null,
    batchInputPerM: 0.5, batchOutputPerM: 2.5, sourceUrl: OPENAI_URL, verifiedOn: "2026-12-16" },
  { id: "openai/gpt-6-luna", provider: "openai", name: "GPT-6 Luna", category: "small", qualityTier: 3,
    inputPerM: 0.1, outputPerM: 0.5, cacheWritePerM: 0.125, cacheReadPerM: 0.01, cacheMinTokens: null,
    batchInputPerM: 0.05, batchOutputPerM: 0.25, sourceUrl: OPENAI_URL, verifiedOn: "2026-12-16" },

  // ---- Anthropic (official pricing page, fetched 2026-12-17; 5-minute cache writes) ----
  { id: "anthropic/fable-5.2", provider: "anthropic", name: "Claude Fable 5.2", category: "flagship", qualityTier: 1,
    inputPerM: 8, outputPerM: 40, cacheWritePerM: 10, cacheReadPerM: 0.2, cacheMinTokens: null,
    batchInputPerM: 4, batchOutputPerM: 20, sourceUrl: ANTHROPIC_URL, verifiedOn: "2026-12-17" },
  { id: "anthropic/opus-5.5", provider: "anthropic", name: "Claude Opus 5.5", category: "flagship", qualityTier: 1,
    inputPerM: 4, outputPerM: 20, cacheWritePerM: 5, cacheReadPerM: 0.2, cacheMinTokens: null,
    batchInputPerM: 2, batchOutputPerM: 10, sourceUrl: ANTHROPIC_URL, verifiedOn: "2026-12-17" },
  { id: "anthropic/sonnet-5.5", provider: "anthropic", name: "Claude Sonnet 5.5", category: "mid", qualityTier: 2,
    inputPerM: 2, outputPerM: 10, cacheWritePerM: 2.5, cacheReadPerM: 0.1, cacheMinTokens: null,
    batchInputPerM: 1, batchOutputPerM: 5, sourceUrl: ANTHROPIC_URL, verifiedOn: "2026-12-17" },
  { id: "anthropic/haiku-5.5", provider: "anthropic", name: "Claude Haiku 5.5", category: "small", qualityTier: 3,
    inputPerM: 0.1, outputPerM: 0.5, cacheWritePerM: 0.125, cacheReadPerM: 0.01, cacheMinTokens: null,
    batchInputPerM: 0.05, batchOutputPerM: 0.25, sourceUrl: ANTHROPIC_URL, verifiedOn: "2026-12-17",
    notes: "Prompts over 100K tokens are priced higher ($0.50/$2.50); the engine uses the <=100K price." },

  // ---- Google Gemini (official page blocks bots; values from official ai.google.dev / blog.google snippets) ----
  { id: "google/gemini-4-argon", provider: "google", name: "Gemini 4 Argon", category: "flagship", qualityTier: 1,
    inputPerM: 4, outputPerM: 20, cacheWritePerM: null, cacheReadPerM: 0.2, cacheMinTokens: null,
    batchInputPerM: 2, batchOutputPerM: 10, sourceUrl: GEMINI_URL, verifiedOn: "2026-12-17",
    notes: "Price effective from 2026-12-01 (was $2/$10 before). Implicit caching only. Batch = 50% per Google's paid-tier description." },
  { id: "google/gemini-3.8-flash", provider: "google", name: "Gemini 3.8 Flash", category: "mid", qualityTier: 2,
    inputPerM: 0.75, outputPerM: 3.75, cacheWritePerM: null, cacheReadPerM: 0.075, cacheMinTokens: null,
    batchInputPerM: 0.375, batchOutputPerM: 1.875, sourceUrl: GEMINI_URL, verifiedOn: "2026-12-17",
    notes: "Promotional price through 2026-12-31; doubles on 2027-01-01. Explicit cache storage fee not modelled." },
  { id: "google/gemini-3.1-flash-lite", provider: "google", name: "Gemini 3.1 Flash-Lite", category: "small", qualityTier: 3,
    inputPerM: 0.25, outputPerM: 1.5, cacheWritePerM: null, cacheReadPerM: 0.025, cacheMinTokens: null,
    batchInputPerM: 0.125, batchOutputPerM: 0.75, sourceUrl: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-flash-lite",
    verifiedOn: "2026-12-17", notes: "Newer Flash-Lite 3.5 exists; its price was only seen on a third-party site, so it is excluded." },
  // ---- Mistral (official docs, USD, Standard; page copy retrieved 2026-12-17) ----
  // Batch prices not shown in the fetched view -> null (not guessed). Cached input has no separate write fee listed.
  { id: "mistral/large-4", provider: "mistral", name: "Mistral Large 4", category: "flagship", qualityTier: 2,
    inputPerM: 0.7, outputPerM: 2.1, cacheWritePerM: null, cacheReadPerM: 0.07, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: MISTRAL_URL, verifiedOn: "2026-12-17",
    notes: "Tier 2 (not 1) until MODEL_TIERS.md has benchmark evidence for frontier placement." },
  { id: "mistral/small-4", provider: "mistral", name: "Mistral Small 4", category: "mid", qualityTier: 3,
    inputPerM: 0.15, outputPerM: 0.6, cacheWritePerM: null, cacheReadPerM: null, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: MISTRAL_URL, verifiedOn: "2026-12-17" },
  { id: "mistral/ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", category: "small", qualityTier: 3,
    inputPerM: 0.1, outputPerM: 0.1, cacheWritePerM: null, cacheReadPerM: null, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: MISTRAL_URL, verifiedOn: "2026-12-17" },

  // ---- DeepSeek (official docs). PEAK-hour rates used (conservative); off-peak is 50% lower. ----
  // DeepSeek currently lists only two API models, so there is no separate "mid" model.
  { id: "deepseek/v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", category: "flagship", qualityTier: 2,
    inputPerM: 1.32, outputPerM: 3.96, cacheWritePerM: null, cacheReadPerM: 0.044, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: DEEPSEEK_URL, verifiedOn: "2026-12-17",
    notes: "Peak rate. Off-peak: $0.66 in / $1.98 out / $0.022 cache hit. Tier 2 pending benchmark evidence." },
  { id: "deepseek/flash", provider: "deepseek", name: "DeepSeek Flash (V4.1)", category: "small", qualityTier: 3,
    inputPerM: 0.3, outputPerM: 1.2, cacheWritePerM: null, cacheReadPerM: 0.006, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: DEEPSEEK_URL, verifiedOn: "2026-12-17",
    notes: "Peak rate. Off-peak: $0.15 in / $0.60 out / $0.003 cache hit." },

  // ---- Groq (hosted open-weight: OpenAI gpt-oss). Llama models on Groq list "Contact Sales" => no public price, excluded. ----
  { id: "groq/gpt-oss-120b", provider: "groq", name: "gpt-oss-120B (Groq)", category: "flagship", qualityTier: 2,
    inputPerM: 0.15, outputPerM: 0.6, cacheWritePerM: null, cacheReadPerM: null, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: GROQ_URL, verifiedOn: "2026-12-17",
    notes: "Groq prompt-caching and Batch API discounts exist but their exact rates were not verified on the official docs, so they are not modelled." },
  { id: "groq/gpt-oss-20b", provider: "groq", name: "gpt-oss-20B (Groq)", category: "small", qualityTier: 3,
    inputPerM: 0.075, outputPerM: 0.3, cacheWritePerM: null, cacheReadPerM: null, cacheMinTokens: null,
    batchInputPerM: null, batchOutputPerM: null, sourceUrl: GROQ_URL, verifiedOn: "2026-12-17" },
];

export function getModel(id: string, catalogue: ModelPricing[] = CATALOGUE): ModelPricing {
  const m = catalogue.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown model id: ${id}`);
  return m;
}
