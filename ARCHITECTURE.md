# Architecture

## System diagram
```mermaid
flowchart LR
  U[Visitor browser] -->|form + local storage| C[Cost engine - pure TypeScript]
  U -->|plain-English text| I[/api/intake/]
  I --> RL[(Postgres: rate limit + daily budget)]
  I -->|only if budget reserved| O[OpenAI]
  O --> I
  I -->|Zod-validated JSON| U
  U -->|inputs only| R[/api/reports/]
  R --> C2[Cost engine recomputes]
  C2 --> DB[(Postgres: reports, workloads)]
  U -->|email| L[/api/leads/]
  L --> DB2[(Postgres: leads - private)]
  L --> E[Resend email]
  V[Anyone with the link] --> P[/report/id page + OG image/]
  P -->|public columns only| DB
```

## Data flow: plain English to final report
1. The visitor types a description (max 2,000 characters). The browser posts it to `/api/intake`.
2. The server checks input length, per-IP rate limits, then **reserves** worst-case cost against the $5/day cap. If the budget cannot be confirmed, no LLM call is made.
3. OpenAI returns JSON, which is parsed and validated with a strict Zod schema. Every value is `{value, inferred}`.
4. The browser fills the form and marks inferred or missing values. **Nothing is calculated yet.** The user edits and presses Calculate.
5. The cost engine (pure functions, no I/O, no AI) prices the current setup, then applies levers in a fixed order: model change (downgrade or routing), batch, caching, with the 20% committed discount reported separately.
6. If the user saves, the browser sends only inputs. The server recomputes, stores a report under an unguessable id, and the public page and OG image read only public columns.
7. An email submit stores a lead in a separate private table and sends the link through Resend.

## Why this stack
- **Next.js (App Router) and TypeScript:** one codebase for pages, API routes and `next/og` share images; types are shared between engine, forms and API.
- **Tailwind CSS:** fast, consistent styling without a prebuilt dashboard template.
- **Supabase Postgres:** a real database with atomic functions (used for the spend cap and rate limits) on a free tier.
- **Zod:** the same schemas validate AI output and API input.
- **Vitest:** fast tests for the engine and validators.
- **Vercel:** zero-config hosting for Next.js.

## How LLM cost and latency stay bounded
- AI is used in exactly one place; prices and savings never touch an LLM.
- Input limit of 2,000 characters and a 1,500-token output cap.
- Per-IP limits: 5 intake calls per 10 minutes and 20 per day.
- Worst-case cost is reserved before every call against a hard $5/day cap, then settled to the real cost. If the database or the model price is unknown, the call is refused (fail closed).
- 15-second timeout. On any failure the manual form remains available.
- The cheapest OpenAI model in the catalogue is used (about a tenth of a cent per call).

## Handling 10,000 reports a day
That is roughly one report every 9 seconds on average, which Postgres handles easily. What I would change:
- Move rate limiting from Postgres to Redis (for example Upstash) to take write load off the database.
- Cache public report pages and OG images at the CDN (reports are immutable once created).
- Raise the AI budget deliberately, and add a queue so intake retries do not pile up. At about $0.001 per call, 10,000 intakes a day is about $10.
- Batch lead emails and add bounce handling; add database indexes and a retention job for `rate_limits`.
- Add monitoring for price drift, since stale prices are the biggest accuracy risk.
