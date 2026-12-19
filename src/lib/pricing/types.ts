export type Provider = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq";
export type ModelCategory = "flagship" | "mid" | "small";
export type TaskType = "chat" | "classification" | "summarization" | "code" | "rag" | "agentic";
export type QualityRequirement = "frontier" | "good_enough" | "cheapest";
/** 1 = frontier, 2 = strong, 3 = light. PROVISIONAL until MODEL_TIERS.md cites evidence per task. */
export type QualityTier = 1 | 2 | 3;

/** All prices are USD per 1M tokens. `null` means "not verified / not offered" - never a guess. */
export interface ModelPricing {
  id: string;
  provider: Provider;
  name: string;
  category: ModelCategory;
  qualityTier: QualityTier;
  inputPerM: number;
  outputPerM: number;
  cacheWritePerM: number | null; // null => writes billed at normal input price
  cacheReadPerM: number | null; // null => caching not available / not verified
  cacheMinTokens: number | null; // null => not verified (engine uses a documented default)
  batchInputPerM: number | null;
  batchOutputPerM: number | null;
  sourceUrl: string;
  verifiedOn: string; // YYYY-MM-DD
  notes?: string;
}

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0-100: share of input tokens that is a repeated prefix */
  prefixPct: number;
  /** 0-100: share of requests that can wait up to 24h */
  batchPct: number;
}
