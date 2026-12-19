# Pricing Sources

Every price used by the cost engine appears here with its official source and the date it was checked. Prices are USD per 1M tokens, Standard processing. This file is rendered from `src/lib/engine/pricing.ts`, and a test fails if the two disagree. A price that is not listed here is not used in any calculation.

All prices were checked on **2026-12-18** from the provider pages linked on each line. Where a price is missing, ambiguous or in conflict, the engine claims no saving from it and the line says so.

## How the engine uses these prices

- **Cache hit rate:** 90% of repeated-prefix tokens are read from cache; the rest pay the write price (or the normal input price where the provider has no separate write charge).
- **Minimum cacheable prefix:** 1,024 tokens, the minimum OpenAI documents. Other providers may require more, which would make a short prefix's caching saving slightly smaller than shown.
- **Cache-write retention:** write prices are for the shortest retention each provider offers (30 minutes for OpenAI, 5 minutes for Anthropic), which suits steady traffic.
- **Batch:** the discount applies to the share of requests that can wait up to 24 hours. It is stacked on cached prices only where the provider says it stacks; otherwise an eligible request takes whichever of batch or caching is cheaper, never both.
- **Context length:** the engine uses short-context rates. OpenAI charges more above 272,000 input tokens and Anthropic's Haiku charges more above 100,000, which are not modelled.
- **DeepSeek:** peak-hour rates are used (01:00-04:00 and 06:00-10:00 UTC, Monday to Friday). Off-peak is half the price.
- **Meterline committed capacity:** a flat 20% off list price, applied last. This is an assumption from the assignment brief, not a provider price or a real offer.

## Known upcoming changes

- Gemini 4 cache writes cost 1.25x the input rate from 2027-01-12; the engine does not apply this yet.
- Gemini 4 Carbon and Neon pricing doubled on 2026-12-01 after an introductory period; the current prices below are the post-change prices.

## OpenAI

- GPT-6.3 Astra (`openai-gpt-6-3-astra`): input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
  - Prompt caching: read $0.40 / write $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
  - Note: Requests above 272,000 input tokens are billed at higher rates; not modelled.
- GPT-6.2 Sol (`openai-gpt-6-2-sol`): input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
  - Prompt caching: read $0.10 / write $2.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
  - Note: Batch rate for this exact model was not read on its own row; the 50% rate is stated for the GPT-6 family. Requests above 272,000 input tokens cost more.
- GPT-6.1 Terra (`openai-gpt-6-1-terra`): input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.1-terra — checked 2026-12-18
  - Prompt caching: read $0.05 / write $1.25 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.1-terra — checked 2026-12-18
  - Batch: 50% below Standard; not stacked with caching — https://developers.openai.com/api/docs/models/gpt-6.1-terra — checked 2026-12-18
  - Note: Batch and Flex are 50% below Standard. Whether the batch discount also halves cached input was not stated, so the engine does not stack them.
