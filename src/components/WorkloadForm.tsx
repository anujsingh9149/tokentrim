"use client";

import { PROVIDER_LABELS, QUALITY_LABELS, TASK_LABELS, modelsFor, newDraft, type DraftErrors, type LineDraft } from "@/lib/workload/state";
import type { Provider, QualityRequirement, TaskType } from "@/lib/pricing/types";

export type FieldFlags = Record<string, Partial<Record<keyof LineDraft, boolean>>>;
export type MissingFlags = Record<string, (keyof LineDraft)[]>;

interface Props {
  drafts: LineDraft[];
  errors: Record<string, DraftErrors>;
  onChange: (drafts: LineDraft[]) => void;
  /** Values the AI estimated rather than the user stating them. */
  inferred?: FieldFlags;
  /** Values the AI could not find; the user must fill them in. */
  missing?: MissingFlags;
}

const input = "w-full rounded-lg border border-line bg-white px-3 py-2 text-base text-foreground aria-[invalid=true]:border-red-600";
const label = "block text-sm font-medium text-foreground mb-1";

export function WorkloadForm({ drafts, errors, onChange, inferred, missing }: Props) {
  const tag = (id: string, key: keyof LineDraft) =>
    inferred?.[id]?.[key] ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">Inferred - please check</span>
    : missing?.[id]?.includes(key) ? <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-900">Not mentioned - please fill in</span>
    : null;

  const update = (id: string, patch: Partial<LineDraft>) =>
    onChange(drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const setProvider = (d: LineDraft, provider: Provider) =>
    update(d.id, { provider, modelId: modelsFor(provider)[0]?.id ?? "" });

  const add = () => onChange([...drafts, newDraft(`l${Date.now().toString(36)}`)]);
  const remove = (id: string) => onChange(drafts.filter((d) => d.id !== id));

  return (
    <div className="space-y-6">
      {drafts.map((d, i) => {
        const e = errors[d.id] ?? {};
        const field = (key: keyof LineDraft) => ({
          id: `${d.id}-${key}`,
          "aria-invalid": e[key] ? (true as const) : undefined,
          "aria-describedby": e[key] ? `${d.id}-${key}-err` : undefined,
        });
        const err = (key: keyof LineDraft) =>
          e[key] ? <p id={`${d.id}-${key}-err`} role="alert" className="mt-1 text-sm text-red-700">{e[key]}</p> : null;

        return (
          <fieldset key={d.id} className="rounded-2xl border border-line bg-card p-5 shadow-sm">
            <legend className="px-2 text-lg font-semibold">Workload {i + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={label} htmlFor={`${d.id}-provider`}>Current provider{tag(d.id, "provider")}</label>
                <select className={input} id={`${d.id}-provider`} value={d.provider} onChange={(ev) => setProvider(d, ev.target.value as Provider)}>
                  {Object.entries(PROVIDER_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-modelId`}>Current model{tag(d.id, "modelId")}</label>
                <select className={input} {...field("modelId")} value={d.modelId} onChange={(ev) => update(d.id, { modelId: ev.target.value })}>
                  {modelsFor(d.provider).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                {err("modelId")}
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-taskType`}>Task type{tag(d.id, "taskType")}</label>
                <select className={input} id={`${d.id}-taskType`} value={d.taskType} onChange={(ev) => update(d.id, { taskType: ev.target.value as TaskType })}>
                  {Object.entries(TASK_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-requests`}>Requests per month{tag(d.id, "requests")}</label>
                <input className={input} {...field("requests")} inputMode="numeric" value={d.requests} placeholder="e.g. 40000" onChange={(ev) => update(d.id, { requests: ev.target.value })} />
                {err("requests")}
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-inputTokens`}>Avg input tokens / request{tag(d.id, "inputTokens")}</label>
                <input className={input} {...field("inputTokens")} inputMode="numeric" value={d.inputTokens} placeholder="e.g. 3000" onChange={(ev) => update(d.id, { inputTokens: ev.target.value })} />
                {err("inputTokens")}
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-outputTokens`}>Avg output tokens / request{tag(d.id, "outputTokens")}</label>
                <input className={input} {...field("outputTokens")} inputMode="numeric" value={d.outputTokens} placeholder="e.g. 400" onChange={(ev) => update(d.id, { outputTokens: ev.target.value })} />
                {err("outputTokens")}
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-quality`}>Quality requirement{tag(d.id, "quality")}</label>
                <select className={input} id={`${d.id}-quality`} value={d.quality} onChange={(ev) => update(d.id, { quality: ev.target.value as QualityRequirement })}>
                  {Object.entries(QUALITY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-prefixPct`}>Repeated input prefix (%){tag(d.id, "prefixPct")}</label>
                <input className={input} {...field("prefixPct")} inputMode="decimal" value={d.prefixPct} onChange={(ev) => update(d.id, { prefixPct: ev.target.value })} />
                <p className="mt-1 text-xs text-muted">System prompt or shared context. Used for caching maths.</p>
                {err("prefixPct")}
              </div>
              <div>
                <label className={label} htmlFor={`${d.id}-batchPct`}>Requests that can wait 24h (%){tag(d.id, "batchPct")}</label>
                <input className={input} {...field("batchPct")} inputMode="decimal" value={d.batchPct} onChange={(ev) => update(d.id, { batchPct: ev.target.value })} />
                <p className="mt-1 text-xs text-muted">Used for batch pricing maths.</p>
                {err("batchPct")}
              </div>
            </div>
            {drafts.length > 1 && (
              <button type="button" onClick={() => remove(d.id)} className="mt-4 rounded-lg border border-line px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-50">
                Remove workload {i + 1}
              </button>
            )}
          </fieldset>
        );
      })}
      {drafts.length < 20 && (
        <button type="button" onClick={add} className="rounded-lg border border-accent px-4 py-2 font-medium text-accent-strong hover:bg-teal-50">
          + Add another workload
        </button>
      )}
    </div>
  );
}
