import { z } from "zod";
import { CATALOGUE } from "@/lib/pricing/catalogue";

const modelIds = new Set(CATALOGUE.map((m) => m.id));

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  modelId: z.string().refine((v) => modelIds.has(v), "Unknown model"),
  requestsPerMonth: z.number().int().min(1).max(10_000_000_000),
  inputTokens: z.number().int().min(1).max(2_000_000),
  outputTokens: z.number().int().min(0).max(500_000),
  taskType: z.enum(["chat", "classification", "summarization", "code", "rag", "agentic"]),
  quality: z.enum(["frontier", "good_enough", "cheapest"]),
  prefixPct: z.number().min(0).max(100),
  batchPct: z.number().min(0).max(100),
});

/** The client sends only the inputs. The server recomputes every number, so nobody can publish fake savings. */
export const createReportSchema = z.object({ lines: z.array(workloadLineSchema).min(1).max(20) });

export const SPEND_BANDS = ["<1k", "1k-5k", "5k-20k", "20k-100k", "100k+"] as const;

const optionalText = z.string().trim().max(120).optional().transform((v) => (v ? v : undefined));

export const leadSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  company: optionalText,
  role: optionalText,
  spendBand: z.enum(SPEND_BANDS).optional(),
  kind: z.enum(["report", "price_alert"]).default("report"),
  reportId: z.string().regex(/^[A-Za-z0-9_-]{10,32}$/).optional(),
  website: z.string().max(500).optional(), // honeypot: real people leave it empty; the route checks it
});
export type LeadInput = z.infer<typeof leadSchema>;
