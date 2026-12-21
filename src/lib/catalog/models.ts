/**
 * Model catalogue: identities only.
 *
 * Reviewed against official provider model pages on 2026-12-21.
 * Prices, cache/batch terms and per-task quality tiers live in
 * src/lib/engine/pricing.ts and tiers.ts (documented in PRICING_SOURCES.md and
 * MODEL_TIERS.md); nothing here is used for cost maths.
 *
 * `tier` is a coarse position inside the provider's own line-up
 * (flagship / mid / small). It is NOT the task-specific quality tier used for
 * recommendations.
 */

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export type ModelTier = "flagship" | "mid" | "small";

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  /** Short note shown in the UI where the provider hosts models made by others. */
  note?: string;
}

export interface ModelInfo {
  /** Stable internal slug. Not necessarily the provider's API model string. */
  id: string;
  provider: ProviderId;
  label: string;
  tier: ModelTier;
}

export const PROVIDERS: readonly ProviderInfo[] = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google (Gemini)" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq (open-weight models)", note: "Open-weight models hosted by Groq" },
];

export const MODELS: readonly ModelInfo[] = [
  // OpenAI
  { id: "openai-gpt-6-3-astra", provider: "openai", label: "GPT-6.3 Astra", tier: "flagship" },
  { id: "openai-gpt-6-2-sol", provider: "openai", label: "GPT-6.2 Sol", tier: "mid" },
  { id: "openai-gpt-6-1-terra", provider: "openai", label: "GPT-6.1 Terra", tier: "mid" },
  { id: "openai-gpt-6-luna", provider: "openai", label: "GPT-6 Luna", tier: "small" },

  // Anthropic
  { id: "anthropic-claude-fable-5-2", provider: "anthropic", label: "Claude Fable 5.2", tier: "flagship" },
  { id: "anthropic-claude-opus-5-5", provider: "anthropic", label: "Claude Opus 5.5", tier: "flagship" },
  { id: "anthropic-claude-sonnet-5-5", provider: "anthropic", label: "Claude Sonnet 5.5", tier: "mid" },
  { id: "anthropic-claude-haiku-5-5", provider: "anthropic", label: "Claude Haiku 5.5", tier: "small" },

  // Google
  { id: "google-gemini-4-carbon", provider: "google", label: "Gemini 4 Carbon", tier: "flagship" },
  { id: "google-gemini-4-neon", provider: "google", label: "Gemini 4 Neon", tier: "mid" },
  { id: "google-gemini-4-hydrogen", provider: "google", label: "Gemini 4 Hydrogen", tier: "mid" },
  { id: "google-gemini-3-5-flash-lite", provider: "google", label: "Gemini 3.5 Flash-Lite", tier: "small" },

  // Mistral: Medium 3.5 was deprecated on 2026-10-31. Use the current Ministral 3 14B model instead.
  { id: "mistral-large-4", provider: "mistral", label: "Mistral Large 4", tier: "flagship" },
  { id: "mistral-ministral-3-14b", provider: "mistral", label: "Ministral 3 14B", tier: "mid" },
  { id: "mistral-small-4", provider: "mistral", label: "Mistral Small 4", tier: "mid" },
  { id: "mistral-ministral-3-3b", provider: "mistral", label: "Ministral 3 3B", tier: "small" },

  // DeepSeek currently exposes two current API model choices; do not invent a third tier.
  { id: "deepseek-v4-pro", provider: "deepseek", label: "DeepSeek V4 Pro", tier: "flagship" },
  { id: "deepseek-flash", provider: "deepseek", label: "DeepSeek V4.1 Flash (1214)", tier: "small" },

  // Groq-hosted open-weight models
  { id: "groq-qwen3-8-27b", provider: "groq", label: "Qwen 3.8 27B (Groq)", tier: "flagship" },
  { id: "groq-gpt-oss-120b", provider: "groq", label: "GPT-OSS 120B (Groq)", tier: "mid" },
  { id: "groq-gpt-oss-20b", provider: "groq", label: "GPT-OSS 20B (Groq)", tier: "small" },
];

export function getProvider(id: ProviderId): ProviderInfo {
  const provider = PROVIDERS.find((p) => p.id === id);
  if (!provider) throw new Error(`Unknown provider: ${id}`);
  return provider;
}

export function modelsForProvider(provider: ProviderId): ModelInfo[] {
  return MODELS.filter((m) => m.provider === provider);
}

export function findModel(id: string): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}

export function defaultModelFor(provider: ProviderId): ModelInfo {
  const models = modelsForProvider(provider);
  const first = models[0];
  if (!first) throw new Error(`No models for provider: ${provider}`);
  return first;
}
