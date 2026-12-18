# Pricing Sources

Every price used by the cost engine must appear here with its official source and the date it was checked. A price that is not listed as verified below is not used in any calculation.

> **Status (Day 3):** only the OpenAI entries below are verified so far. The remaining providers are verified, and the engine's price table is built from this file, in the cost-engine phase. Model names in the catalogue are verified; their prices are not yet.

## OpenAI

Standard processing, short context (requests up to 272,000 input tokens). Above 272,000 input tokens OpenAI charges higher rates for the whole request; the engine does not model those, and the results page will say so.

- gpt-6.3-astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching, gpt-6.3-astra: cached input (read) $0.40 / cache write $10.00 (30 minutes) or $20.00 (12 hours) per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching, gpt-6.2-sol: cached input (read) $0.10 / cache write $2.50 (30 minutes) or $5.00 (12 hours) per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch API, gpt-6.3-astra: half the Standard rate — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-17

## Not yet verified (not used by the engine until added)

- OpenAI: gpt-6.1-terra, gpt-6-luna (prices, cache and batch terms); batch terms for gpt-6.2-sol
- Anthropic: Claude Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5 (prices, prompt-caching write/read, batch)
- Google Gemini: Gemini 4 Carbon, 4 Neon, 4 Hydrogen, 3.5 Flash-Lite (prices, context caching, batch)
- Mistral: Large 4, Medium 3.5, Small 4, Ministral 3 3B (prices). The official docs and third-party sites disagreed on Mistral Large pricing, so only the official page will be used.
- DeepSeek: V4 Pro, V4.1 Flash (prices, cache-hit price, any peak and off-peak pricing)
- Groq: Qwen 3.8 27B, GPT-OSS 120B, GPT-OSS 20B (prices; whether prompt caching or batch apply)

## Assumption for the engine (not a provider price)

- Meterline committed capacity: a flat 20% discount off list price. This is an assumption stated in the assignment brief, not a real offer.
