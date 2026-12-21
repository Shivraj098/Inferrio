import type { TaskType } from "@/lib/workload/schema";

/**
 * Every modelling assumption the engine makes, in one place. Each one is
 * explained to the user on the results page and in the project docs.
 */

/**
 * Share of repeated-prefix tokens served from cache rather than written. The
 * first request in each cache lifetime pays the write price; with steady
 * traffic most of the rest read from cache. 90% is a deliberately cautious
 * figure for busy workloads.
 */
export const CACHE_HIT_RATE = 0.9;

/**
 * Default prefix threshold used when the catalogue has no model-specific
 * override. It follows the documented OpenAI minimum; known provider-specific
 * thresholds are set on their pricing records (for example, Gemini 4: 4,096).
 */
export const MIN_CACHEABLE_PREFIX_TOKENS = 1_024;

/** Meterline's committed-capacity discount: a flat 20% off list price. This is an assumption from the assignment brief, not a real offer. */
export const COMMITTED_DISCOUNT = 0.2;

/**
 * Routing-only quality allowance for the assumed easy request share.
 * Tier 3 means "capable for simpler use"; tier 4 is never routed. This is a
 * modelling assumption, disclosed in each routed result, not a quality claim.
 */
export const ROUTING_MAX_TIER = 3;

/**
 * Share of requests assumed "easy" enough for the smallest suitable model when
 * routing. Judgement, not measurement: simple, well-bounded tasks have a larger
 * easy share than open-ended ones. Routing is never applied to workloads that
 * must stay frontier.
 */
export const EASY_SHARE_BY_TASK: Record<TaskType, number> = {
  classification_extraction: 0.6,
  summarisation: 0.4,
  chat: 0.4,
  rag_qa: 0.3,
  code_generation: 0.2,
  agentic: 0.1,
};

/** Monthly savings strictly above this surface the Meterline call-to-action. */
export const HIGH_SAVINGS_THRESHOLD_USD = 1_000;
/** Monthly savings strictly below this are reported honestly as small. */
export const LOW_SAVINGS_THRESHOLD_USD = 50;
