"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ASSUMPTIONS, type LineResult, type ReportTotals } from "@/lib/engine/engine";
import { money } from "@/lib/format";
import { SaveReport } from "@/components/SaveReport";
import type { WorkloadLine } from "@/lib/pricing/types";
import { TIER_LABEL, describeOption, explainLine } from "@/lib/engine/explain";


const BOOKING_URL = process.env.NEXT_PUBLIC_BOOKING_URL;

function Metric({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={`${big ? "text-4xl" : "text-3xl"} mt-1 font-bold tracking-tight`}>{value}</p>
    </div>
  );
}

export function Results({ results, totals, lines }: { results: LineResult[]; totals: ReportTotals; lines: WorkloadLine[] }) {
  const chartData = [
    { name: "Model downgrade", value: Number(totals.levers.downgrade.toFixed(2)) },
    { name: "Routing", value: Number(totals.levers.routing.toFixed(2)) },
    { name: "Batch", value: Number(totals.levers.batch.toFixed(2)) },
    { name: "Caching", value: Number(totals.levers.caching.toFixed(2)) },
  ];
  const high = totals.monthlySavings > 1000;
  const low = totals.monthlySavings < 50;

  return (
    <div className="space-y-10">
      <section aria-label="Headline numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Current monthly spend" value={money(totals.currentMonthly)} />
        <Metric label="Optimized monthly spend" value={money(totals.optimizedMonthly)} />
        <Metric label="Monthly savings" value={money(totals.monthlySavings)} />
        <Metric label="Annual savings" value={money(totals.annualSavings)} big />
      </section>
      <p className="-mt-6 text-sm text-muted">
        That is {totals.savingsPct.toFixed(0)}% of your current spend, from list prices. Meterline committed capacity is shown separately below.
      </p>

      {high && (
        <section className="rounded-2xl border-2 border-accent bg-teal-50 p-6" aria-label="Meterline opportunity">
          <h3 className="text-xl font-bold">You could save about {money(totals.committedExtraMonthly)} more per month with Meterline</h3>
          <p className="mt-2 text-foreground">
            Meterline sells committed-use API capacity and routes each request to the cheapest model that can handle it. Teams with workloads like yours are who it is built for.
            The extra amount assumes a flat {ASSUMPTIONS.COMMITTED_DISCOUNT * 100}% discount off list price, which is an assumption for this exercise, not a verified commercial offer.
          </p>
          <a href={BOOKING_URL ?? "#save-report"} className="mt-4 inline-block rounded-lg bg-accent-strong px-5 py-3 font-semibold text-white hover:bg-teal-900">
            Book a call with Meterline
          </a>
        </section>
      )}

      {low && (
        <section className="rounded-2xl border border-line bg-card p-6" aria-label="Honest result">
          <h3 className="text-xl font-bold">Your setup is already efficient</h3>
          <p className="mt-2 text-muted">
            We found under $50/month of savings from the levers we model, and we will not invent more. Prices change often, so you can ask to be told when they drop for your stack.
          </p>
        </section>
      )}

      <section aria-label="Savings by lever" className="rounded-2xl border border-line bg-card p-5">
        <h3 className="text-lg font-semibold">Where the savings come from</h3>
        <div className="mt-4 h-64" role="img" aria-label={`Monthly savings by lever: ${chartData.map((c) => `${c.name} ${money(c.value)}`).join(", ")}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 24, right: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v: number) => `$${v}`} />
              <YAxis type="category" dataKey="name" width={120} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Bar dataKey="value" fill="#0f766e" radius={[0, 6, 6, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="sr-only">{chartData.map((c) => <li key={c.name}>{c.name}: {money(c.value)}</li>)}</ul>
        <p className="mt-3 text-sm text-muted">
          Levers are applied in order (model change, then batch, then caching) so no saving is counted twice. Meterline committed capacity (
          {money(totals.committedExtraMonthly)}/month more) is not included here.
        </p>
      </section>

      <section aria-label="Per-workload breakdown" className="space-y-6">
        <h3 className="text-lg font-semibold">Workload by workload</h3>
        {results.map((r, i) => (
          <article key={r.lineId} className="rounded-2xl border border-line bg-card p-5">
            <h4 className="font-semibold">Workload {i + 1}: {r.currentModel.name}</h4>
            <dl className="mt-3 grid gap-3 sm:grid-cols-4">
              <div><dt className="text-sm text-muted">Current cost</dt><dd className="text-xl font-bold">{money(r.currentCost)}/mo</dd></div>
              <div><dt className="text-sm text-muted">Recommended</dt>
                <dd className="text-xl font-bold">{r.strategy === "stay" ? r.currentModel.name : r.segments.map((s) => s.model.name).join(" + ")}</dd></div>
              <div><dt className="text-sm text-muted">Optimized cost</dt><dd className="text-xl font-bold">{money(r.optimizedCost)}/mo</dd></div>
              <div><dt className="text-sm text-muted">Monthly savings</dt><dd className="text-xl font-bold">{money(r.monthlySavings)}</dd></div>
            </dl>
            <p className="mt-3">{explainLine(r)}</p>

            <h5 className="mt-5 font-medium">Top options for this workload</h5>
            <div className="mt-2 grid gap-3 md:grid-cols-3">
              {r.topOptions.map((o) => {
                const d = describeOption(o.model, r.currentModel, o.monthlyCost, r.currentCost);
                return (
                  <div key={o.model.id} className="rounded-xl border border-line p-4">
                    <p className="font-semibold">{o.model.name}</p>
                    <p className="text-sm text-muted">{o.model.provider} - {TIER_LABEL[o.model.qualityTier]} tier</p>
                    <p className="mt-1 text-lg font-bold">{money(o.monthlyCost)}/mo</p>
                    <ul className="mt-2 list-disc pl-5 text-sm">{d.advantages.map((a) => <li key={a}>{a}</li>)}</ul>
                    <p className="mt-2 text-sm font-medium">Trade-offs</p>
                    <ul className="list-disc pl-5 text-sm text-muted">{d.tradeoffs.map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                );
              })}
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer font-medium">Calculation steps and assumptions</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{r.assumptions.map((s) => <li key={s}>{s}</li>)}</ul>
            </details>
          </article>
        ))}
      </section>

      <SaveReport lines={lines} lowSavings={low} />
    </div>
  );
}
