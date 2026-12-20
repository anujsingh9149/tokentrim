import { createReportSchema } from "@/lib/report/schema";
import { dbConfigured } from "@/lib/server/db";
import { buildIntakeDepsLimiter } from "@/lib/server/limits";
import { createReport } from "@/lib/server/reports";

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: "Those workloads are not valid." }, 400);
  if (!dbConfigured()) return json({ ok: false, message: "Saving is not available right now. Your results above are still correct." }, 503);
  try {
    if (!(await buildIntakeDepsLimiter(request, "report", 10, 3600))) return json({ ok: false, message: "Too many reports from your network. Please try again later." }, 429);
    const id = await createReport(parsed.data.lines);
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
    return json({ ok: true, id, url: `${base}/report/${id}` }, 200);
  } catch {
    return json({ ok: false, message: "We could not save your report. Please try again in a moment." }, 500);
  }
}
