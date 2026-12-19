import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { MAX_OUTPUT_TOKENS } from "@/lib/ai/prompt";
import { DAILY_CAP_USD, LlmHttpError, type IntakeDeps } from "./intake";

export const INTAKE_MODEL = process.env.INTAKE_MODEL ?? "gpt-6-luna";

function supabase() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured");
  return createClient(url, key, { auth: { persistSession: false } });
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.IP_HASH_SALT ?? "dev-salt"}:${ip}`).digest("hex").slice(0, 32);
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export function buildIntakeDeps(req: Request): IntakeDeps {
  const apiKey = process.env.OPENAI_API_KEY;
  return {
    ipKey: hashIp(clientIp(req)),
    catalogueModelId: `openai/${INTAKE_MODEL}`,
    llmConfigured: Boolean(apiKey && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    async rateLimit(key, limit, windowSeconds) {
      const { data, error } = await supabase().rpc("check_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
      if (error) throw error;
      return data === true;
    },
    async reserveBudget(usd) {
      const cap = Math.min(Number(process.env.LLM_DAILY_CAP_USD ?? DAILY_CAP_USD), DAILY_CAP_USD); // env can only lower the cap
      const { data, error } = await supabase().rpc("reserve_llm_budget", { p_cost: usd, p_cap: cap });
      if (error) throw error;
      return data === true;
    },
    async adjustBudget(delta) {
      const { error } = await supabase().rpc("adjust_llm_budget", { p_delta: delta });
      if (error) throw error;
    },
    async callLlm(system, user, signal) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST", signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: INTAKE_MODEL,
          messages: [{ role: "system", content: system }, { role: "user", content: user }],
          response_format: { type: "json_object" },
          max_completion_tokens: MAX_OUTPUT_TOKENS,
        }),
      });
      if (!res.ok) throw new LlmHttpError(res.status);
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
      return {
        content: json.choices?.[0]?.message?.content ?? "",
        promptTokens: json.usage?.prompt_tokens ?? 0,
        completionTokens: json.usage?.completion_tokens ?? MAX_OUTPUT_TOKENS,
      };
    },
  };
}
