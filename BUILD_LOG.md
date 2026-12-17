# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 0  
**Shipped today:** Nothing. I had not started the assignment yet.  
**Learned:** Brainstormed about the assignment. Learnt more about the product that I am going to build and how to   
**Stuck on:** Nothing. I had not started the assignment, so there is no work and no commit on this date.  
**Tomorrow:** Start the build on 17 December with project setup, CI and the workload form.

## Day 2 — 2026-12-17
**Hours worked:** 4  
**Shipped today:** Scaffolded a Next.js 16 + TypeScript (strict) + Tailwind 4 app with ESLint, Vitest and a GitHub Actions workflow that runs lint, type-check, tests and build on every push to main (commit e075878). Built the multi-line workload form with every required field (provider, model, requests, input and output tokens, six task types, three quality requirements, repeated-prefix share, 24-hour-wait share) that survives a page reload. Added a 21-model catalogue across the six required provider categories (names and tiers only; prices come next) and 8 automated tests covering the catalogue and the workload schema. Renamed the product from the working name SpendLens to Inferrio after a collision check. Started README, ARCHITECTURE and LANDING_COPY.  
**Learned:** Latest eslint-config-next only supports TypeScript below 6.1, so I pinned TypeScript 6 instead of the newest major. Provider model line-ups have changed a lot: OpenAI, Anthropic and Google each have new current families, and DeepSeek only has two current API models, so it cannot have separate flagship, mid and small tiers. Gemini's free tier lets Google use submitted content to improve its products, which affects what I can promise in the privacy FAQ. Saved form data in localStorage can be stale or corrupted, so restoring it needs a repair step. A headless-browser run on the production build caught a real accessibility bug (each workload card was labelled by its own name field) that lint and the type-checker had missed.  
**Stuck on:** Search results for model pricing mixed snapshots from different dates (for example two different OpenAI generations), so I took model names from each provider's official pricing page instead. Mistral Large pricing differs between the official docs and third-party sites; I will re-check it from the official page when recording prices. My first product name collided with an existing product, so I spent time checking alternatives against npm, GitHub, PyPI and web search before choosing Inferrio. I used Claude to scaffold, research and review code, and verified its output by running lint, type-check, tests, a production build and a browser reload test myself.  
**Tomorrow:** Phase 2: get a Gemini API key and verify the current free-tier model, quota and structured-output support; build the server-side plain-English intake route with schema validation and a manual-form fallback; record verified prices in PRICING_SOURCES.md and task-quality tiers in MODEL_TIERS.md; write PROMPTS.md from real test inputs. Keep contacting people for the three customer interviews.

## Assumptions and decisions

- **Six-day window.** The invitation states a 21 December 2026 deadline, so I treat the window as 16 to 21 December, with Day 1 being 16 December. I began work on 17 December, so Day 1 is recorded with 0 hours and there is no commit on that date. Commits are planned for 17, 18, 19, 20 and 21 December.
- **Product name.** The working name SpendLens collided with an existing product, so the tool is called Inferrio.
- **Gemini tier.** I will use the free tier of the Gemini API. Google may use free-tier content to improve its products, so the privacy copy will tell users not to paste secrets or personal data into the plain-English box.
- **Deployment timing.** I chose to deploy to Vercel later in the build rather than on Day 2; I will deploy once results and reports work so the public URL, social previews and Lighthouse can be checked on the real deployment.
- **Catalogue tiers.** The flagship / mid / small labels in the model catalogue describe a model's position within its own provider. They are not the task-specific quality tiers used for recommendations, which are defined and sourced separately in MODEL_TIERS.md.
- **To be decided and logged during the build.** The routing split, what counts as an already-efficient setup, and the basis on which the assumed 20% committed-capacity discount is applied.
