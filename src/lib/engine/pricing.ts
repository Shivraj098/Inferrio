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
  /** Provider/model-specific minimum repeated prefix, when it differs from the default assumption. */
  minCacheablePrefixTokens?: number;
  source: string;
  checked: string;
  note?: string;
}

const CHECKED = "2026-12-18";
const RECHECKED = "2026-12-21";

/** The date this catalogue snapshot was last reviewed; individual source dates remain on each entry. */
export const PRICING_CHECKED = RECHECKED;
const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ = "https://console.groq.com/docs/models";

export const PRICING: readonly ModelPricing[] = [
  // OpenAI: cache writes shown are the 30-minute retention price.
  { modelId: "openai-gpt-6-3-astra", inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.4, cacheWritePerM: 10, batchDiscount: 0.5, batchStacksWithCache: true, source: OPENAI, checked: RECHECKED, note: "Requests above 272,000 input tokens are billed at higher rates; not modelled." },
  { modelId: "openai-gpt-6-2-sol", inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5, batchStacksWithCache: true, source: OPENAI, checked: RECHECKED, note: "The published Batch table includes this model's exact rates. Requests above 272,000 input tokens cost more; long-context rates are not modelled." },
  { modelId: "openai-gpt-6-1-terra", inputPerM: 1, outputPerM: 5, cacheReadPerM: 0.05, cacheWritePerM: 1.25, batchDiscount: 0.5, batchStacksWithCache: true, source: OPENAI, checked: RECHECKED, note: "The official Batch table publishes cached-input and cache-write rates at 50% of Standard, so the batch discount stacks with caching. Requests above 272,000 input tokens use higher context pricing; not modelled." },
  { modelId: "openai-gpt-6-luna", inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5, batchStacksWithCache: true, source: OPENAI, checked: RECHECKED, note: "The official Batch table publishes cached-input and cache-write rates at 50% of Standard, so the batch discount stacks with caching. 30-minute cache writes are modelled; 12-hour writes and long-context rates above 272K tokens are not." },

  // Anthropic: cache writes shown are the 5-minute price. Haiku prices are for prompts up to 100K tokens.
  { modelId: "anthropic-claude-fable-5-2", inputPerM: 8, outputPerM: 40, cacheReadPerM: 0.2, cacheWritePerM: 10, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED, note: "Cache hit is 0.025x base input per Anthropic. The 5-minute write price is taken from the Mythos 5.2 row, which shares Fable 5.2's rate card." },
  { modelId: "anthropic-claude-opus-5-5", inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: 5, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED },
  { modelId: "anthropic-claude-sonnet-5-5", inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED },
  { modelId: "anthropic-claude-haiku-5-5", inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5, batchStacksWithCache: true, source: ANTHROPIC, checked: CHECKED, note: "Prompts above 100K tokens are priced higher; not modelled." },

  // Google: implicit caching, no write charge today (a 1.25x write charge starts 2027-01-12 on Gemini 4 models).
  { modelId: "google-gemini-4-carbon", inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, minCacheablePrefixTokens: 4_096, source: GOOGLE, checked: RECHECKED, note: "Implicit caching only; cache hits are best-effort and require a repeated prefix of at least 4,096 tokens. A 90% hit rate is an explicit engine assumption, not a provider guarantee. Cache writes become 1.25x input from 2027-01-12." },
  { modelId: "google-gemini-4-neon", inputPerM: 3, outputPerM: 15, cacheReadPerM: 0.15, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, minCacheablePrefixTokens: 4_096, source: GOOGLE, checked: RECHECKED, note: "Implicit caching only; cache hits are best-effort and require a repeated prefix of at least 4,096 tokens. A 90% hit rate is an explicit engine assumption, not a provider guarantee. Cache writes become 1.25x input from 2027-01-12." },
  { modelId: "google-gemini-4-hydrogen", inputPerM: 1.5, outputPerM: 7.5, cacheReadPerM: 0.075, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, minCacheablePrefixTokens: 4_096, source: GOOGLE, checked: RECHECKED, note: "Implicit caching only; cache hits are best-effort and require a repeated prefix of at least 4,096 tokens. A 90% hit rate is an explicit engine assumption, not a provider guarantee. Cache writes become 1.25x input from 2027-01-12. Paid-tier pricing." },
  { modelId: "google-gemini-3-5-flash-lite", inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: 0.5, batchStacksWithCache: true, source: GOOGLE, checked: RECHECKED, note: "The provider lists a $0.03 cached-input rate plus $1.00 per 1M cached tokens per hour for storage. The form does not collect cache retention duration, so the engine does not claim caching savings for this model." },

  // Mistral
  { modelId: "mistral-large-4", inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: MISTRAL, checked: CHECKED, note: "Mistral's own docs disagree: another page variant lists $1.36 / $4.18. The main pricing page value is used." },
  { modelId: "mistral-ministral-3-14b", inputPerM: 0.2, outputPerM: 0.2, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: "https://docs.mistral.ai/models/model-cards/ministral-3-14b-25-12", checked: RECHECKED, note: "Current Ministral 3 14B API model. No cached-input price is listed in the current standard pricing table." },
  { modelId: "mistral-small-4", inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: MISTRAL, checked: RECHECKED, note: "The current standard pricing table does not list a cached-input price; no caching saving is claimed." },
  { modelId: "mistral-ministral-3-3b", inputPerM: 0.1, outputPerM: 0.1, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: "https://docs.mistral.ai/inference/pricing", checked: RECHECKED, note: "The current standard pricing table does not list a cached-input price; no caching saving is claimed." },

  // DeepSeek: peak-hour rates (01:00-04:00 and 06:00-10:00 UTC, Mon-Fri); off-peak is half. Peak is used as the cautious, business-hours figure.
  { modelId: "deepseek-v4-pro", inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: DEEPSEEK, checked: CHECKED, note: "Peak rate. Off-peak is half: $0.66 / $1.98, cache hit $0.022." },
  { modelId: "deepseek-flash", inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: DEEPSEEK, checked: RECHECKED, note: "Current API alias deepseek-flash serves DeepSeek V4.1 Flash-1214. Peak rate. Off-peak is half: $0.15 / $0.60, cache hit $0.003." },

  // Groq (open-weight models). Groq documents a batch discount, but the official batch page was not opened, so none is claimed.
  { modelId: "groq-qwen3-8-27b", inputPerM: 0.8, outputPerM: 4, cacheReadPerM: null, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: GROQ, checked: CHECKED, note: "Preview model. Prompt caching is not offered for it." },
  { modelId: "groq-gpt-oss-120b", inputPerM: 0.33, outputPerM: 0.71, cacheReadPerM: 0.17, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: "https://console.groq.com/docs/model/openai/gpt-oss-120b", checked: RECHECKED, note: "Groq lists cached input at $0.17 per 1M tokens. Prompt caching has no additional write fee." },
  { modelId: "groq-gpt-oss-20b", inputPerM: 0.17, outputPerM: 0.36, cacheReadPerM: 0.09, cacheWritePerM: null, batchDiscount: null, batchStacksWithCache: false, source: "https://console.groq.com/docs/model/openai/gpt-oss-20b", checked: RECHECKED, note: "Groq lists cached input at $0.09 per 1M tokens. Prompt caching has no additional write fee." },
];

const BY_ID = new Map(PRICING.map((p) => [p.modelId, p]));

export function getPricing(modelId: string): ModelPricing {
  const pricing = BY_ID.get(modelId);
  if (!pricing) throw new Error(`No verified pricing for model: ${modelId}`);
  return pricing;
}
