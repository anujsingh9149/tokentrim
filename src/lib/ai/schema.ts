import { z } from "zod";

const PROVIDERS = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
const TASKS = ["chat", "classification", "summarization", "code", "rag", "agentic"] as const;
const QUALITY = ["frontier", "good_enough", "cheapest"] as const;

/** Every extracted value says whether the user stated it or the model inferred it. `null` = not mentioned. */
const field = <T extends z.ZodTypeAny>(inner: T) =>
  z.object({ value: inner.nullable(), inferred: z.boolean() }).strict();

export const intakeWorkloadSchema = z
  .object({
    label: z.string().max(120),
    provider: field(z.enum(PROVIDERS)),
    modelHint: field(z.string().max(80)),
    requestsPerMonth: field(z.number().int().nonnegative().max(10_000_000_000)),
    inputTokens: field(z.number().int().positive().max(2_000_000)),
    outputTokens: field(z.number().int().nonnegative().max(500_000)),
    taskType: field(z.enum(TASKS)),
    quality: field(z.enum(QUALITY)),
    prefixPct: field(z.number().min(0).max(100)),
    batchPct: field(z.number().min(0).max(100)),
  })
  .strict();

export const intakeSchema = z
  .object({
    workloads: z.array(intakeWorkloadSchema).min(1).max(10),
    missingInfo: z.array(z.string().max(200)).max(20),
  })
  .strict();

export type IntakeResult = z.infer<typeof intakeSchema>;

export type ParseOutcome =
  | { ok: true; data: IntakeResult }
  | { ok: false; reason: "invalid_json" | "schema_validation"; message: string; fallback: "manual_form" };

/** Never throws. Any failure tells the UI to show the manual form. No costs are computed here. */
export function parseIntake(raw: string): ParseOutcome {
  let json: unknown;
  try {
    json = JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return { ok: false, reason: "invalid_json", fallback: "manual_form",
      message: "The AI returned something we could not read. Please fill in the form manually." };
  }
  const parsed = intakeSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, reason: "schema_validation", fallback: "manual_form",
      message: "The AI's answer did not match the expected format. Please fill in the form manually." };
  }
  return { ok: true, data: parsed.data };
}
