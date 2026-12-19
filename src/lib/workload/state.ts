import { CATALOGUE } from "@/lib/pricing/catalogue";
import type { ModelPricing, Provider, QualityRequirement, TaskType, WorkloadLine } from "@/lib/pricing/types";

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI", anthropic: "Anthropic", google: "Google Gemini",
  mistral: "Mistral", deepseek: "DeepSeek", groq: "Groq (open-weight)",
};
export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat", classification: "Classification / extraction", summarization: "Summarization",
  code: "Code generation", rag: "RAG / Q&A", agentic: "Agentic / multi-step",
};
export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier", good_enough: "Good enough is fine", cheapest: "Cheapest that works",
};

/** Form values are strings so users can type freely; they are parsed and validated on submit. */
export interface LineDraft {
  id: string; provider: Provider; modelId: string;
  requests: string; inputTokens: string; outputTokens: string;
  taskType: TaskType; quality: QualityRequirement; prefixPct: string; batchPct: string;
}
export type DraftErrors = Partial<Record<keyof LineDraft, string>>;

export const STORAGE_KEY = "tokentrim:v1:lines";

export function modelsFor(provider: Provider, catalogue: ModelPricing[] = CATALOGUE): ModelPricing[] {
  return catalogue.filter((m) => m.provider === provider);
}

export function newDraft(id: string, provider: Provider = "openai"): LineDraft {
  const first = modelsFor(provider)[0];
  return { id, provider, modelId: first?.id ?? "", requests: "", inputTokens: "", outputTokens: "",
    taskType: "chat", quality: "good_enough", prefixPct: "0", batchPct: "0" };
}

export const EXAMPLE_DRAFTS: LineDraft[] = [
  { id: "ex1", provider: "openai", modelId: "openai/gpt-6.3-astra", requests: "40000", inputTokens: "3000",
    outputTokens: "400", taskType: "chat", quality: "good_enough", prefixPct: "60", batchPct: "0" },
  { id: "ex2", provider: "openai", modelId: "openai/gpt-6.3-astra", requests: "6000000", inputTokens: "800",
    outputTokens: "40", taskType: "classification", quality: "cheapest", prefixPct: "40", batchPct: "100" },
];

function num(s: string): number {
  return s.trim() === "" ? NaN : Number(s);
}

export function parseDraft(d: LineDraft, catalogue: ModelPricing[] = CATALOGUE):
  { ok: true; line: WorkloadLine } | { ok: false; errors: DraftErrors } {
  const errors: DraftErrors = {};
  const requests = num(d.requests), input = num(d.inputTokens), output = num(d.outputTokens);
  const prefix = num(d.prefixPct), batch = num(d.batchPct);

  if (!catalogue.some((m) => m.id === d.modelId && m.provider === d.provider)) errors.modelId = "Choose a model from the list.";
  if (!Number.isInteger(requests) || requests < 1 || requests > 10_000_000_000) errors.requests = "Enter a whole number from 1 to 10,000,000,000.";
  if (!Number.isInteger(input) || input < 1 || input > 2_000_000) errors.inputTokens = "Enter a whole number from 1 to 2,000,000.";
  if (!Number.isInteger(output) || output < 0 || output > 500_000) errors.outputTokens = "Enter a whole number from 0 to 500,000.";
  if (!Number.isFinite(prefix) || prefix < 0 || prefix > 100) errors.prefixPct = "Enter a percentage from 0 to 100.";
  if (!Number.isFinite(batch) || batch < 0 || batch > 100) errors.batchPct = "Enter a percentage from 0 to 100.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, line: { id: d.id, modelId: d.modelId, requestsPerMonth: requests, inputTokens: input,
    outputTokens: output, taskType: d.taskType, quality: d.quality, prefixPct: prefix, batchPct: batch } };
}

export function loadDrafts(): LineDraft[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || data.length === 0 || data.length > 20) return null;
    const ok = data.every((x) => x && typeof x === "object" && typeof (x as LineDraft).id === "string"
      && typeof (x as LineDraft).modelId === "string" && typeof (x as LineDraft).requests === "string");
    return ok ? (data as LineDraft[]) : null;
  } catch {
    return null; // storage blocked or corrupt: start fresh
  }
}

export function saveDrafts(drafts: LineDraft[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    /* storage full or blocked: the form still works, it just won't persist */
  }
}
