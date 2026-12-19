# Pricing sources

All prices are USD per 1M tokens, Standard tier, short context. Providers still pending: **Mistral, DeepSeek, Groq/Together** (not yet researched, so not in the catalogue).
Re-verify everything in the submission week.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (page copy retrieved 2026-12-16). Cache write = 30-minute write price. Batch = Batch API table.
- GPT-6.3 Astra: input $8 / output $40 - cache write $10 / read $0.40 - batch $4 / $20 - checked 2026-12-16
- GPT-6.2 Sol: $2 / $10 - write $2.50 / read $0.10 - batch $1 / $5 - checked 2026-12-16
- GPT-6.1 Terra: $1 / $5 - write $1.25 / read $0.05 - batch $0.50 / $2.50 - checked 2026-12-16
- GPT-6 Luna: $0.10 / $0.50 - write $0.125 / read $0.01 - batch $0.05 / $0.25 - checked 2026-12-16
- Not verified: minimum cacheable prefix length (engine default: 1024 tokens, flagged as an assumption).

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing (fetched 2026-12-17). Cache write = 5-minute write. Batch = 50% off.
- Claude Fable 5.2: $8 / $40 - write $10 / read $0.20 - batch $4 / $20 - checked 2026-12-17
- Claude Opus 5.5: $4 / $20 - write $5 / read $0.20 - batch $2 / $10 - checked 2026-12-17
- Claude Sonnet 5.5: $2 / $10 - write $2.50 / read $0.10 - batch $1 / $5 - checked 2026-12-17
- Claude Haiku 5.5: $0.10 / $0.50 (prompts <=100K; higher above) - write $0.125 / read $0.01 - batch $0.05 / $0.25 - checked 2026-12-17
- Not verified: minimum cacheable prefix length.

## Google Gemini - PARTIALLY VERIFIED
The official page (https://ai.google.dev/gemini-api/docs/pricing) blocks automated access, so values come from official snippets and must be re-checked by hand.
- Gemini 4 Argon: $4 / $20 from 2026-12-01 (was $2 / $10); implicit caching read $0.20; batch assumed 50% (Google states a 50% Batch API reduction) - checked 2026-12-17
- Gemini 3.8 Flash: $0.75 / $3.75 promotional through 2026-12-31 (doubles 2027-01-01); cache read $0.075; batch $0.375 / $1.875 - checked 2026-12-17
- Gemini 3.1 Flash-Lite: $0.25 / $1.50 (https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-flash-lite); cache read $0.025, batch $0.125 / $0.75 (https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) - checked 2026-12-17
- Not modelled: explicit-cache storage fees; Gemini 3.5 Flash-Lite (price seen only on a third-party site).

## Mistral
Source: https://docs.mistral.ai/inference/pricing (page copy retrieved 2026-12-17), Standard, USD. Batch prices were not visible in the fetched view, so they are NOT modelled.
- Mistral Large 4: input $0.70 / output $2.10 - cached input $0.07 - checked 2026-12-17
- Mistral Small 4: $0.15 / $0.60 (no cached rate listed) - checked 2026-12-17
- Ministral 3 (3B): $0.10 / $0.10 - checked 2026-12-17
- Conflict noted: a third-party article (Oct 2026) listed Large 4 at $1.36 / $4.18; the official page shows $0.70 / $2.10, which we use.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing (search snippets of the official page; peak vs off-peak pricing since 2026-08-16). The engine uses **peak** rates (conservative).
- DeepSeek V4 Pro: peak input $1.32 / output $3.96 / cache hit $0.044 (off-peak $0.66 / $1.98 / $0.022) - checked 2026-12-17
- DeepSeek Flash (V4.1): peak $0.30 / $1.20 / cache hit $0.006 (off-peak $0.15 / $0.60 / $0.003) - checked 2026-12-17
- Only two API models are listed, so no separate mid-tier model exists. The official page showed slightly different figures in one older-looking snippet; re-check by hand before submitting.

## Groq (hosted open-weight)
Source: https://console.groq.com/docs/models (search snippet of the official docs).
- openai/gpt-oss-120b: $0.15 input / $0.60 output - checked 2026-12-17
- openai/gpt-oss-20b: $0.075 / $0.30 - checked 2026-12-17
- Llama models on Groq show "Contact Sales" (no public price), so they are excluded rather than guessed. Groq's cache and batch discount rates were not verified on the official docs and are not modelled. groq.com/pricing now redirects to the homepage.
