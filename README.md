# Inferrio

**A transparent LLM workload cost optimizer for engineers and product teams.**

Inferrio turns model usage assumptions into a deterministic monthly cost analysis. Define workloads manually or describe them in plain English, review extracted assumptions, and compare cost-reduction strategies across model selection, routing, caching, batch processing, and committed-capacity pricing.

**Live application:** https://inferrio.vercel.app  
**Repository:** https://github.com/Shivraj098/Inferrio

## Product overview

LLM API spend is difficult to reason about when workloads use different models, token volumes, quality requirements, and request patterns. Inferrio makes those assumptions explicit and shows how optimization decisions affect the remaining workload cost.

The AI intake flow is an input convenience, not the calculation authority: extracted values are validated and reviewed before analysis. Cost calculations are performed by deterministic TypeScript logic.

## Capabilities

- **Workload modelling:** define multiple workloads and their token, request, model, and quality assumptions.
- **Plain-language intake:** use Gemini structured output to extract a draft workload, with schema validation and a manual-entry fallback.
- **Deterministic optimization:** evaluate model downgrade, routing, prompt caching, batch pricing, and a 20% committed-capacity discount without counting savings twice.
- **Explainable results:** inspect per-workload costs, optimization contributions, alternatives, and report threshold branches.
- **Shareable reports:** persist reports and expose a public report view with Open Graph metadata.
- **Lead capture:** collect contact details and send report links through Resend when production configuration is present.
- **Abuse controls:** use shared database-backed rate limits and a daily model budget ledger for the AI intake path.

> The repository documents the six MVP flows as implemented. Live third-party delivery still depends on production Supabase, Gemini, and Resend configuration; deployment should be re-verified before relying on every external path.

## Architecture

Inferrio is a single Next.js application. Browser-side workload state is separated from server-side integrations, and the pricing/optimization engine does not call an LLM.

```mermaid
flowchart TD
  U[Browser] --> F[Manual workload form]
  U --> I[Plain-language intake API]
  I --> G[Rate limit and daily budget guards]
  G --> M[Gemini structured extraction]
  M --> Z[Zod validation]
  Z --> R[User review and correction]
  R --> F
  F --> E[Deterministic cost engine]
  C[Model pricing and quality catalogue] --> E
  E --> V[Results and alternatives]
  V --> D[(Supabase Postgres)]
  D --> S[Public shareable report]
  V --> X[Resend email delivery]
```

### Important engineering decisions

- **Deterministic maths, AI-assisted input.** LLM output is treated as untrusted input. It is parsed against a Zod schema, surfaced for review, and never used as the cost calculation engine.
- **Sequential savings attribution.** Each optimization lever is measured against the cost remaining after the previous lever, preventing overlapping savings from being added twice.
- **Database-backed shared controls.** Supabase Postgres stores reports and leads and supports shared rate-limit and daily-budget accounting, avoiding an additional Redis dependency for this MVP.
- **Manual fallback.** A missing or unavailable model integration does not block a user from entering workloads and running the deterministic analysis.
- **Privacy-conscious public reports.** The public report view uses an allowlisted subset of report fields rather than exposing contact information.

## Technology

| Area | Technologies |
|---|---|
| Application | Next.js App Router, React, TypeScript |
| UI and state | Tailwind CSS, Zustand |
| Validation | Zod |
| AI intake | Google Gemini via `@google/genai` |
| Persistence and abuse controls | Supabase Postgres |
| Email | Resend |
| Testing | Vitest |
| Quality and CI | ESLint, TypeScript, GitHub Actions |

## Getting started

### Requirements

- Node.js 22.12 or newer
- npm 10 or newer

### Install and run

```bash
git clone https://github.com/Shivraj098/Inferrio.git
cd Inferrio
npm ci
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, create the environment file with:

```powershell
Copy-Item .env.example .env.local
```

Open http://localhost:3000.

The manual workload workflow can be used without external credentials. Configure `GEMINI_API_KEY` to enable plain-language intake locally. Configure the Supabase and Resend variables to exercise persistence, shared abuse controls, and email delivery.

### Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public origin used for report and Open Graph URLs |
| `GEMINI_API_KEY` | Server-side Gemini intake |
| `GEMINI_MODEL` | Optional model override |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service key |
| `RESEND_API_KEY` | Server-side email delivery |
| `EMAIL_FROM` | Verified sender identity |
| `IP_HASH_SALT` | Salt for hashing client IP identifiers |

Never expose service-role keys or email credentials through client-side environment variables.

### Database setup

Apply the SQL migrations in `supabase/migrations/` to the configured Supabase project. Configure the matching environment variables before testing report persistence and shared abuse controls.

### Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The test suite includes cost-engine invariants, intake validation and fallback, abuse-control behavior, report privacy, and documentation/catalogue consistency. See [TESTS.md](TESTS.md) for the test inventory.

## Repository guide

```text
src/                    Next.js application and feature code
src/lib/engine/         Deterministic cost and optimization logic
src/lib/intake/         LLM extraction and schema validation
src/lib/                Shared domain, persistence, email and report utilities
supabase/migrations/    Database schema and RPC migrations
docs/screenshots/       Product screenshots used in this README
.github/workflows/      Continuous integration
ARCHITECTURE.md         System architecture and data flow
TESTS.md                Automated test inventory
MODEL_TIERS.md          Model quality-tier rationale
PRICING_SOURCES.md      Pricing source notes
```

## Deployment

The application is deployed at https://inferrio.vercel.app. Deployment requires the environment variables above and the Supabase migrations to be applied. Verify the live intake, persistence, report-sharing, and email flows against the configured production services before treating those paths as operational.

## Scope and limitations

Inferrio is an estimation tool, not a billing reconciliation system. Results depend on the entered workload assumptions, pricing catalogue, and documented optimization assumptions. Review provider pricing and model suitability before using estimates for purchasing decisions.

## License

No license file is currently present in this repository. All rights are reserved unless a license is added.
