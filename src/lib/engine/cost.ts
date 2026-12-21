import { CACHE_HIT_RATE, MIN_CACHEABLE_PREFIX_TOKENS } from "./assumptions";
import type { ModelPricing } from "./pricing";

/** Traffic sent to one model: a number of requests with a fixed shape. */
export interface Traffic {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  /** 0-100 */
  repeatedPrefixPct: number;
  /** 0-100 */
  batchEligiblePct: number;
}

export interface CostStages {
  /** List price, no levers. */
  standard: number;
  /** After prompt caching. */
  afterCache: number;
  /** After batch pricing on the eligible share. */
  afterBatch: number;
}

const PER_MILLION = 1_000_000;

export function standardCost(p: ModelPricing, t: Traffic): number {
  return (t.requests * (t.inputTokens * p.inputPerM + t.outputTokens * p.outputPerM)) / PER_MILLION;
}

/**
 * Effective price of one cached-prefix token: most are read from cache, the rest
 * pay the write price (or the normal input price when there is no write charge).
 */
export function effectivePrefixPrice(p: ModelPricing): number | null {
  if (p.cacheReadPerM === null) return null;
  const write = p.cacheWritePerM ?? p.inputPerM;
  return CACHE_HIT_RATE * p.cacheReadPerM + (1 - CACHE_HIT_RATE) * write;
}

export function cacheSaving(p: ModelPricing, t: Traffic): number {
  const effective = effectivePrefixPrice(p);
  if (effective === null || effective >= p.inputPerM) return 0;
  const prefixTokens = t.inputTokens * (t.repeatedPrefixPct / 100);
  const minimumPrefixTokens = p.minCacheablePrefixTokens ?? MIN_CACHEABLE_PREFIX_TOKENS;
  if (prefixTokens < minimumPrefixTokens) return 0;
  return (t.requests * prefixTokens * (p.inputPerM - effective)) / PER_MILLION;
}

/**
 * Levers are applied in a fixed order on the same traffic: caching first, then
 * batch pricing on the share that can wait. When a provider's batch discount
 * does not stack with caching, an eligible request takes whichever is cheaper
 * (batch without caching, or caching without batch), never both.
 */
export function costStages(p: ModelPricing, t: Traffic): CostStages {
  const standard = standardCost(p, t);
  const afterCache = standard - cacheSaving(p, t);
  if (p.batchDiscount === null || t.batchEligiblePct <= 0 || t.requests <= 0) {
    return { standard, afterCache, afterBatch: afterCache };
  }
  const share = t.batchEligiblePct / 100;
  const factor = 1 - p.batchDiscount;
  const eligible = p.batchStacksWithCache ? afterCache * factor : Math.min(standard * factor, afterCache);
  const afterBatch = share * eligible + (1 - share) * afterCache;
  return { standard, afterCache, afterBatch };
}