- GPT-6 Luna (`openai-gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6-luna — checked 2026-12-18
  - Prompt caching: not used (no verified cache price) — https://developers.openai.com/api/docs/models/gpt-6-luna — checked 2026-12-18
  - Batch: 50% below Standard; not stacked with caching — https://developers.openai.com/api/docs/models/gpt-6-luna — checked 2026-12-18
  - Note: A cached-input price for this model was not shown on its page, so no caching saving is claimed.

## Anthropic

- Claude Fable 5.2 (`anthropic-claude-fable-5-2`): input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Prompt caching: read $0.20 / write $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Note: Cache hit is 0.025x base input per Anthropic. The 5-minute write price is taken from the Mythos 5.2 row, which shares Fable 5.2's rate card.
- Claude Opus 5.5 (`anthropic-claude-opus-5-5`): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Prompt caching: read $0.20 / write $5.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Sonnet 5.5 (`anthropic-claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Prompt caching: read $0.10 / write $2.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Claude Haiku 5.5 (`anthropic-claude-haiku-5-5`): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Prompt caching: read $0.01 / write $0.125 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
  - Note: Prompts above 100K tokens are priced higher; not modelled.

## Google (Gemini)

- Gemini 4 Carbon (`google-gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Prompt caching: read $0.20 / write no separate write charge per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Note: Cache writes on Gemini 4 models cost 1.25x input from 2027-01-12; not yet applied.
- Gemini 4 Neon (`google-gemini-4-neon`): input $3.00 / output $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Prompt caching: read $0.15 / write no separate write charge per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Note: Cache writes on Gemini 4 models cost 1.25x input from 2027-01-12; not yet applied.
- Gemini 4 Hydrogen (`google-gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Prompt caching: read $0.075 / write no separate write charge per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Note: Cache writes on Gemini 4 models cost 1.25x input from 2027-01-12; not yet applied. Paid-tier prices; the free tier exists but uses content to improve Google products.
- Gemini 3.5 Flash-Lite (`google-gemini-3-5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Prompt caching: read $0.03 / write no separate write charge per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Batch: 50% below Standard; also applies to cached input — https://aistudio.google.com/docs/pricing — checked 2026-12-18
  - Note: Explicit caching also charges storage ($1.00 per 1M tokens per hour); not modelled.

## Mistral

- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
  - Prompt caching: read $0.07 / write no separate write charge per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
  - Note: Mistral's own docs disagree: another page variant lists $1.36 / $4.18. The main pricing page value is used.
- Mistral Medium 3.5 (`mistral-medium-3-5`): input $1.50 / output $7.50 per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-18
  - Prompt caching: read $0.15 / write no separate write charge per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
- Mistral Small 4 (`mistral-small-4`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
  - Prompt caching: read $0.015 / write no separate write charge per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
- Ministral 3 3B (`mistral-ministral-3-3b`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-18
  - Prompt caching: read $0.01 / write no separate write charge per 1M tokens — https://docs.mistral.ai/models/pricing — checked 2026-12-18
  - Batch: not used (no verified batch pricing)

## DeepSeek

- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
  - Prompt caching: read $0.044 / write no separate write charge per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
  - Note: Peak rate. Off-peak is half: $0.66 / $1.98, cache hit $0.022.
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
  - Prompt caching: read $0.006 / write no separate write charge per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
  - Note: Peak rate. Off-peak is half: $0.15 / $0.60, cache hit $0.003.

## Groq (open-weight models)

- Qwen 3.8 27B (Groq) (`groq-qwen3-8-27b`): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
  - Prompt caching: not used (no verified cache price) — https://console.groq.com/docs/models — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
  - Note: Preview model. Prompt caching is not offered for it.
- GPT-OSS 120B (Groq) (`groq-gpt-oss-120b`): input $0.15 / output $0.60 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
  - Prompt caching: read $0.075 / write no separate write charge per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
  - Note: Cached-input price from Groq's prompt-caching announcement (https://groq.com/blog/gpt-oss-improvements-prompt-caching-and-lower-pricing).
- GPT-OSS 20B (Groq) (`groq-gpt-oss-20b`): input $0.075 / output $0.30 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
  - Prompt caching: read $0.0375 / write no separate write charge per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
  - Batch: not used (no verified batch pricing)
  - Note: Cached-input price from Groq's prompt-caching announcement (https://groq.com/blog/gpt-oss-improvements-prompt-caching-and-lower-pricing).

## Judgement calls in this file

- Mistral Large 4: Mistral's documentation shows two different prices. The main pricing page value ($0.70 / $2.10) is used; the other ($1.36 / $4.18) is not.
- OpenAI GPT-6 Luna and Groq Qwen 3.8 27B have no cache price the engine can use, so no caching saving is claimed for them.
- Groq documents a batch discount, but its official batch page was not opened, so none is claimed.
- Anthropic Claude Fable 5.2's 5-minute cache-write price is taken from the Mythos 5.2 row of the same rate card.
