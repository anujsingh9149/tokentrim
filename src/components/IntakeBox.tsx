"use client";

import { useState } from "react";
import { intakeSchema } from "@/lib/ai/schema";
import { intakeToDrafts, type ExtractedDraft } from "@/lib/ai/resolve";

const EXAMPLE = "We run a customer support chatbot on GPT-4-class models. About 40,000 chats a month with a long system prompt, and every night we tag 200,000 support tickets.";

export function IntakeBox({ onExtracted }: { onExtracted: (items: ExtractedDraft[], missingInfo: string[]) => void }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error" | "done">("idle");
  const [message, setMessage] = useState("");

  const run = async () => {
    setState("loading");
    setMessage("");
    try {
      const res = await fetch("/api/intake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ description: text }) });
      const json: { ok?: boolean; data?: unknown; message?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.message ?? "The AI request failed. You can fill in the form manually below.");
      const checked = intakeSchema.safeParse(json.data); // never trust the network, even our own server
      if (!checked.success) throw new Error("The AI's answer was not in the expected format. You can fill in the form manually below.");
      onExtracted(intakeToDrafts(checked.data), checked.data.missingInfo);
      setState("done");
    } catch (e) {
      setState("error");
      setMessage(e instanceof Error ? e.message : "Something went wrong. You can fill in the form manually below.");
    }
  };

  return (
    <section aria-labelledby="intake-title" className="rounded-2xl border border-line bg-card p-5 shadow-sm">
      <h2 id="intake-title" className="text-lg font-semibold">Describe it in your own words (optional)</h2>
      <p className="mt-1 text-sm text-muted">We turn your description into the fields below. You review and edit everything before any cost is calculated.</p>
      <label htmlFor="intake-text" className="mt-4 block text-sm font-medium">Your workload</label>
      <textarea id="intake-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={4}
        className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-base" placeholder={EXAMPLE} aria-describedby="intake-note" />
      <p id="intake-note" className="mt-1 text-xs text-muted">
        {text.length}/2000. When you press the button, this text is sent to our server and on to OpenAI to extract the numbers. It is not stored. Do not include secrets or personal data.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={run} disabled={state === "loading" || text.trim().length < 10}
          className="rounded-lg bg-accent-strong px-5 py-2.5 font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
          {state === "loading" ? "Reading your description..." : "Fill the form from my description"}
        </button>
        <button type="button" onClick={() => setText(EXAMPLE)} className="rounded-lg border border-line px-4 py-2.5 font-medium hover:bg-white">Use an example</button>
      </div>
      <div aria-live="polite" className="mt-3">
        {state === "error" && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-800">{message}</p>}
        {state === "done" && <p className="rounded-lg border border-teal-300 bg-teal-50 px-4 py-3 text-teal-900">Done. Check the highlighted fields in the form below, then press Calculate savings.</p>}
      </div>
    </section>
  );
}
