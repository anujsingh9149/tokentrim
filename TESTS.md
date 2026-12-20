# Tests

Run all: `npm test` (Vitest). Also run in CI: `npm run lint`, `npm run typecheck`.

| File | Covers |
|---|---|
| `src/lib/engine/engine.test.ts` | current cost; downgrade; no downgrade when "must stay frontier"; prompt caching maths; cache minimum-token rule; batch pricing; routing; **no double-counting of levers**; report totals equal sum of levers (9 tests) |
| `src/lib/pricing/catalogue.test.ts` | catalogue integrity: 6+ providers, unique ids, positive prices, source URL and date on every model, batch/cache never above normal price (3 tests) |
| `src/lib/ai/schema.test.ts` | valid AI JSON accepted with inferred flags; schema-invalid output rejected with manual-form fallback; unparseable JSON rejected with fallback; extra fields rejected (4 tests) |
| `src/lib/workload/state.test.ts` | form validation: example workloads accepted; negative/fractional/empty/out-of-range numbers rejected; model must belong to provider (3 tests) |
| `src/lib/engine/explain.test.ts` | recommendation sentence generated and savings never negative for a real workload (1 test) |
| `src/lib/server/intake.test.ts` | intake endpoint logic with a fake LLM: success and budget settlement; **daily cap stops all LLM calls**; fails closed on DB error; rate limit runs before spend; input length limits; invalid JSON falls back to manual form; timeout; provider error releases reservation; AI not configured; concurrency never exceeds the cap (10 tests) |
| `src/lib/ai/resolve.test.ts` | model-name resolution (legacy "GPT-4-class", exact names, unknown) and mapping AI output to form values with inferred/missing flags (4 tests) |
| `src/lib/ai/schema.test.ts` (last test) | PROMPTS.md contains the exact system prompt used in code (1 test) |
| `src/lib/report/report.test.ts` | public report has no private fields; totals equal sum of lines and levers; pricing date; report ids unique and URL-safe (10,000 draws); request validation (unknown model, negative numbers, too many lines, lead email and spend band); honeypot (8 tests) |
