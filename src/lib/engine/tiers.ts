import type { TaskType } from "@/lib/workload/schema";

/**
 * Quality tiers per task type.
 *
 * A model belongs to a class (how capable it is in general). The class decides
 * its tier for each task type through TIER_MATRIX. Tier 1 is frontier quality,
 * tier 2 strong, tier 3 acceptable for simpler use, tier 4 not recommended for
 * that task. A quality requirement then sets the worst tier allowed:
 * "must stay frontier" = 1, "good enough is fine" = 2, "cheapest that works" = 3.
 *
 * The class of each model and the matrix are partly measured and partly
 * judgement. Both are documented, with sources and the strength of the
 * evidence, in MODEL_TIERS.md, which is rendered from this file.
 */
export type ModelClass = "frontier" | "strong" | "efficient" | "micro";
export type Tier = 1 | 2 | 3 | 4;
export type EvidenceBasis = "measured" | "provider-positioning" | "judgement";

export interface ModelClassEntry {
  modelId: string;
  modelClass: ModelClass;
  basis: EvidenceBasis;
  evidence: string;
  sources: string[];
}

const AA = "https://artificialanalysis.ai/leaderboards/models";
const AA_ASTRA = "https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence";
const AA_CARBON = "https://artificialanalysis.ai/articles/gemini-4-carbon-new-number-1";
const AA_NOTE = "Artificial Analysis Intelligence Index v5";
const ANTHROPIC_PRICING = "https://platform.claude.com/docs/en/about-claude/pricing";

export const MODEL_CLASSES: readonly ModelClassEntry[] = [
  { modelId: "anthropic-claude-fable-5-2", modelClass: "frontier", basis: "measured", evidence: `${AA_NOTE}: 65, the highest score in the December 2026 snapshot.`, sources: [AA_ASTRA] },
  { modelId: "openai-gpt-6-3-astra", modelClass: "frontier", basis: "measured", evidence: `${AA_NOTE}: 64, second place in the December 2026 snapshot.`, sources: [AA_ASTRA] },
  { modelId: "google-gemini-4-neon", modelClass: "frontier", basis: "measured", evidence: `${AA_NOTE}: 62.`, sources: [AA_ASTRA] },
  { modelId: "google-gemini-4-carbon", modelClass: "frontier", basis: "measured", evidence: `${AA_NOTE}: 60 on the leaderboard (59 when first published, #1 at launch).`, sources: [AA, AA_CARBON] },
  { modelId: "anthropic-claude-opus-5-5", modelClass: "frontier", basis: "measured", evidence: `${AA_NOTE}: 59, within a few points of the top.`, sources: [AA, AA_CARBON] },

  { modelId: "openai-gpt-6-2-sol", modelClass: "strong", basis: "measured", evidence: `${AA_NOTE}: 57 on the December 2026 leaderboard, below the frontier group.`, sources: ["https://www.entagl.com/blog/ai-models-december-2026-gpt-6-3-claude-fable-gemini-neon"] },
  { modelId: "openai-gpt-6-1-terra", modelClass: "strong", basis: "provider-positioning", evidence: "OpenAI describes it as a fast, efficient model for visual reasoning, computer use and writing; priced between Sol and Luna. No independent score was read.", sources: ["https://developers.openai.com/api/docs/models/gpt-6.1-terra"] },
  { modelId: "anthropic-claude-sonnet-5-5", modelClass: "strong", basis: "provider-positioning", evidence: "Anthropic positions it as the high-performance model for coding and agents, below Opus. No independent score was read.", sources: ["https://claude.com/api"] },
  { modelId: "google-gemini-4-hydrogen", modelClass: "strong", basis: "provider-positioning", evidence: "Google positions it as cutting-edge intelligence with speed and efficiency for everyday coding and agentic work, below Neon. No independent score was read.", sources: ["https://aistudio.google.com/docs/pricing"] },
  { modelId: "mistral-ministral-3-14b", modelClass: "efficient", basis: "provider-positioning", evidence: "Mistral positions Ministral 3 14B as an edge-focused model; it is treated conservatively as efficient rather than frontier general-purpose quality.", sources: ["https://docs.mistral.ai/models/model-cards/ministral-3-14b-25-12"] },
  { modelId: "mistral-large-4", modelClass: "strong", basis: "judgement", evidence: "Mistral lists it as its flagship generalist model, but no independent score was read; placed in the strong class on its flagship status and price.", sources: ["https://docs.mistral.ai/inference/pricing"] },

  { modelId: "openai-gpt-6-luna", modelClass: "efficient", basis: "measured", evidence: `OpenAI calls it its most efficient model for focused, high-volume tasks. ${AA_NOTE}: 21 (high effort), far below the frontier group.`, sources: ["https://developers.openai.com/api/docs/models/gpt-6-luna", AA] },
  { modelId: "google-gemini-3-5-flash-lite", modelClass: "efficient", basis: "provider-positioning", evidence: "Google describes it as cost-efficient, optimised for high-volume agentic tasks, translation and simple data processing.", sources: ["https://aistudio.google.com/docs/pricing"] },
  { modelId: "anthropic-claude-haiku-5-5", modelClass: "efficient", basis: "judgement", evidence: "The smallest Claude tier and priced like the other efficient models; no independent score or positioning text was read.", sources: [ANTHROPIC_PRICING] },
  { modelId: "mistral-small-4", modelClass: "efficient", basis: "judgement", evidence: "Mistral describes Small 4 as a hybrid instruct-and-reasoning multimodal model; no independent task-specific score was read, so it is not recommended automatically.", sources: ["https://docs.mistral.ai/models/mistral-small-4-0-26-03"] },
  { modelId: "deepseek-v4-pro", modelClass: "efficient", basis: "measured", evidence: `${AA_NOTE}: 23 at maximum effort, in the same range as the efficient models and well below the frontier group, despite the "Pro" name.`, sources: [AA] },
  { modelId: "deepseek-flash", modelClass: "efficient", basis: "provider-positioning", evidence: "The current V4.1 Flash-1214 release reports improved agentic capability and publishes coding/agent benchmark results; the class remains conservative for general-purpose recommendations.", sources: ["https://api-docs.deepseek.com/updates/", "https://api-docs.deepseek.com/news/news261214/"] },
  { modelId: "groq-gpt-oss-120b", modelClass: "efficient", basis: "judgement", evidence: "An open-weight model of about 120B parameters served by Groq; no independent score was read.", sources: ["https://console.groq.com/docs/models"] },
  { modelId: "groq-qwen3-8-27b", modelClass: "efficient", basis: "judgement", evidence: "A 27B open-weight model that Groq serves as a preview; no independent score was read.", sources: ["https://console.groq.com/docs/models"] },

  { modelId: "mistral-ministral-3-3b", modelClass: "micro", basis: "provider-positioning", evidence: "Mistral positions the Ministral 3 family as lightweight, edge-class models; the 3B is its smallest.", sources: ["https://mistral.ai/pricing/api/"] },
  { modelId: "groq-gpt-oss-20b", modelClass: "micro", basis: "judgement", evidence: "An open-weight model of about 20B parameters, the smaller of Groq's two GPT-OSS models; no independent score was read.", sources: ["https://console.groq.com/docs/models"] },
];

