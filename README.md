# Inferrio

Inferrio is a free web tool that shows engineers and founders what their LLM API workloads cost today and which cheaper models, prompt caching, batch pricing and routing could save them money. Describe your workloads in a form (or in plain English), and get a line-by-line savings report with a shareable link. It was built as a Round 1 assignment for Meterline, a fictional company that sells discounted committed-use LLM capacity.

**Deployed URL:** https://inferrio.vercel.app

> **Implementation status (21 Dec 2026):** the six MVP flows are implemented in the source: workload input and persistence, Gemini intake with review/fallback, deterministic optimization, results, lead capture/email, and public shareable reports. Production credentials and third-party delivery paths must still be verified in the deployed environment; this repository status is not a claim that every external integration has been live-tested.

## Screenshots and demo

The assignment requires at least three screenshots and a public demo video link. Add genuine captures from the deployed application before submission:

- `docs/screenshots/01-landing-and-workload.png` — landing page and workload input.
- `docs/screenshots/02-analysis-results.png` — completed analysis with the cost breakdown.
- `docs/screenshots/03-shareable-report.png` — public report and sharing preview.

**Demo video:** Add the public Loom or YouTube URL here after recording the production walkthrough. These assets are submission evidence and must be captured from the actual deployed application; they are intentionally not represented by mock images or placeholder URLs.

## Quick start

Requirements: Node.js 22.12 or newer, npm 10 or newer.

```bash
npm install
cp .env.example .env.local   # on Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                  # http://localhost:3000
```

The manual workload form works with no configuration. The landing page defers loading the cost engine until the user requests an analysis and loads the results/report interface only when a report is ready. To try plain-English intake locally, put a Gemini API key in `.env.local` as `GEMINI_API_KEY` (create one in Google AI Studio). Without a key, or if the AI fails, the app tells the user and the manual form keeps working. In production, intake is enabled only when the shared Postgres rate limiter and daily budget ledger are configured; otherwise it fails closed and the manual form remains available.

Quality checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs every automated test, including the cost-engine invariants and a check that `PRICING_SOURCES.md` and `MODEL_TIERS.md` match the data in the code. See `TESTS.md` for the full list.

### Environment variables

Copy `.env.example` to `.env.local` for local development. Real values are never committed. Variables without the `NEXT_PUBLIC_` prefix are server-only.

| Variable | Used for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Report links and Open Graph URLs | Public origin of the deployed site |
| `GEMINI_API_KEY` | Plain-English intake | Server-side only. Optional: without it the manual form is used |
| `GEMINI_MODEL` | Optional | Overrides the default `gemini-3.5-flash-lite` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Reports, leads, rate limits and the daily LLM budget ledger | Server-side only; required for production persistence and shared abuse controls |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email with the report link | Server-side only; required for production email delivery |
| `IP_HASH_SALT` | Hashing client IPs before they are used for rate limiting | Any long random string |

### Deploy

The production deployment is hosted on Vercel at https://inferrio.vercel.app. Configure the environment variables above in the Vercel project settings, apply the Supabase migrations in `supabase/migrations/`, and redeploy after changing server-side values. A production deployment should be considered ready only after the live Gemini, report, lead-email and public-share flows have been exercised.

## Decisions

1. **One Next.js application instead of a separate backend.** The API routes, server-side Gemini calls and pages live in one deployable unit. The cost is that heavy background work would need to move out later, which is acceptable for an MVP with a few thousand reports a day at most.
2. **Postgres, not Redis, for rate limiting and the daily LLM budget.** Supabase Postgres is already needed for reports and leads, so atomic counters and a budget ledger there avoid a second service and a second set of credentials. The trade-off is more write load on the database than a dedicated cache would cause.
3. **Form state lives in the browser and is repaired on load.** Entries persist in `localStorage` so nothing is sent to a server before the user asks. Because stored data can be stale or corrupted, every restore runs through a sanitiser that falls back to safe defaults rather than crashing the form.
4. **Only recommend models whose quality placement has a public source.** The engine could suggest any cheap model, but a saving built on a guess about quality is not defensible. Each model's tier rests on a benchmark score or the provider's own documentation, and placements that are judgement alone are never recommended. The trade-off is a shorter list of suggestions for providers with less public evidence.
5. **Hand-built form controls on native elements.** Native selects, radios and range inputs give accessibility and mobile behaviour for free and keep the JavaScript small. The trade-off is less visual polish than a component library would give out of the box.

## Tech stack

Next.js (App Router), React, TypeScript (strict), Tailwind CSS, Zod, Zustand, Supabase Postgres, Resend, Google Gemini via `@google/genai`, Vitest and GitHub Actions. Results visualizations are rendered by the application components.
