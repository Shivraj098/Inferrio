# Inferrio

Inferrio is a free web tool that shows engineers and founders what their LLM API workloads cost today and which cheaper models, prompt caching, batch pricing and routing could save them money. Describe your workloads in a form (or in plain English), and get a line-by-line savings report with a shareable link. It was built as a Round 1 assignment for Meterline, a fictional company that sells discounted committed-use LLM capacity.

**Deployed URL:** not deployed yet. This section will link the live site before submission.

> **Status (Day 3, 18 Dec 2026):** workload input with reload persistence, plain-English intake with a review step, the model catalogue (names only) and CI are built. The cost engine, results page, saved reports, lead capture and the shared abuse protection are in progress. This README is completed during the final phase.

## Screenshots and demo

Screenshots and the demo video link will be added before submission (3+ screenshots required).

## Quick start

Requirements: Node.js 22.12 or newer, npm 10 or newer.

```bash
npm install
cp .env.example .env.local   # on Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                  # http://localhost:3000
```

The manual workload form works with no configuration. To try plain-English intake locally, put a Gemini API key in `.env.local` as `GEMINI_API_KEY` (create one in Google AI Studio). Without a key, or if the AI fails, the app tells the user and the manual form keeps working. In production builds intake stays switched off until the shared rate limiter and daily budget exist, so use `npm run dev` to try it.

Quality checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### Environment variables

Copy `.env.example` to `.env.local` for local development. Real values are never committed. Variables without the `NEXT_PUBLIC_` prefix are server-only.

| Variable | Needed from | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Phase 4 | Public origin used for report links and Open Graph URLs |
| `GEMINI_API_KEY` | Plain-English intake | Server-side only. Optional: without it the manual form is used |
| `GEMINI_MODEL` | Optional | Overrides the default `gemini-3.5-flash-lite` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Phase 4 | Reports, leads, rate limits and the daily LLM budget ledger (server-side only) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Phase 5 | Transactional email with the report link |
| `IP_HASH_SALT` | Phase 5 | Salt for hashing client IPs before storing rate-limit data |

### Deploy

Deployment instructions (Vercel project settings and environment variables) are added when the app is first deployed.

## Decisions

1. **One Next.js application instead of a separate backend.** The API routes, server-side Gemini calls and pages live in one deployable unit. The cost is that heavy background work would need to move out later, which is acceptable for an MVP with a few thousand reports a day at most.
2. **Postgres, not Redis, for rate limiting and the daily LLM budget.** Supabase Postgres is already needed for reports and leads, so atomic counters and a budget ledger there avoid a second service and a second set of credentials. The trade-off is more write load on the database than a dedicated cache would cause.
3. **Form state lives in the browser and is repaired on load.** Entries persist in `localStorage` so nothing is sent to a server before the user asks. Because stored data can be stale or corrupted, every restore runs through a sanitiser that falls back to safe defaults rather than crashing the form.
4. **Self-hosted font package instead of a Google Fonts request.** Bundling the typeface keeps the build independent of an external service and avoids a blocking third-party request, which helps the mobile Lighthouse score. It adds a small dependency.
5. **Hand-built form controls on native elements.** Native selects, radios and range inputs give accessibility and mobile behaviour for free and keep the JavaScript small. The trade-off is less visual polish than a component library would give out of the box.

## Tech stack

Next.js (App Router), React, TypeScript (strict), Tailwind CSS, Zod, Zustand, Vitest, GitHub Actions. Google Gemini via `@google/genai` for intake. Planned: Supabase Postgres, Resend, Recharts.