/**
 * Judgement: how each class performs on each task type. Frontier and strong
 * models are rated the same on every task; the efficient and micro classes
 * lose ground on open-ended work (code, retrieval answers, multi-step agents)
 * and hold up on bounded work (classification, extraction, summarisation),
 * which matches how Google and OpenAI describe their small models.
 */
export const TIER_MATRIX: Record<ModelClass, Record<TaskType, Tier>> = {
  frontier: { chat: 1, classification_extraction: 1, summarisation: 1, code_generation: 1, rag_qa: 1, agentic: 1 },
  strong: { chat: 2, classification_extraction: 2, summarisation: 2, code_generation: 2, rag_qa: 2, agentic: 2 },
  efficient: { chat: 3, classification_extraction: 2, summarisation: 2, code_generation: 3, rag_qa: 3, agentic: 4 },
  micro: { chat: 4, classification_extraction: 3, summarisation: 3, code_generation: 4, rag_qa: 4, agentic: 4 },
};

const CLASS_BY_MODEL = new Map(MODEL_CLASSES.map((c) => [c.modelId, c.modelClass]));

export function classOf(modelId: string): ModelClass {
  const modelClass = CLASS_BY_MODEL.get(modelId);
  if (!modelClass) throw new Error(`No quality class for model: ${modelId}`);
  return modelClass;
}

const BASIS_BY_MODEL = new Map(MODEL_CLASSES.map((c) => [c.modelId, c.basis]));

/**
 * A model may be recommended only when its placement rests on a public source
 * (a measured score or the provider's own positioning). Placements that are
 * judgement alone are still used to describe a model the user already runs,
 * but never to suggest it to someone else.
 */
export function isRecommendable(modelId: string): boolean {
  const basis = BASIS_BY_MODEL.get(modelId);
  return basis === "measured" || basis === "provider-positioning";
}

export function tierOf(modelId: string, task: TaskType): Tier {
  return TIER_MATRIX[classOf(modelId)][task];
}

export const TIER_LABELS: Record<Tier, string> = {
  1: "Frontier",
  2: "Strong",
  3: "Capable for simpler use",
  4: "Not recommended for this task",
};
