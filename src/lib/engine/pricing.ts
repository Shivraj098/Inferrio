/**
 * Verified list prices, USD per 1M tokens, Standard processing, short context.
 * Every entry names its official source and the date it was checked; the same
 * data is rendered into PRICING_SOURCES.md and a test keeps the two in step.
 *
 * Conventions:
 *  - cacheReadPerM null:  prompt caching is unsupported or not verified, so no caching saving is claimed.
 *  - cacheWritePerM null: no separate write charge (writes bill at the normal input price).
 *  - batchDiscount null:  no verified batch pricing, so no batch saving is claimed.
 *  - batchStacksWithCache: the batch discount also applies to cached-input prices.
 */
export interface ModelPricing {
  modelId: string;
  inputPerM: number;
  outputPerM: number;
  cacheReadPerM: number | null;
  cacheWritePerM: number | null;
  batchDiscount: number | null;
  batchStacksWithCache: boolean;
  source: string;
  checked: string;
  note?: string;
}

const CHECKED = "2026-12-18";

/** The date the price table was last checked against the providers' pages. */
export const PRICING_CHECKED = CHECKED;
const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://aistudio.google.com/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ = "https://console.groq.com/docs/models";

export const PRICING: readonly ModelPricing[] = [
  // OpenAI: cache writes shown are the 30-minute retention price.
  { modelId: "openai-gpt-6-3-astra", inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.4, cacheWritePerM: 10, batchDiscount: 0.5, batchStacksWithCache: true, source: OPENAI, checked: CHECKED, note: "Requests above 272,000 input tokens are billed at higher rates; not modelled." },
  { modelId: "openai-gpt-6-2-sol", inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5, batchStacksWithCache: true, source: OPENAI, checked: CHECKED, note: "Batch rate for this exact model was not read on its own row; the 50% rate is stated for the GPT-6 family. Requests above 272,000 input tokens cost more." },
  { modelId: "openai-gpt-6-1-terra", inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05, cacheWritePerM: 1.25, batchDiscount: 0.5, batchStacksWithCache: false, source: "https://developers.openai.com/api/docs/models/gpt-6.1-terra", checked: CHECKED, note: "Batch and Flex are 50% below Standard. Whether the batch discount also halves cached input was not stated, so the engine does not stack them." },
  { modelId: "openai-gpt-6-luna", inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: false, source: "https://developers.openai.com/api/docs/models/gpt-6-luna", checked: CHECKED, note: "A cached-input price for this model was not shown on its page, so no caching saving is claimed." },

  // Anthropic: cache writes shown are the 5-minute price. Haiku prices are for prompts up to 100K tokens.
  { modelId: "anthropic-claude-fable-5-2", inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.2, cacheWritePerM: 10, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED, note: "Cache hit is 0.025x base input per Anthropic. The 5-minute write price is taken from the Mythos 5.2 row, which shares Fable 5.2's rate card." },
  { modelId: "anthropic-claude-opus-5-5", inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: 5, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED },
  { modelId: "anthropic-claude-sonnet-5-5", inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED },
  { modelId: "anthropic-claude-haiku-5-5", inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED, note: "Prompts above 100K tokens are priced higher; not modelled." },

  // Google: implicit caching, no write charge today (a 1.25x write charge starts 2027-01-12 on Gemini 4 models).
  { modelId: "google-gemini-4-carbon", inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, source: GOOGLE, checked: CHECKED, note: "Cache writes on Gemini 4 models cost 1.25x input from 2027-01-12; not yet applied." },
  { modelId: "google-gemini-4-neon", inputPerM: 3, outputPerM: 15, cacheReadPerM: 0.15, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, source: GOOGLE, checked: CHECKED, note: "Cache writes on Gemini 4 models cost 1.25x input from 2027-01-12; not yet applied." },
  { modelId: "google-gemini-4-hydrogen", inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.075, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, source: GOOGLE, checked: CHECKED, note: "Cache writes on Gemini 4 models cost 1.25x input from 2027-01-12; not yet applied. Paid-tier prices; the free tier exists but uses content to improve Google products." },
  { modelId: "google-gemini-3-5-flash-lite", inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: 0.03, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, source: GOOGLE, checked: CHECKED, note: "Explicit caching also charges storage ($1.00 per 1M tokens per hour); not modelled." },

  // Mistral
  { modelId: "mistral-large-4", inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: MISTRAL, checked: CHECKED, note: "Mistral's own docs disagree: another page variant lists $1.36 / $4.18. The main pricing page value is used." },
  { modelId: "mistral-medium-3-5", inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.15, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: "https://docs.mistral.ai/models/pricing", checked: CHECKED },
  { modelId: "mistral-small-4", inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.015, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: MISTRAL, checked: CHECKED },
  { modelId: "mistral-ministral-3-3b", inputPerM: 0.1, outputPerM: 0.1, cacheReadPerM: 0.01, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: "https://docs.mistral.ai/models/pricing", checked: CHECKED },

  // DeepSeek: peak-hour rates (01:00-04:00 and 06:00-10:00 UTC, Mon-Fri); off-peak is half. Peak is used as the cautious, business-hours figure.
  { modelId: "deepseek-v4-pro", inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: DEEPSEEK, checked: CHECKED, note: "Peak rate. Off-peak is half: $0.66 / $1.98, cache hit $0.022." },
  { modelId: "deepseek-flash", inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: DEEPSEEK, checked: CHECKED, note: "Peak rate. Off-peak is half: $0.15 / $0.60, cache hit $0.003." },

  // Groq (open-weight models). Groq documents a batch discount, but the official batch page was not opened, so none is claimed.
  { modelId: "groq-qwen3-8-27b", inputPerM: 0.8, outputPerM: 4, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: GROQ, checked: CHECKED, note: "Preview model. Prompt caching is not offered for it." },
  { modelId: "groq-gpt-oss-120b", inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.075, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: GROQ, checked: CHECKED, note: "Cached-input price from Groq's prompt-caching announcement (https://groq.com/blog/gpt-oss-improvements-prompt-caching-and-lower-pricing)." },
  { modelId: "groq-gpt-oss-20b", inputPerM: 0.075, outputPerM: 0.3, cacheReadPerM: 0.0375, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: GROQ, checked: CHECKED, note: "Cached-input price from Groq's prompt-caching announcement (https://groq.com/blog/gpt-oss-improvements-prompt-caching-and-lower-pricing)." },
];

const BY_ID = new Map(PRICING.map((p) => [p.modelId, p]));

export function getPricing(modelId: string): ModelPricing {
  const pricing = BY_ID.get(modelId);
  if (!pricing) throw new Error(`No verified pricing for model: ${modelId}`);
  return pricing;
}
