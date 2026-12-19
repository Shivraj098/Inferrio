# Tests

Inferrio has **69 automated tests** in 13 files. They are written with [Vitest](https://vitest.dev) and run in CI on every push to `main`, together with lint, the type-check and a production build. This file is generated from the test files, and the count is checked whenever it is updated.

## How to run them

```bash
npm test                                  # every test, once
npx vitest run src/lib/engine            # one folder
npx vitest run src/lib/engine/analyze.test.ts   # one file
npm run test:watch                       # re-run on change
npm run lint && npm run typecheck        # the other CI checks
```

## Summary by area

| Area | Tests |
|---|---|
| Model catalogue | 3 |
| Cost engine | 28 |
| Documentation matches the engine data | 3 |
| Intake fallback to the manual form | 4 |
| Intake abuse protection | 4 |
| LLM output validation | 17 |
| Workload input and saved state | 10 |

The assignment asks for at least 8 tests, with at least 5 on the cost engine (including one that proves levers are not double counted) and at least 2 on validating LLM output. The cost engine has 28 tests, the no-double-counting proofs are `never double counts` in `analyze.test.ts` and `never double counts: the contributions always sum exactly to the total saving` in `invariants.test.ts`, and LLM output validation has 17 tests.

## Every test

### `src/lib/catalog/models.test.ts`

*Model catalogue.* At least 18 models, all six provider categories, a flagship and a smallest model each, unique ids.

| # | Test |
|---|---|
| 1 | has at least 18 models and covers all six required provider categories |
| 2 | includes a flagship and a smallest model for every provider |
| 3 | uses unique model ids |

### `src/lib/engine/analyze.test.ts`

*Cost engine.* The optimisation pipeline: no double counting, caching priced on the new model, committed discount last, quality requirements, routing, already-efficient setups, thresholds and totals.

| # | Test |
|---|---|
| 1 | never double counts: contributions add up exactly to the saving, and each lever acts on what the previous one left |
| 2 | prices caching on the recommended model, not the one being replaced |
| 3 | only recommends, routes to or lists models whose placement rests on a public source |
| 4 | applies the committed discount last, to what remains after every other lever |
| 5 | respects the quality requirement: frontier lines stay on tier-1 models and are never routed |
| 6 | never recommends a model rated below what the user allows, and ranks alternatives cheapest first |
| 7 | routes only a stated easy share to a smaller model when that is cheaper, and explains the split |
| 8 | says so honestly when a setup is already efficient and invents no savings beyond the committed discount |
| 9 | applies the $1,000 and $50 thresholds strictly and never invents a band in between |
| 10 | totals several workloads, with annual savings equal to twelve months |

### `src/lib/engine/cost.test.ts`

*Cost engine.* Baseline cost, caching and batch maths against hand-calculated values; unsupported levers claim no saving.

| # | Test |
|---|---|
| 1 | computes the baseline from per-token prices (hand-checked: 40k x (3000 in + 400 out) on GPT-6.3 Astra = $1,600) |
| 2 | prices caching with the provider's real read and write prices (hand-checked) |
| 3 | claims no caching saving when caching is unsupported or the prefix is too short |
| 4 | stacks batch on top of caching only where the provider allows it |
| 5 | claims no batch saving where batch pricing is not verified |

### `src/lib/engine/docs.test.ts`

*Documentation matches the engine data.* PRICING_SOURCES.md and MODEL_TIERS.md match the data in the code.

| # | Test |
|---|---|
| 1 | PRICING_SOURCES.md lists every model's input and output price, source and check date |
| 2 | PRICING_SOURCES.md states every cache price the engine uses |
| 3 | MODEL_TIERS.md covers every model with its class, evidence strength and sources |

### `src/lib/engine/invariants.test.ts`

*Cost engine.* Properties that must hold for 400 random workloads, including contributions summing to the saving and no negative lever.

| # | Test |
|---|---|
| 1 | never double counts: the contributions always sum exactly to the total saving |
| 2 | never reports a negative lever, a negative cost, or a cost above today's |
| 3 | never lets a line that must stay frontier drop below frontier or be routed |
| 4 | scales linearly with volume: doubling requests doubles every cost |
| 5 | never gets more expensive when more traffic can wait or more of the prompt repeats |
| 6 | keeps workload totals equal to the sum of their lines |

### `src/lib/engine/pricing.test.ts`

*Cost engine.* Every catalogue model has a verified price with an https source and a check date; prices are internally sensible.

| # | Test |
|---|---|
| 1 | has a verified price for every catalogue model and none for unknown models |
| 2 | gives every price an https source and a checked date |
| 3 | keeps prices internally sensible: output costs at least input, and cache reads are cheaper than input |

### `src/lib/engine/tiers.test.ts`

*Cost engine.* Every model has a class with evidence and sources; tier ordering; only sourced placements are recommendable.

| # | Test |
|---|---|
| 1 | classifies every catalogue model with evidence and at least one source |
| 2 | rates frontier models tier 1 everywhere and never recommends small models for agentic work |
| 3 | never rates a weaker class better than a stronger one on the same task |
| 4 | treats a placement as recommendable only when it rests on a measurement or the provider's own positioning |

### `src/lib/intake/client.test.ts`

*Intake fallback to the manual form.* The browser-side fallback: repaired lines on success, server messages passed through, malformed responses, network errors and timeouts.

| # | Test |
|---|---|
| 1 | returns repaired review lines on success, dropping malformed notes |
| 2 | passes the server's user-facing message through when intake is refused |
| 3 | falls back to the manual form message for non-JSON bodies and malformed successes |
| 4 | falls back cleanly on network errors and client-side timeouts |

### `src/lib/intake/guard.test.ts`

*Intake abuse protection.* Per-IP and daily limits, fail-closed behaviour in production, IP hashing and trusted-header handling.

| # | Test |
|---|---|
| 1 | limits requests per IP within a window and frees them afterwards |
| 2 | stops everyone when the daily cap is reached |
| 3 | fails closed in production until the shared limiter exists |
| 4 | hashes IPs with a salt and only trusts platform headers |

### `src/lib/intake/output-schema.test.ts`

*LLM output validation.* Validation of the model's JSON: enums, ranges, required fields, inferred-value tagging, provider derived from model, schema/validator enum sync.

| # | Test |
|---|---|
| 1 | accepts a well-formed line and rejects wrong enums, out-of-range numbers and missing fields |
| 2 | keeps the JSON schema sent to Gemini in sync with the validation enums |
| 3 | marks inferred values and never treats unknown numbers as real |
| 4 | does not mark values the user stated explicitly |
| 5 | falls back to safe defaults, flagged, when quality or model is unknown |
| 6 | derives the provider from the model so a mismatched pair can never reach the form |

### `src/lib/intake/run-intake.test.ts`

*LLM output validation.* Parsing and rejecting model output, per-line skipping, the six-line cap, input limits, admission refusal, delimiter stripping, provider error mapping and timeouts.

| # | Test |
|---|---|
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

### `src/lib/workload/schema.test.ts`

*Workload input and saved state.* The workload schema and the repair of saved or corrupted form state.

| # | Test |
|---|---|
| 1 | accepts a complete line and reports nothing missing |
| 2 | flags empty numeric fields on a fresh draft |
| 3 | rejects zero requests, unknown models and mismatched provider/model pairs |
| 4 | repairs corrupted or stale entries instead of throwing |
| 5 | returns an empty list for non-array input and drops duplicate ids |

### `src/lib/workload/store.test.ts`

*Workload input and saved state.* The review state: replace or append, editing clears a note, confirm and discard, reload mid-review and repair of stored notes.

| # | Test |
|---|---|
| 1 | replaces the untouched starter line and marks the new lines as under review |
| 2 | appends to, and never overwrites, lines the user already filled in |
| 3 | clears only the edited field's note, so editing counts as confirming that value |
| 4 | confirming ends the review; discarding removes only the reviewed lines |
| 5 | survives a reload mid-review and repairs corrupted stored notes |
