"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/pricing/types";

type Status = "idle" | "saving" | "saved" | "error";
const BANDS = ["<1k", "1k-5k", "5k-20k", "20k-100k", "100k+"];
const field = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-base";

export function SaveReport({ lines, lowSavings }: { lines: WorkloadLine[]; lowSavings: boolean }) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);

  async function ensureReport(): Promise<{ id: string; url: string }> {
    if (reportId && shareUrl) return { id: reportId, url: shareUrl };
    const res = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines }) });
    const json: { ok?: boolean; id?: string; url?: string; message?: string } = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok || !json.id || !json.url) throw new Error(json.message ?? "We could not save your report.");
    setReportId(json.id); setShareUrl(json.url);
    return { id: json.id, url: json.url };
  }

  async function createLink() {
    setStatus("saving"); setMessage("");
    try { await ensureReport(); setStatus("saved"); setMessage("Your public link is ready. It never shows an email or company."); }
    catch (e) { setStatus("error"); setMessage(e instanceof Error ? e.message : "Something went wrong."); }
  }

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setStatus("saving"); setMessage("");
    try {
      const rep = lowSavings ? null : await ensureReport();
      const res = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: f.get("email"), company: f.get("company") || undefined, role: f.get("role") || undefined,
          spendBand: f.get("spendBand") || undefined, website: f.get("website") || undefined,
          kind: lowSavings ? "price_alert" : "report", reportId: rep?.id,
        }),
      });
      const json: { ok?: boolean; emailSent?: boolean; message?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.message ?? "We could not save that.");
      setStatus("saved");
      setMessage(lowSavings
        ? "You're on the list. We'll email you when prices change for your stack."
        : json.emailSent ? "Saved. We emailed you the link to your report." : "Saved. (We could not send the email, so keep the link below.)");
    } catch (e) { setStatus("error"); setMessage(e instanceof Error ? e.message : "Something went wrong."); }
  }

  return (
    <section id="save-report" aria-labelledby="save-title" className="rounded-2xl border border-line bg-card p-6">
      <h3 id="save-title" className="text-xl font-bold">{lowSavings ? "Tell me when prices drop for my stack" : "Save this report"}</h3>
      <p className="mt-1 text-sm text-muted">
        {lowSavings ? "We'll email you if provider prices change in a way that matters for you." : "Get a link to this report by email. Your email and company never appear on the public page."}
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="block text-sm font-medium">Email (required)</label>
          <input id="lead-email" name="email" type="email" required autoComplete="email" className={field} />
        </div>
        <div><label htmlFor="lead-company" className="block text-sm font-medium">Company (optional)</label><input id="lead-company" name="company" maxLength={120} autoComplete="organization" className={field} /></div>
        <div><label htmlFor="lead-role" className="block text-sm font-medium">Role (optional)</label><input id="lead-role" name="role" maxLength={120} className={field} /></div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-band" className="block text-sm font-medium">Monthly LLM spend (optional)</label>
          <select id="lead-band" name="spendBand" className={field} defaultValue=""><option value="">Prefer not to say</option>{BANDS.map((b) => <option key={b} value={b}>${b}</option>)}</select>
        </div>
        <div aria-hidden="true" className="absolute left-[-9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" disabled={status === "saving"} className="rounded-lg bg-accent-strong px-5 py-3 font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
            {status === "saving" ? "Saving..." : lowSavings ? "Notify me" : "Email me this report"}
          </button>
          {!lowSavings && <button type="button" onClick={createLink} disabled={status === "saving"} className="rounded-lg border border-line px-5 py-3 font-medium hover:bg-white disabled:opacity-50">Just create a share link</button>}
        </div>
      </form>
      <div aria-live="polite" className="mt-3">
        {status === "error" && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-800">{message}</p>}
        {status === "saved" && <p className="rounded-lg border border-teal-300 bg-teal-50 px-4 py-3 text-teal-900">{message}</p>}
        {shareUrl && <p className="mt-2 break-all text-sm">Public link: <a className="text-accent-strong underline" href={shareUrl}>{shareUrl}</a></p>}
      </div>
    </section>
  );
}
