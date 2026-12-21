# Architecture

Inferrio is a single Next.js application (a modular monolith). The browser holds the form; server routes handle the LLM, the database and email; the cost engine is plain deterministic TypeScript with no AI in the maths.

> **Implementation status (21 Dec 2026):** all six MVP features have corresponding implementation in the source tree. This document describes the implemented architecture; production credentials, external-service delivery and live-path checks must still be verified in the deployment environment.

## System diagram

```mermaid
flowchart TD
  U[Visitor browser] -->|manual entry| F[Workload form<br/>localStorage persistence]
  U -->|plain-English text| I[POST /api/intake]
  I --> G{Guards: per-IP limit,<br/>max input length,<br/>daily budget ledger}
  G -->|allowed| M[Gemini structured output]
  G -->|blocked / cap reached| F
  M --> V[Zod schema validation]
  V -->|valid| R[Editable review<br/>inferred values marked]
  V -->|invalid / timeout / error| F
  R --> F
  F --> E[Deterministic cost engine]
  C[(Pricing and quality-tier catalogue)] --> E
  E --> P[Results page]
  P -->|save report| D[(Supabase Postgres<br/>reports, leads, rate limits, budget ledger)]
  D --> W[Public report page + Open Graph image]
  P -->|email me the link| X[Resend]
```

## Data flow: plain English to final report

1. **Input.** The visitor either fills the manual form or types a description such as "a support bot on a flagship model, 40k chats a month, plus a nightly job that tags 200k tickets". The manual form always works, with or without AI. *Built.*
2. **Guards.** The intake route checks the maximum input length, a shared per-IP limit and the global daily budget before any model call. Supabase Postgres RPCs atomically reserve and settle the daily budget; if the limiter or ledger is unavailable, intake fails closed and the manual form remains available. *Implemented in server-side code; live production configuration must be verified.*
3. **Extraction.** The server asks Gemini (`gemini-3.5-flash-lite`) for structured JSON describing workload lines, with a 20 second timeout. *Built.*
4. **Validation.** The response is parsed and validated against the same Zod schema the manual form uses. Anything invalid is rejected, never patched silently. Each field arrives with a `basis` (stated, inferred or unknown), so guessed values are flagged. *Built.*
5. **Review.** The user sees every extracted field, edits it and confirms. No cost is calculated before this step. Estimated, defaulted and missing values are tagged, and the user cannot confirm until required fields are filled. *Built.*
6. **Calculation.** The deterministic engine computes current cost, then applies model downgrade, routing on the remaining traffic, caching, batch and the assumed 20% committed-capacity discount. Each contribution is measured against the cost remaining after the prior step, so savings are not double-counted. The order and reasons are shown to the user. *Implemented.*
7. **Results.** Headline numbers, per-line breakdown, top-three alternatives, savings visualizations and the over-$1,000 / under-$50 branches. *Implemented.*
8. **Save and share.** The report is stored with an unguessable identifier. The public page and Open Graph image are generated from an allowlisted subset of fields only; email and company name are excluded. Email capture happens after results. *Implemented; delivery requires live Supabase and Resend configuration.*

## The cost engine

The engine (`src/lib/engine/`) is plain TypeScript with no AI in it. Given a validated workload line it returns the current monthly cost, the recommended change, each lever's contribution and the top three alternatives.

**Order of levers, and why.** Each step is measured against the cost left by the step before, so the contributions add up exactly to the total saving and nothing is counted twice.

1. **Downgrade.** The line moves to the cheapest model, after caching and batch, whose quality tier meets the user's requirement and whose list price is no higher than today's. Model choice comes first because every other price depends on which model serves the traffic: caching saved on a model that has just been replaced would not be real.
2. **Routing.** If the requirement allows, an assumed share of easy requests goes to a cheaper model that does not exceed the user's maximum allowed quality tier; the rest stays on the recommended model. The share depends on the task (60% for classification and extraction down to 10% for agentic work) and is a stated judgement. Routing and downgrade overlap on the same traffic, so routing is applied only to what the downgrade leaves. Workloads that must stay frontier are never routed.
3. **Caching.** Applied to the final traffic mix using each model's own cache read and write prices, and only where a verified cache price exists and the repeated prefix is long enough.
4. **Batch.** Applied to the share of requests that can wait, after caching. It is stacked on cached prices only where the provider says it stacks.
5. **Committed capacity.** Meterline's assumed flat 20% discount comes last, on what remains. It is shown separately because it is an assumption from the assignment brief, not a provider price.

