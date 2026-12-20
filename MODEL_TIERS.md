# Model quality tiers

Tiers used by the engine (`src/lib/engine/engine.ts`, `MAX_TIER`): **1 = Frontier, 2 = Strong, 3 = Light.** A model is eligible for a workload if its tier number is at or below the maximum allowed for that task and quality requirement.

## Honest limits of the evidence
- The only public benchmark source I could verify this week was **Artificial Analysis** (general Intelligence Index plus its Coding Agent Index and cost-per-task views). Leaderboard: https://artificialanalysis.ai/leaderboards/models
- I did **not** find a verified per-task benchmark for classification, summarization, chat or RAG. For those, the thresholds below are **judgment**, not measurement, and are labelled so.
- Where I have no source for a model, the table says **judgment** and the model should be tested on the user's own data. Nothing here claims a score I did not see.
- Placements will date quickly. Re-check the leaderboard before submission.

## Model placements
| Model | Tier | Basis | Source | Status |
|---|---|---|---|---|
| Claude Fable 5.2 | 1 | Launched at #1 on the Artificial Analysis Intelligence Index, nearly 5 points ahead of any other lab's best model; AA's Dec 11, 2026 article lists it just above GPT-6.3 Astra | https://artificialanalysis.ai/articles/glm-5-2-is-the-new-leading-open-weights-model-on-the-artificial-analysis-intelligence-index (links the Fable 5 launch) and https://artificialanalysis.ai/articles | Sourced (headline text only) |
| GPT-6.3 Astra | 1 | AA states it is #2 on the Intelligence Index, 1 point behind Claude Fable 5.2, at about 4x lower cost per task (Dec 11, 2026) | https://artificialanalysis.ai/articles/recent-open-weights-model-launches (snippet of the Dec 11 article) | Sourced (headline text only) |
| Claude Opus 5.5 | 1 | AA says Gemini 4 Carbon is second only to Claude Opus 5.5 on its Coding Agent Index (Oct 28, 2026), so Opus 5.5 leads on coding agents | https://artificialanalysis.ai/articles/gemini-4-carbon-new-number-1 | Sourced for code and agentic tasks |
| Gemini 4 Argon | 1 | Google's flagship in the pricing catalogue. AA's #1 in October was a different model, **Gemini 4 Carbon**, whose price I did not verify, so it is not in the catalogue | https://artificialanalysis.ai/articles/gemini-4-carbon-new-number-1 | **Judgment**; may not be Google's top model |
| Gemini 3.8 Flash | 2 | AA reports it reaching the Intelligence vs. Cost per Task Pareto frontier (Sept 2, 2026 article title) | https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v4-2 (lists the Gemini 3.8 Flash article) | Sourced (headline text only) |
| Claude Sonnet 5.5, GPT-6.2 Sol, GPT-6.1 Terra | 2 | Provider's own mid-tier category | Provider pricing pages (see PRICING_SOURCES.md) | **Judgment** |
| Mistral Large 4, DeepSeek V4 Pro, gpt-oss-120B (Groq) | 2 | Placed at 2 deliberately, because a low price alone is not evidence of frontier quality | none | **Judgment** (conservative) |
| Claude Haiku 5.5, GPT-6 Luna, Gemini 3.1 Flash-Lite, Mistral Small 4, Ministral 3 (3B), DeepSeek Flash, gpt-oss-20B | 3 | Provider's smallest or cheapest category | Provider pricing pages | **Judgment** |

## Thresholds by task (maximum tier allowed)
| Task | Must stay frontier | Good enough | Cheapest that works | Reasoning (all judgment) |
|---|---|---|---|---|
| Chat | 1 | 2 | 3 | Users notice quality in conversation, so "cheapest" is the only case that allows light models |
| Classification / extraction | 1 | 3 | 3 | Narrow, well-specified outputs are where small models most often suffice; still test on your data |
| Summarization | 1 | 2 | 3 | Faithfulness matters, so "good enough" stays at strong |
| Code generation | 1 | 2 | 2 | Code errors are costly; light models are never recommended |
| RAG / Q&A | 1 | 2 | 3 | Answer quality depends on grounding; light models only when cost is the priority |
| Agentic / multi-step | 1 | 2 | 2 | Errors compound across steps; AA's coding-agent ranking favours the top tier |

## Routing split assumption
When the engine routes easy requests to the provider's small model, it assumes these shares: classification 70%, summarization 50%, chat 50%, RAG 40%, code 25%, agentic 15%. These are **assumptions**, not measurements. The logic is that harder tasks have a smaller share of easy requests. Routing is never applied when the user says quality must stay frontier.

## What would improve this
Per-task benchmark links (for example a classification or summarization leaderboard) for the Light and Strong models, and the price of Gemini 4 Carbon. Until then the recommendations carry the warning "test on your own data".
