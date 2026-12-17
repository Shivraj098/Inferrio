# Architecture

Inferrio is a single Next.js application (a modular monolith). The browser holds the form; server routes handle the LLM, the database and email; the cost engine is plain deterministic TypeScript with no AI in the maths.

> **Status (end of Day 2):** the form, persisted store, workload schema, model catalogue (identities only) and CI exist. Everything else below is the agreed design and is marked *planned* until built. This document is updated at the end of each phase.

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

1. **Input.** The visitor either fills the manual form or types a description such as "a support bot on a flagship model, 40k chats a month, plus a nightly job that tags 200k tickets". The manual form always works, with or without AI. *Manual form built; intake planned (Phase 2).*
2. **Guards.** The intake route checks the maximum input length, the per-IP rate limit and the global daily budget before any model call. If the budget mechanism is unavailable, intake fails closed and the user is sent to the manual form. *Planned (Phases 2 and 5).*
3. **Extraction.** The server asks Gemini for structured JSON describing workload lines. *Planned (Phase 2).*
4. **Validation.** The response is parsed and validated against the same Zod schema the manual form uses. Anything invalid is rejected, never patched silently. Fields the model guessed are flagged as inferred. *Schema built; intake validation planned.*
5. **Review.** The user sees every extracted field, edits it and confirms. No cost is calculated before this step. *Planned (Phase 2).*
6. **Calculation.** The deterministic engine computes current cost, then applies levers in a fixed order (model downgrade, then caching, batch and routing on what remains, then the assumed 20% committed discount), so savings are never double-counted. The order and reasons are shown to the user. *Planned (Phase 3).*
7. **Results.** Headline numbers, per-line breakdown, top three options, a lever chart, and the over-$1,000 / under-$50 branches. *Planned (Phase 4).*
8. **Save and share.** The report is stored with an unguessable identifier. The public page and Open Graph image are generated from an allowlisted subset of fields only; email and company name are never included. Email capture happens after results. *Planned (Phases 4 and 5).*

## Why this stack

- **Next.js + TypeScript (strict).** One deployable unit gives pages, API routes and dynamic Open Graph images without a second service. Strict types and Zod keep the form, the LLM output and the cost engine on one shared schema.
- **Tailwind with hand-built components.** Small CSS and JS payload for the mobile Lighthouse targets, and no prebuilt dashboard templates.
- **Gemini for intake.** The free tier fits the assignment budget, and structured output is supported. The exact model is chosen and verified in Phase 2.
- **Supabase Postgres.** One real backend for reports, leads, rate-limit counters and the budget ledger, with atomic database-side operations. Service-role credentials stay server-side.
- **Vitest.** Fast, TypeScript-native tests for the engine and validators.
- **Vercel.** Zero-config Next.js hosting.

## How LLM cost and latency are bounded

*Design; concrete values are set and measured in Phases 2 and 5.*

- Only the plain-English intake calls an LLM. Cost maths and recommendations never do.
- Maximum input length enforced server-side before any model call.
- Per-IP rate limit on the intake and lead routes, with IPs hashed before storage and only trusted platform headers used.
- A global daily budget ledger in Postgres. Each call reserves its worst-case cost atomically before running and is reconciled afterwards. The hard ceiling is $5 per day. When it is reached, or when the ledger is unreachable, intake returns a clear message and the manual form still works.
- A small, cheap model with a capped output size, and a request timeout so a slow provider cannot hold the page.
- On any failure, timeout or invalid output, the user lands in the manual form with an explanation.

## What would change at 10,000 reports a day

The average load (about 0.12 requests a second) is small. The real pressures would be:

- **LLM budget.** $5 a day cannot serve that volume, so intake would move to a paid tier with a larger, monitored cap, cached results for repeated descriptions and a queue for bursts.
- **Rate limiting and budget counters.** Hot Postgres rows would contend, so these would move to Redis (or an equivalent) with periodic reconciliation to the database.
- **Open Graph images and public reports.** Rendered on demand today; at scale they would be cached at the CDN or pre-generated when a report is saved.
- **Email.** Sent through a queue with retries instead of inline.
- **Database.** Indexes on public report IDs and lead timestamps, with retention rules for old reports.
- **Pricing data.** A scheduled job to re-check provider prices instead of manual updates.