**Quality tiers.** A model's tier for a task comes from its class and a task matrix (`MODEL_TIERS.md`). Only models whose placement rests on a benchmark score or the provider's own documentation are ever recommended.

**Verdict.** Savings strictly above $1,000 a month are "high"; strictly below $50, or a setup where no lever other than the committed discount helps, are "low" and reported honestly; anything between is unremarkable and gets no special message.

**Testing.** `TESTS.md` lists every test. The engine is checked on hand-calculated examples and on 400 random workloads for properties that must always hold: contributions sum to the saving, no lever is negative, costs scale with volume, and frontier lines never leave the frontier tier.

## Why this stack

- **Next.js + TypeScript (strict).** One deployable unit gives pages, API routes and dynamic Open Graph images without a second service. Strict types and Zod keep the form, the LLM output and the cost engine on one shared schema.
- **Tailwind with hand-built components.** Small CSS and JS payload for the mobile Lighthouse targets, and no prebuilt dashboard templates.
- **Gemini for intake.** The free tier fits the assignment budget, and structured output is supported. The model is `gemini-3.5-flash-lite`, verified on 2026-12-17. The trade-off is that on the free tier Google may use submitted content to improve its products, which the intake box tells users.
- **Supabase Postgres.** One real backend for reports, leads, rate-limit counters and the budget ledger, with atomic database-side operations. Service-role credentials stay server-side.
- **Vitest.** Fast, TypeScript-native tests for the engine and validators.
- **Vercel.** Zero-config Next.js hosting.

## How LLM cost and latency are bounded

*Limits below are implemented unless marked planned.*

- Only the plain-English intake calls an LLM. Cost maths and recommendations never do.
- Maximum input length (1,500 characters) enforced server-side before any model call, with a 6,000-character cap on the raw request body checked before parsing.
- Per-IP rate limits on the intake and lead routes, with IPs hashed before use and only trusted platform headers used (the client-controlled forwarding header is ignored off Vercel). Shared counters are stored through Supabase Postgres RPCs. *Implemented in code; verify the production database and environment configuration.*
- A global daily budget ledger in Postgres. Each call reserves its worst-case cost atomically before running and is reconciled afterwards. The hard ceiling is $5 per day. When it is reached, or when the ledger is unreachable, intake returns a clear message and the manual form still works. *Implemented in code; verify the production database configuration.*
- A small, cheap model with a capped output size (4,096 tokens) and a 20 second request timeout so a slow provider cannot hold the page.
- On any failure, timeout or invalid output, the user lands in the manual form with an explanation.


## Initial-load performance

The first page visit does not need the cost engine, charts, report-sharing controls, or lead-capture result panels. `HomeFlow` therefore imports the deterministic analysis module only after the user selects **Calculate savings**, and loads `ComputedResults` as a separate client chunk after an analysis is ready. The workload form reports a pending state while the calculation module is loaded and handles a rejected import with an actionable error instead of leaving the button stuck. This keeps the initial route focused on the landing content and data-entry flow; it does not change the calculation results or remove any report functionality. Mobile Lighthouse must still be measured against the deployed build after this change.

## What would change at 10,000 reports a day

The average load (about 0.12 requests a second) is small. The real pressures would be:

- **LLM budget.** $5 a day cannot serve that volume, so intake would move to a paid tier with a larger, monitored cap, cached results for repeated descriptions and a queue for bursts.
- **Rate limiting and budget counters.** Hot Postgres rows would contend, so these would move to Redis (or an equivalent) with periodic reconciliation to the database.
- **Open Graph images and public reports.** Rendered on demand today; at scale they would be cached at the CDN or pre-generated when a report is saved.
- **Email.** Sent through a queue with retries instead of inline.
- **Database.** Indexes on public report IDs and lead timestamps, with retention rules for old reports.
- **Pricing data.** A scheduled job to re-check provider prices instead of manual updates.
