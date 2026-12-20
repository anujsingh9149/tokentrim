import { leadSchema } from "@/lib/report/schema";
import { dbConfigured } from "@/lib/server/db";
import { sendReportEmail } from "@/lib/server/email";
import { buildIntakeDepsLimiter } from "@/lib/server/limits";
import { getPublicReport, insertLead } from "@/lib/server/reports";

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: "Please enter a valid email address." }, 400);
  const lead = parsed.data;
  if (lead.website) return json({ ok: true, emailSent: false }, 200); // honeypot filled: pretend success, store nothing
  if (!dbConfigured()) return json({ ok: false, message: "Saving is not available right now. Please try again later." }, 503);
  try {
    if (!(await buildIntakeDepsLimiter(request, "lead", 5, 3600))) return json({ ok: false, message: "Too many sign-ups from your network. Please try again later." }, 429);
    await insertLead(lead);
  } catch {
    return json({ ok: false, message: "We could not save that. Please try again in a moment." }, 500);
  }
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const report = lead.reportId ? await getPublicReport(lead.reportId) : null;
  const emailSent = await sendReportEmail(lead.email, report ? `${base}/report/${report.id}` : null, report ? report.totals.monthlySavings : null);
  return json({ ok: true, emailSent }, 200);
}
