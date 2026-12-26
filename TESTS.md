# Tests

Inferrio has **129 automated tests** in 26 files, written with [Vitest](https://vitest.dev). CI runs them on every push to `main`, together with lint, the type-check and a production build. This inventory is maintained alongside the test suite; the commands below are the source of truth for the current result.

## How to run them

```bash
npm test                                        # every test, once
npx vitest run src/lib/engine                  # one folder
npx vitest run src/lib/engine/analyze.test.ts  # one file
npm run test:watch                             # re-run on change
npm run lint && npm run typecheck              # the other CI checks
```

## What the assignment asks for, and where it is met

| Requirement | Where it is met |
|---|---|
| At least 8 tests | 129 tests across 26 files |
| At least 5 on the cost engine | 36 tests across the analysis, calculation, pricing, tier and invariant suites in `src/lib/engine/` |
| One proving levers are not double counted | `never double counts` in `analyze.test.ts` (a worked example) and in `invariants.test.ts` (400 random workloads) |
| At least 2 on validating LLM output | 19 tests in `src/lib/intake/output-schema.test.ts` and `run-intake.test.ts` |

## Summary by area

| Area | Tests |
|---|---:|
| Model catalogue | 4 |
| Lead capture and email | 14 |
| Cost engine | 36 |
| Documentation matches the engine data | 4 |
| Results page | 5 |
| Landing page copy | 2 |
| Intake fallback to the manual form | 4 |
| Intake abuse protection | 13 |
| LLM output validation | 19 |
| Shared reports and privacy | 17 |
| Workload input and saved state | 10 |
| Site URL configuration | 1 |

## Every test

### `src/lib/catalog/models.test.ts`

*Model catalogue.* At least 18 models, all six provider categories, a flagship and a smallest model each, unique ids.

| # | Test |
|---:|---|
| 1 | has at least 18 models and covers all six required provider categories |
| 2 | includes a flagship and a smallest model for every provider |
| 3 | includes flagship, mid and smallest lineup positions for providers with three current API choices; documents DeepSeek's two-model API limitation |
| 4 | uses unique model ids |

### `src/lib/email/mailer.test.ts`

*Lead capture and email.* The Resend request shape, refusal handling, and the honest, escaped email content.

| # | Test |
|---:|---|
| 1 | calls Resend's API with a bearer key and the right payload |
| 2 | throws when the provider refuses, so the caller can report that nothing was sent |
| 3 | writes a short honest email with the report link, the check date and why it was sent, with markup escaped |

### `src/lib/engine/analyze.test.ts`

*Cost engine.* The optimisation pipeline: no double counting, caching priced on the new model, committed discount last, quality requirements, routing, already-efficient setups, thresholds and totals.

| # | Test |
|---:|---|
| 1 | never double counts: contributions add up exactly to the saving, and each lever acts on what the previous one left |
| 2 | prices caching on the recommended model, not the one being replaced |
| 3 | only recommends, routes to or lists models whose placement rests on a public source |
| 4 | applies the committed discount last, to what remains after every other lever |
| 5 | respects the quality requirement: frontier lines stay on tier-1 models and are never routed |
| 6 | never recommends a model rated below what the user allows, and ranks alternatives cheapest first |
| 7 | routes only the stated easy share to a cheaper tier-3 model and keeps harder requests on the current model |
| 8 | shows three quality-compliant model options even when they cost more than the current model |
| 9 | keeps the full-workload recommendation within the selected quality tier and caps easy-share routing at tier 3 |
| 10 | does not route when the current model already violates the selected quality requirement |
| 11 | says so honestly when a setup is already efficient and invents no savings beyond the committed discount |
| 12 | applies the $1,000 and $50 thresholds strictly and never invents a band in between |
| 13 | totals several workloads, with annual savings equal to twelve months |

### `src/lib/engine/cost.test.ts`

*Cost engine.* Baseline cost, caching and batch maths against hand-calculated values; unsupported levers claim no saving; verified GPT-6 Luna caching is included.

| # | Test |
|---:|---|
| 1 | computes the baseline from per-token prices (hand-checked: 40k x (3000 in + 400 out) on GPT-6.3 Astra = $1,600) |
| 2 | prices caching with the provider's real read and write prices (hand-checked) |
| 3 | claims no caching saving when caching is unsupported or the prefix is too short, while using Luna's verified cache price |
| 4 | stacks batch on cached input and cache writes where the provider publishes stacked rates |
| 5 | uses Gemini 4's 4,096-token implicit-cache threshold instead of the default threshold |
| 6 | does not claim Gemini 3.5 Flash-Lite cache savings without modelling hourly cache storage |
| 7 | claims no batch saving where batch pricing is not verified |

### `src/lib/engine/docs.test.ts`

*Documentation matches the engine data.* PRICING_SOURCES.md and MODEL_TIERS.md match the data in the code.

| # | Test |
|---:|---|
| 1 | PRICING_SOURCES.md lists every model's input and output price, source and check date |
| 2 | PRICING_SOURCES.md states every cache price the engine uses, in the write / read order the brief shows |
| 3 | documents Gemini's model-specific cache threshold and the Flash-Lite storage-cost exclusion |
| 4 | MODEL_TIERS.md covers every model with its class, evidence strength and sources |

### `src/lib/engine/invariants.test.ts`

*Cost engine.* Properties that must hold for 400 random workloads, including contributions summing to the saving and no negative lever.

| # | Test |
|---:|---|
| 1 | never double counts: the contributions always sum exactly to the total saving |
| 2 | never reports a negative lever, a negative cost, or a cost above today's |
| 3 | never lets a line that must stay frontier drop below frontier or be routed |
| 4 | scales linearly with volume: doubling requests doubles every cost |
| 5 | never gets more expensive when more traffic can wait or more of the prompt repeats |
| 6 | keeps workload totals equal to the sum of their lines |

### `src/lib/engine/pricing.test.ts`

*Cost engine.* Every catalogue model has a verified price with an https source and a check date; prices are internally sensible.

| # | Test |
|---:|---|
| 1 | has a verified price for every catalogue model and none for unknown models |
| 2 | gives every price an https source and a checked date |
| 3 | matches the rechecked official prices for Groq GPT-OSS and OpenAI GPT-6 models |
| 4 | applies the documented 4,096-token implicit-cache prefix minimum to Gemini 4 and disables incomplete Gemini 3.5 cache estimates |
| 5 | does not claim Mistral caching savings where the current standard pricing table has no cached-input price |
| 6 | keeps prices internally sensible: output costs at least input, and cache reads are cheaper than input |

### `src/lib/engine/tiers.test.ts`

*Cost engine.* Every model has a class with evidence and sources; tier ordering; only sourced placements are recommendable.

| # | Test |
|---:|---|
| 1 | classifies every catalogue model with evidence and at least one source |
| 2 | rates frontier models tier 1 everywhere and never recommends small models for agentic work |
| 3 | never rates a weaker class better than a stronger one on the same task |
| 4 | treats a placement as recommendable only when it rests on a measurement or the provider's own positioning |

### `src/lib/format.test.ts`

*Results page.* Display formatting of dollar amounts, counts and per-token rates.

| # | Test |
|---:|---|
| 1 | shows whole dollars from $100 up and cents below, so small amounts stay honest |
| 2 | formats counts and per-million-token rates |

### `src/lib/intake/client.test.ts`

*Intake fallback to the manual form.* The browser-side fallback: repaired lines on success, server messages passed through, malformed responses, network errors and timeouts.

| # | Test |
|---:|---|
| 1 | returns repaired review lines on success, dropping malformed notes |
| 2 | passes the server's user-facing message through when intake is refused |
| 3 | falls back to the manual form message for non-JSON bodies and malformed successes |
| 4 | falls back cleanly on network errors and client-side timeouts |

### `src/lib/intake/guard.test.ts`

*Intake abuse protection.* Per-IP and daily limits, fail-closed behaviour in production, IP hashing and trusted-header handling.

| # | Test |
|---:|---|
| 1 | prices a worst-case call at about a cent, so $5 allows several hundred calls and never an unbounded number |
| 2 | prices an unknown model at the most expensive Gemini rate, so a mistaken override cannot loosen the cap |
| 3 | computes the real cost from token usage in micro-dollars |
| 4 | refuses a reservation that would pass the cap and keeps a running total |
| 5 | settling to the real cost gives unused budget back |
| 6 | maps the Postgres functions' answers and throws when they cannot be read |
| 7 | allows a call, reserves the worst case, and gives the difference back once real usage is known |
| 8 | keeps the full reservation when the call's usage is unknown, such as after a timeout |
| 9 | limits each IP and tells it when to retry |
| 10 | stops everyone once the day's $5 is reserved, and starts again the next day |
| 11 | fails closed when the limiter or the ledger cannot be reached |
| 12 | switches intake off entirely when no shared limiter or ledger is configured |
| 13 | hashes IPs with a salt and only trusts platform headers |

### `src/lib/intake/output-schema.test.ts`

*LLM output validation.* Validation of the model's JSON: enums, ranges, required fields, inferred-value tagging, provider derived from model, schema and validator enums kept in sync.

| # | Test |
|---:|---|
| 1 | accepts a well-formed line and rejects wrong enums, out-of-range numbers and missing fields |
| 2 | keeps the JSON schema sent to Gemini in sync with the validation enums |
| 3 | marks inferred values and never treats unknown numbers as real |
| 4 | does not mark values the user stated explicitly |
| 5 | falls back to safe defaults, flagged, when quality or model is unknown |
| 6 | derives the provider from the model so a mismatched pair can never reach the form |

### `src/lib/intake/run-intake.test.ts`

*LLM output validation.* Parsing and rejecting model output, per-line skipping, the six-line cap, input limits, admission refusal, delimiter stripping, provider error mapping and timeouts.

| # | Test |
|---:|---|
| 1 | accepts valid JSON, including when wrapped in a code fence |
| 2 | rejects non-JSON text and structurally wrong JSON as invalid output |
| 3 | skips a bad line with a warning but keeps the good ones |
| 4 | fails when every line is invalid, and reports an empty result as no workloads |
| 5 | keeps at most six lines |
| 6 | refuses empty, oversized and non-string input before calling the model |
| 7 | does not call the model when the admission check refuses |
| 8 | returns reviewed lines on success and strips our delimiter tags from the input |
| 9 | maps provider failures to clear, user-facing error codes |
| 10 | times out a hung model call |
| 11 | treats invalid model output as a failure, not as data |
| 12 | settles the budget with the real usage after a successful call, and without it after a failure |
| 13 | never turns a good answer into an error because the budget could not be settled |

### `src/lib/landing-copy.test.ts`

*Landing page copy.* The five FAQs shown on the page are kept in sync with LANDING_COPY.md, including the two FAQs the brief requires. Fabricated social proof is intentionally omitted.

| # | Test |
|---:|---|
| 1 | shows five FAQs including the two the brief requires, word for word as written in LANDING_COPY.md |
| 2 | does not include fabricated social proof in the landing-copy document |

### `src/lib/leads/client.test.ts`

*Lead capture and email.* The browser-side lead client: server messages shown, plain fallback on any failure.

| # | Test |
|---:|---|
| 1 | returns whether an email went out and the report link on success |
| 2 | shows the server's message on refusal and a plain fallback on anything unexpected |

### `src/lib/leads/create-lead.test.ts`

*Lead capture and email.* Capturing a lead: stored then emailed, honeypot ignored, email failures never lose the lead, bad input and unknown reports rejected, per-IP limit, failing closed.

| # | Test |
|---:|---|
| 1 | stores the lead, emails the report link, and says an email went out |
| 2 | silently ignores honeypot submissions: nothing is stored or sent, and the bot is told it worked |
| 3 | keeps the lead and reports honestly when the email provider fails or is not configured |
| 4 | rejects bad input, oversized bodies and reports that do not exist, without storing anything |
| 5 | rate limits per IP and tells the user when to retry |
| 6 | fails closed when storage, the limiter or the report lookup is unavailable |

### `src/lib/leads/schema.test.ts`

*Lead capture and email.* Lead input validation: email normalisation, optional fields, length caps, rejected kinds, report ids and spend bands.

| # | Test |
|---:|---|
| 1 | normalises the email, trims optional text and drops empty optional fields |
| 2 | rejects bad emails, unknown kinds, malformed report ids and unknown spend bands |
| 3 | caps text lengths so the table cannot be stuffed |

### `src/lib/report/client.test.ts`

*Shared reports and privacy.* The share client: workload names are never sent, server messages are passed through, and failures fall back to a plain message.

| # | Test |
|---:|---|
| 1 | returns the link on success and never sends the user's workload names |
| 2 | passes the server's message through on refusal and falls back to a plain message on anything unexpected |

### `src/lib/report/create-report.test.ts`

*Shared reports and privacy.* Creating a shared report: server-side recomputation, input rejection, per-IP rate limiting, and failing closed.

| # | Test |
|---:|---|
| 1 | saves a public-safe report and returns its link, recomputing everything on the server |
| 2 | rejects unreadable, empty, oversized and invalid input without touching the store |
| 3 | rate limits per IP and tells the user when to retry |
| 4 | fails closed when sharing is not configured, the limiter breaks or the store fails |

### `src/lib/report/id.test.ts`

*Shared reports and privacy.* Report ids are unique, non-sequential, URL-safe and validated before any lookup.

| # | Test |
|---:|---|
| 1 | are 16 URL-safe characters, unique across many draws and never sequential |
| 2 | rejects anything that is not a well-formed id, including path tricks |

### `src/lib/report/public-report.test.ts`

*Shared reports and privacy.* The public allowlist: no workload name, company, email or browser id ever appears, and extra fields are rejected.

| # | Test |
|---:|---|
| 1 | never carries a workload name, company name or the browser's line id, anywhere in the stored or rendered data |
| 2 | rejects stored data that contains any field outside the allowlist, so a leak cannot be added by accident |
| 3 | keeps the models, volumes and savings the public page needs |

### `src/lib/report/store.test.ts`

*Shared reports and privacy.* Report storage and the rate limiters: round trips, only allowlisted columns written, errors surface, non-conforming rows refused.

| # | Test |
|---:|---|
| 1 | round-trips a report through the in-memory store and returns null for unknown ids |
| 2 | writes only the allowlisted columns to Supabase and reads them back through the allowlist |
| 3 | throws on database errors instead of pretending a report exists or was saved |
| 4 | refuses to return a stored row that no longer matches the allowlist |
| 5 | maps the Postgres function's answer and fails when it cannot be read |
| 6 | counts per bucket and per IP in the in-memory limiter, and frees requests after the window |

### `src/lib/report/view-model.test.ts`

*Results page.* The plain-words description of each recommended change, the waterfall steps, and the shareable headline including the honest already-efficient case.

| # | Test |
|---:|---|
| 1 | describes a model switch, a routing-only change, a lever-only change and no change in plain words |
| 2 | builds waterfall steps that only include levers that saved money and end at the optimised cost |
| 3 | states the annual saving, or says honestly that a setup is already efficient |

### `src/lib/site.test.ts`

*Shared reports and privacy.* The public site URL used in links and metadata.

| # | Test |
|---:|---|
| 1 | prefers the configured origin, then Vercel's production host, then localhost, without a trailing slash |

### `src/lib/workload/schema.test.ts`

*Workload input and saved state.* The workload schema and the repair of saved or corrupted form state.

| # | Test |
|---:|---|
| 1 | accepts a complete line and reports nothing missing |
| 2 | flags empty numeric fields on a fresh draft |
| 3 | rejects zero requests, unknown models and mismatched provider/model pairs |
| 4 | repairs corrupted or stale entries instead of throwing |
| 5 | returns an empty list for non-array input and drops duplicate ids |

### `src/lib/workload/store.test.ts`

*Workload input and saved state.* The review state: replace or append, editing clears a note, confirm and discard, reload mid-review and repair of stored notes.

| # | Test |
|---:|---|
| 1 | replaces the untouched starter line and marks the new lines as under review |
| 2 | appends to, and never overwrites, lines the user already filled in |
| 3 | clears only the edited field's note, so editing counts as confirming that value |
| 4 | confirming ends the review; discarding removes only the reviewed lines |
| 5 | survives a reload mid-review and repairs corrupted stored notes |
