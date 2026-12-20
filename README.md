Live: https://tokentrim-cost.vercel.app

# TokenTrim

TokenTrim is a free web app that shows engineers and founders what their monthly LLM API bill should cost. You describe your workloads (or type them in plain English), and it returns a deterministic breakdown of cheaper models, prompt caching, batch pricing and routing savings, with a shareable report link. It is a lead-generation tool for Meterline, a fictional company that sells committed-use LLM capacity.

- **Live app:** TODO add the deployed URL
- **Demo video:** TODO add the video link
- **Screenshots:** TODO add at least 3 real screenshots (landing, calculator, results) under `docs/screenshots/` and link them here

## Quick start

Requires Node.js 22+.

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:3000
```

The calculator works with no keys at all. Keys enable AI intake, saved reports and email.

### Environment variables
| Variable | Needed for |
|---|---|
| `OPENAI_API_KEY` | plain-English intake (server only) |
| `INTAKE_MODEL` | OpenAI model for intake (default `gpt-6-luna`; its price must be in the catalogue) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | reports, leads, rate limits, $5/day cap (server only) |
| `IP_HASH_SALT` | hashing IPs for rate limits |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | confirmation email |
| `NEXT_PUBLIC_SITE_URL` | absolute URLs in links and share previews |
| `NEXT_PUBLIC_BOOKING_URL` | optional "Book a call" link |
| `LLM_DAILY_CAP_USD` | optional; can only lower the $5 cap |

### Database
Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor.

### Scripts
`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

### Deploy (Vercel)
1. Push the repo to GitHub and import it in Vercel.
2. Add every variable above in Project Settings, Environment Variables. Set `NEXT_PUBLIC_SITE_URL` to the Vercel URL.
3. Deploy, then open a saved report link and check that the share preview renders.

## Decisions
1. **Rate limiting and the $5/day cap live in Postgres, not Redis.** One fewer service and account, and a conditional `UPDATE` is atomic, so concurrent requests cannot overshoot the cap. The cost is more database load; at high volume this moves to Redis (see ARCHITECTURE.md).
2. **The server recomputes every report.** The browser sends only inputs, so nobody can publish invented savings. The cost is a little duplicated compute.
3. **Batch and caching apply to separate slices of spend.** Batch requests get batch prices with no extra caching discount. This understates savings for providers that stack them, but never double-counts.
4. **Cheap "flagship" models are placed in quality tier 2, not 1** (Mistral Large 4, DeepSeek V4 Pro, Groq gpt-oss-120B), until benchmark evidence supports more. This avoids telling a "must stay frontier" user to switch based on price alone.
5. **A plain controlled form with a pure, tested validator**, not React Hook Form or shadcn/ui. Fewer dependencies and easier tests; I give up ready-made components.
6. **Unverifiable prices are `null`, not guessed.** Gemini batch and several cache minimums are marked unverified, so some savings may be understated.

## Docs
ARCHITECTURE.md, PRICING_SOURCES.md, MODEL_TIERS.md, PROMPTS.md, TESTS.md, BUILD_LOG.md, RETRO.md, GTM.md, UNIT_ECONOMICS.md, CUSTOMER_CONVERSATIONS.md, LANDING_COPY.md, METRICS.md.
