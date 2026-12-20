"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { WorkloadForm, type FieldFlags, type MissingFlags } from "@/components/WorkloadForm";
import { IntakeBox } from "@/components/IntakeBox";
import type { ExtractedDraft } from "@/lib/ai/resolve";
import { Results } from "@/components/Results";
import type { WorkloadLine } from "@/lib/pricing/types";
import { calculateReport } from "@/lib/engine/engine";
import { EXAMPLE_DRAFTS, loadDrafts, newDraft, parseDraft, saveDrafts, type DraftErrors, type LineDraft } from "@/lib/workload/state";

type Report = ReturnType<typeof calculateReport> & { lines: WorkloadLine[] };

export default function CalculatorPage() {
  const [drafts, setDrafts] = useState<LineDraft[]>([newDraft("l1")]);
  const [errors, setErrors] = useState<Record<string, DraftErrors>>({});
  const [report, setReport] = useState<Report | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [inferred, setInferred] = useState<FieldFlags>({});
  const [missing, setMissing] = useState<MissingFlags>({});
  const [missingInfo, setMissingInfo] = useState<string[]>([]);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  // Restore saved form state after mount (localStorage is not available during server render).
  useEffect(() => {
    const saved = loadDrafts();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDrafts(saved);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveDrafts(drafts);
  }, [drafts, loaded]);

  // Editing a field means the user has checked it, so its warning badge goes away.
  const change = (next: LineDraft[]) => {
    for (const n of next) {
      const prev = drafts.find((d) => d.id === n.id);
      if (!prev) continue;
      const changed = (Object.keys(n) as (keyof LineDraft)[]).filter((k) => n[k] !== prev[k]);
      if (changed.length === 0) continue;
      setInferred((f) => ({ ...f, [n.id]: Object.fromEntries(Object.entries(f[n.id] ?? {}).filter(([k]) => !changed.includes(k as keyof LineDraft))) }));
      setMissing((m) => ({ ...m, [n.id]: (m[n.id] ?? []).filter((k) => !changed.includes(k)) }));
    }
    setDrafts(next);
    setReport(null);
  };

  // AI results only fill the form. Nothing is calculated until the user presses Calculate.
  const extracted = (items: ExtractedDraft[], info: string[]) => {
    const created = items.map((it, i) => ({ id: `ai${Date.now().toString(36)}${i}`, ...it.draft } as LineDraft));
    const blank = drafts.length === 1 && !drafts[0].requests && !drafts[0].inputTokens && !drafts[0].outputTokens;
    const nextInferred: FieldFlags = {}, nextMissing: MissingFlags = {};
    created.forEach((d, i) => { nextInferred[d.id] = items[i].inferred; nextMissing[d.id] = items[i].missing; });
    setDrafts(blank ? created : [...drafts, ...created]);
    setInferred((f) => ({ ...f, ...nextInferred }));
    setMissing((m) => ({ ...m, ...nextMissing }));
    setMissingInfo(info);
    setErrors({});
    setReport(null);
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const allErrors: Record<string, DraftErrors> = {};
    const lines: WorkloadLine[] = [];
    for (const d of drafts) {
      const p = parseDraft(d);
      if (p.ok) lines.push(p.line); else allErrors[d.id] = p.errors;
    }
    setErrors(allErrors);
    if (Object.keys(allErrors).length > 0) { setReport(null); return; }
    setReport({ ...calculateReport(lines), lines });
    setTimeout(() => resultsRef.current?.focus(), 0);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <Link href="/" className="text-sm text-accent-strong underline">TokenTrim</Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Your LLM workloads</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Add one line per workload. Your entries are kept in this browser so a reload will not lose them. Nothing is sent anywhere when you calculate.
      </p>

      <div className="mt-8"><IntakeBox onExtracted={extracted} /></div>
      {missingInfo.length > 0 && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900">
          The AI could not work out: {missingInfo.join("; ")}. Please check these in the form.
        </p>
      )}

      <form onSubmit={submit} noValidate className="mt-8 space-y-6">
        <WorkloadForm drafts={drafts} errors={errors} onChange={change} inferred={inferred} missing={missing} />
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-800">
            Some fields need attention. Fix the highlighted fields and calculate again.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="rounded-lg bg-accent-strong px-6 py-3 font-semibold text-white hover:bg-teal-900">Calculate savings</button>
          <button type="button" onClick={() => change(EXAMPLE_DRAFTS.map((d) => ({ ...d })))} className="rounded-lg border border-line px-4 py-3 font-medium hover:bg-white">
            Fill with an example
          </button>
        </div>
      </form>

      {report && (
        <section className="mt-12" aria-labelledby="results-title">
          <h2 id="results-title" ref={resultsRef} tabIndex={-1} className="mb-6 text-2xl font-bold tracking-tight">Your results</h2>
          <Results results={report.results} totals={report.totals} lines={report.lines} />
        </section>
      )}
    </main>
  );
}
