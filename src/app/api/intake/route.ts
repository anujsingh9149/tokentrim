import { runIntake } from "@/lib/server/intake";
import { buildIntakeDeps } from "@/lib/server/runtime";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { body = null; }
  const outcome = await runIntake(body, buildIntakeDeps(request));
  return Response.json(outcome.body, { status: outcome.status, headers: { "Cache-Control": "no-store" } });
}
