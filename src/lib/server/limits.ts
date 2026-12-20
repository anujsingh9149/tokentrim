import "server-only";
import { supabaseAdmin } from "./db";
import { clientIp, hashIp } from "./runtime";

/** Returns true if the request is allowed. Throws if the limiter itself fails, so callers fail closed. */
export async function buildIntakeDepsLimiter(req: Request, scope: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${scope}:${hashIp(clientIp(req))}`;
  const { data, error } = await supabaseAdmin().rpc("check_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
  if (error) throw error;
  return data === true;
}
