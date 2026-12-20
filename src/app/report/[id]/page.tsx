import type { Metadata } from "next";
import Link from "next/link";
import { money } from "@/lib/format";
import { getPublicReport } from "@/lib/server/reports";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) return { title: "Report not found", robots: { index: false } };
  const title = `Could save ${money(report.totals.monthlySavings)}/month on LLM costs`;
  const description = `${money(report.totals.annualSavings)} per year in estimated savings across ${report.lines.length} workload${report.lines.length > 1 ? "s" : ""}. Check your own for free.`;
  return {
    title, description,
    openGraph: { title, description, type: "website", url: `/report/${id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getPublicReport(id);

  if (!report) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold tracking-tight">We could not find that report</h1>
        <p className="mt-3 text-muted">The link may be wrong, or reports are temporarily unavailable. Try again in a moment, or run a new check.</p>
        <Link href="/calculator" className="mt-6 inline-block rounded-lg bg-accent-strong px-5 py-3 font-semibold text-white">Check my own LLM costs</Link>
      </main>
    );
  }

  const t = report.totals;
  const levers = [["Model downgrade", t.levers.downgrade], ["Routing", t.levers.routing], ["Batch", t.levers.batch], ["Caching", t.levers.caching]] as const;
  const maxLever = Math.max(...levers.map(([, v]) => v), 1);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <Link href="/" className="text-sm text-accent-strong underline">TokenTrim</Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">LLM cost report</h1>
      <p className="mt-1 text-sm text-muted">Estimate from published list prices, last checked {report.pricingCheckedOn}. This page shows models, volumes and savings only.</p>

      <section aria-label="Headline numbers" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Current monthly spend", t.currentMonthly], ["Optimized monthly spend", t.optimizedMonthly], ["Monthly savings", t.monthlySavings], ["Annual savings", t.annualSavings]].map(([l, v]) => (
          <div key={l as string} className="rounded-2xl border border-line bg-card p-5">
            <p className="text-sm text-muted">{l}</p><p className="mt-1 text-3xl font-bold tracking-tight">{money(v as number)}</p>
          </div>
        ))}
      </section>

      <section aria-label="Savings by lever" className="mt-8 rounded-2xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold">Where the savings come from</h2>
        <ul className="mt-3 space-y-3">
          {levers.map(([name, v]) => (
            <li key={name}>
              <div className="flex justify-between text-sm"><span>{name}</span><span className="font-medium">{money(v)}</span></div>
              <div className="mt-1 h-3 rounded bg-teal-50"><div className="h-3 rounded bg-accent" style={{ width: `${Math.round((v / maxLever) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">Meterline committed capacity could add about {money(t.committedExtraMonthly)}/month more. That uses an assumed flat 20% discount, not a verified offer.</p>
      </section>

      <section aria-label="Workloads" className="mt-8 space-y-5">
        {report.lines.map((l, i) => (
          <article key={l.position} className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-semibold">Workload {i + 1}: {l.modelName}</h2>
            <p className="text-sm text-muted">
              {l.requestsPerMonth.toLocaleString("en-US")} requests/month - {l.inputTokens.toLocaleString("en-US")} input and {l.outputTokens.toLocaleString("en-US")} output tokens each - {l.taskType} - {l.prefixPct}% cacheable prefix, {l.batchPct}% batchable
            </p>
            <p className="mt-2 text-lg"><strong>{money(l.currentCost)}</strong> now, <strong>{money(l.optimizedCost)}</strong> optimized, saving <strong>{money(l.monthlySavings)}</strong>/month</p>
            <p className="mt-2">{l.reason}</p>
            <h3 className="mt-4 text-sm font-semibold">Top options</h3>
            <ul className="mt-1 list-disc pl-5 text-sm">{l.topOptions.map((o) => <li key={o.name}>{o.name} ({o.provider}, {o.tier} tier): {money(o.monthlyCost)}/month</li>)}</ul>
          </article>
        ))}
      </section>

      <section className="mt-10 rounded-2xl bg-teal-50 p-6">
        <h2 className="text-xl font-bold">What would your bill look like?</h2>
        <p className="mt-1 text-muted">Free, no login. Takes about two minutes.</p>
        <Link href="/calculator" className="mt-4 inline-block rounded-lg bg-accent-strong px-5 py-3 font-semibold text-white hover:bg-teal-900">Check my own LLM costs</Link>
      </section>
    </main>
  );
}
