# Retro

> **Write each answer yourself in your own words (150-400 words each).** The prompts below list real events from this build you can use. Delete these notes when done. Question 4 must honestly disclose AI tool use.

## 1. The hardest bug, and how I found it
Real candidates: CI failed on GitHub while everything passed locally. Notes: `tsc` could not find `LayoutProps` because Next.js generates that type; it existed on my machine from earlier runs but not on a fresh CI machine; fixed by running `next typegen` before `tsc`. A second failure: the cost-engine folder had never been committed.
TODO: write 150-400 words covering what you suspected, what you tried, what worked.

## 2. A decision I reversed
Real candidates: turned off Next.js `cacheComponents` because dynamic report pages needed it off; first mapped "GPT-4-class" to today's flagship, then to the mid-tier because old GPT-4 models were priced like it.
TODO: 150-400 words.

## 3. How the intake prompt evolved
TODO: only write what really happened when you test the prompt with a real API key. Include one real input that broke an early version and the fix. Do not invent this.

## 4. How I used AI coding tools
TODO: say which tools (Claude was used for most of the code), what for, what you did not trust it with (prices, benchmark claims, interviews), and one real mistake you caught. Candidate: a git command listed a file that did not exist, so nothing was committed.

## 5. Self-ratings (1-10)
TODO: discipline, code quality, design sense, problem-solving, product thinking, one honest sentence each (about 150 words total is safe).
