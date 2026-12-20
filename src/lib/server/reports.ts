import "server-only";
import type { WorkloadLine } from "@/lib/pricing/types";
import { buildPublicReport, type PublicLine, type PublicReport } from "@/lib/report/public";
import { newReportId } from "@/lib/report/id";
import type { ReportTotals } from "@/lib/engine/engine";
import { supabaseAdmin } from "./db";

/** Recomputes on the server, then stores. Returns the new public id. Throws on database failure. */
export async function createReport(lines: WorkloadLine[]): Promise<string> {
  const db = supabaseAdmin();
  const id = newReportId();
  const report = buildPublicReport(id, lines);
  const { error } = await db.from("reports").insert({ id, totals: report.totals, pricing_checked_on: report.pricingCheckedOn });
  if (error) throw error;
  const rows = report.lines.map((l, i) => ({ report_id: id, position: i, input: lines[i], result: l }));
  const { error: wErr } = await db.from("workloads").insert(rows);
  if (wErr) {
    await db.from("reports").delete().eq("id", id); // do not leave a half-saved report behind
    throw wErr;
  }
  return id;
}

/** Reads ONLY public columns from reports and workloads. The leads table is never touched here. */
export async function getPublicReport(id: string): Promise<PublicReport | null> {
  if (!/^[A-Za-z0-9_-]{10,32}$/.test(id)) return null;
  try {
    const db = supabaseAdmin();
    const { data: r, error } = await db.from("reports").select("id, totals, pricing_checked_on").eq("id", id).maybeSingle();
    if (error || !r) return null;
    const { data: w, error: wErr } = await db.from("workloads").select("position, result").eq("report_id", id).order("position");
    if (wErr || !w) return null;
    return { id: r.id as string, totals: r.totals as ReportTotals, pricingCheckedOn: r.pricing_checked_on as string, lines: w.map((x) => x.result as PublicLine) };
  } catch {
    return null; // database down: the page shows a friendly "not available" instead of crashing
  }
}

export async function insertLead(lead: { email: string; company?: string; role?: string; spendBand?: string; kind: string; reportId?: string }) {
  const { error } = await supabaseAdmin().from("leads").insert({
    email: lead.email, company: lead.company ?? null, role: lead.role ?? null,
    spend_band: lead.spendBand ?? null, kind: lead.kind, report_id: lead.reportId ?? null,
  });
  if (error) throw error;
}
