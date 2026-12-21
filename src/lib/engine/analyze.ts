import { MODELS, findModel } from "@/lib/catalog/models";
import { QUALITY_REQUIREMENTS, TASK_LABELS, type QualityRequirement, type ValidWorkloadLine } from "@/lib/workload/schema";
import {
  COMMITTED_DISCOUNT,
  EASY_SHARE_BY_TASK,
  HIGH_SAVINGS_THRESHOLD_USD,
  LOW_SAVINGS_THRESHOLD_USD,
  MIN_CACHEABLE_PREFIX_TOKENS,
} from "./assumptions";
import { costStages, standardCost, type Traffic } from "./cost";
import { getPricing } from "./pricing";
import { isRecommendable, tierOf, type Tier } from "./tiers";

/** Worst quality tier each requirement accepts. */
export const MAX_TIER: Record<QualityRequirement, Tier> = { frontier: 1, good_enough: 2, cheapest: 3 };

/** Money values are plain USD per month, unrounded. Round only when displaying. */
export interface Contributions {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  /** Meterline's assumed committed-capacity discount, applied last. */
  committed: number;
}

export interface Alternative {
  modelId: string;
  tier: Tier;
  inputPerM: number;
  outputPerM: number;
  /** Monthly cost after caching and batch, before the committed discount. */
  monthlyCost: number;
  tradeoff: string;
}

export interface LineAnalysis {
  lineId: string;
  name: string;
  currentModelId: string;
  recommendedModelId: string;
  /** Smaller model that takes the easy share of requests, or null when routing does not help. */
  routedModelId: string | null;
  easyShare: number;
  baseline: number;
  optimized: number;
  savings: number;
  contributions: Contributions;
  alternatives: Alternative[];
  reason: string;
  notes: string[];
}

export type Verdict = "high" | "mid" | "low";

export interface WorkloadAnalysis {
  lines: LineAnalysis[];
  baselineMonthly: number;
  optimizedMonthly: number;
  savingsMonthly: number;
  savingsAnnual: number;
  contributions: Contributions;
  /** True when no lever other than the assumed committed discount lowers any line's cost. */
  alreadyEfficient: boolean;
  verdict: Verdict;
}

const EPS = 1e-9;

function trafficOf(line: ValidWorkloadLine, share: number): Traffic {
  return {
    requests: line.requestsPerMonth * share,
    inputTokens: line.avgInputTokens,
    outputTokens: line.avgOutputTokens,
    repeatedPrefixPct: line.repeatedPrefixPct,
    batchEligiblePct: line.batchEligiblePct,
  };
}

function label(modelId: string): string {
  return findModel(modelId)?.label ?? modelId;
}

/** "about 97%" up to 98%; "over 99%" beyond, so near-total savings are never rounded up to a misleading 100%. */
function pctText(fraction: number): string {
  const pct = fraction * 100;
  return pct >= 99 ? "over 99%" : `about ${Math.max(0, Math.round(pct))}%`;
}

const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

/** Savings above $1,000 are "high"; below $50, or an already-efficient setup, are "low"; nothing is invented in between. */
export function verdictFor(savingsMonthly: number, alreadyEfficient: boolean): Verdict {
  if (savingsMonthly > HIGH_SAVINGS_THRESHOLD_USD) return "high";
  if (alreadyEfficient || savingsMonthly < LOW_SAVINGS_THRESHOLD_USD) return "low";
  return "mid";
}

/**
 * Lever order, and why:
 *  1. Model choice first, because every other price depends on which model
 *     serves the traffic: downgrade the whole line to the cheapest model that
 *     meets the quality requirement, then (if allowed) route an assumed easy
 *     share to a smaller model. These overlap on the same traffic, so they are
 *     applied in sequence on what remains, never added together.
 *  2. Prompt caching on the final traffic mix, using each model's own cache prices.
 *  3. Batch pricing on the share that can wait, after caching.
 *  4. The assumed 20% committed discount last, on what is left.
 * Each contribution is measured against the cost left by the step before it, so
 * the contributions add up exactly to the total saving.
 */
export function analyzeLine(line: ValidWorkloadLine): LineAnalysis {
  const task = line.taskType;
  const allowedTier = MAX_TIER[line.quality];
  const current = getPricing(line.modelId);
  const all = trafficOf(line, 1);
  const baseline = standardCost(current, all);
  const notes: string[] = [];
  const currentTier = tierOf(line.modelId, task);
  const currentMeetsQuality = currentTier <= allowedTier;

  // 1a. Downgrade: choose the cheapest evidence-backed model that meets the
  // quality floor and does not increase list-price spend. Keep the current
  // model as a fallback only when no cheaper quality-compliant option exists.
  const candidates = MODELS.filter((m) => {
    if (m.id === line.modelId) return currentMeetsQuality;
    return isRecommendable(m.id) && tierOf(m.id, task) <= allowedTier && standardCost(getPricing(m.id), all) <= baseline + EPS;
  })
    .map((m) => ({ id: m.id, stages: costStages(getPricing(m.id), all) }))
    .sort((a, b) => a.stages.afterBatch - b.stages.afterBatch || a.stages.standard - b.stages.standard || a.id.localeCompare(b.id));
  const best = candidates[0];
  const currentCandidate = candidates.find((c) => c.id === line.modelId);
  const recommendedId = !best
    ? line.modelId
    : !currentCandidate
      ? best.id
      : currentCandidate.stages.afterBatch - best.stages.afterBatch <= EPS
        ? line.modelId
        : best.id;

  if (!currentMeetsQuality) {
    notes.push(
      `Your current model is rated tier ${currentTier} for ${TASK_LABELS[task].toLowerCase()}, above your selected maximum tier ${allowedTier}. It is retained as the cost baseline; suitable alternatives are shown below, including options that may cost more.`,
    );
  }
  const recommended = getPricing(recommendedId);
  const recommendedStages = costStages(recommended, all);

  // 1b. Routing: an assumed easy share goes to a smaller model, the rest stays on the recommended one.
  const easyShare = EASY_SHARE_BY_TASK[task];
  let routedId: string | null = null;
  let routedStages = { standard: 0, afterCache: 0, afterBatch: 0 };
  let restStages = recommendedStages;
  if (line.quality !== "frontier") {
    let bestTotal = recommendedStages.afterBatch - EPS;
    for (const m of MODELS) {
      const targetTier = tierOf(m.id, task);
      const recommendedTier = tierOf(recommendedId, task);
      if (
        m.id === recommendedId ||
        !isRecommendable(m.id) ||
        targetTier <= recommendedTier ||
        targetTier > allowedTier
      ) continue;
      // Routing must move only the easy share to a genuinely smaller (lower-quality-tier)
      // model, while still respecting the user's maximum allowed tier.
      // A target must also be cheaper at list price; otherwise this is not a cost-saving route.
      const easyTraffic = trafficOf(line, easyShare);
      if (standardCost(getPricing(m.id), easyTraffic) > standardCost(recommended, easyTraffic) + EPS) continue;
      const easy = costStages(getPricing(m.id), easyTraffic);
      const rest = costStages(recommended, trafficOf(line, 1 - easyShare));
      const total = easy.afterBatch + rest.afterBatch;
      if (total < bestTotal) {
        bestTotal = total;
        routedId = m.id;
        routedStages = easy;
        restStages = rest;
      }
    }
  }

  // Stage costs, in order.
  const afterDowngrade = recommendedStages.standard;
  const afterRouting = routedId ? routedStages.standard + restStages.standard : afterDowngrade;
  const afterCaching = routedId ? routedStages.afterCache + restStages.afterCache : recommendedStages.afterCache;
  const afterBatch = routedId ? routedStages.afterBatch + restStages.afterBatch : recommendedStages.afterBatch;
  const committed = afterBatch * COMMITTED_DISCOUNT;
  const optimized = afterBatch - committed;

  const contributions: Contributions = {
    downgrade: baseline - afterDowngrade,
    routing: afterDowngrade - afterRouting,
    caching: afterRouting - afterCaching,
    batch: afterCaching - afterBatch,
    committed,
  };

  // Honest explanations for levers that did nothing.
  const prefixTokens = line.avgInputTokens * (line.repeatedPrefixPct / 100);
  const cacheModelId = routedId ?? recommendedId;
  const cachePricing = getPricing(cacheModelId);
  const minimumPrefixTokens = cachePricing.minCacheablePrefixTokens ?? MIN_CACHEABLE_PREFIX_TOKENS;
  if (line.repeatedPrefixPct > 0 && contributions.caching <= EPS) {
    notes.push(
      cachePricing.cacheReadPerM === null
        ? `Caching not modelled for ${label(cacheModelId)}: a complete, verified cache-cost model is unavailable.`
        : prefixTokens < minimumPrefixTokens
          ? `Caching skipped: the repeated prefix (about ${Math.round(prefixTokens)} tokens) is below the ${minimumPrefixTokens.toLocaleString("en-US")}-token minimum used for ${label(cacheModelId)}.`
          : `Caching saves nothing here after the other optimizations.`,
    );
  }
  if (line.batchEligiblePct > 0 && contributions.batch <= EPS) {
    notes.push(`Batch saves nothing here: ${label(routedId ?? recommendedId)} has no verified batch pricing.`);
  }

  const alternatives = alternativesFor(line, allowedTier, baseline, all, current.modelId);
  const reason = reasonFor(line, recommendedId, routedId, easyShare, allowedTier, baseline, optimized, contributions, currentMeetsQuality, currentTier);

  return {
    lineId: line.id,
    name: line.name,
    currentModelId: line.modelId,
    recommendedModelId: recommendedId,
    routedModelId: routedId,
    easyShare: routedId ? easyShare : 0,
    baseline,
    optimized,
    savings: baseline - optimized,
    contributions,
    alternatives,
    reason,
    notes,
  };
}

function alternativesFor(line: ValidWorkloadLine, allowedTier: Tier, baseline: number, all: Traffic, currentId: string): Alternative[] {
  const task = line.taskType;
  const currentTier = tierOf(currentId, task);
  return MODELS.filter((m) => m.id !== currentId && isRecommendable(m.id) && tierOf(m.id, task) <= allowedTier)
    .map((m) => {
      const pricing = getPricing(m.id);
      return { m, pricing, stages: costStages(pricing, all) };
    })
    .sort((a, b) => a.stages.afterBatch - b.stages.afterBatch || a.m.id.localeCompare(b.m.id))
    .slice(0, 3)
    .map(({ m, pricing, stages }) => {
      const tier = tierOf(m.id, task);
      const parts: string[] = [];
      parts.push(
        tier === currentTier
          ? `Same quality tier for ${TASK_LABELS[task].toLowerCase()} as your current model.`
          : tier > currentTier
            ? `Rated lower for ${TASK_LABELS[task].toLowerCase()} (tier ${tier} vs tier ${currentTier}); test it on your own prompts.`
            : `Rated higher for ${TASK_LABELS[task].toLowerCase()} (tier ${tier} vs tier ${currentTier}).`,
      );
      if (baseline > 0) {
        const relativeDifference = stages.afterBatch / baseline - 1;
        if (Math.abs(relativeDifference) < 0.005) {
          parts.push("About the same monthly cost as today after caching and batch.");
        } else {
          const comparison = pctText(Math.abs(relativeDifference)).replace(/^./, (c) => c.toUpperCase());
          parts.push(`${comparison} ${relativeDifference < 0 ? "cheaper" : "more expensive"} than today after caching and batch.`);
        }
      }
      if (line.repeatedPrefixPct > 0 && pricing.cacheReadPerM === null) parts.push("No complete, verified cache-cost model is available, so no caching saving is counted.");
      if (line.batchEligiblePct > 0 && pricing.batchDiscount === null) parts.push("No verified batch pricing, so no batch saving is counted.");
      return { modelId: m.id, tier, inputPerM: pricing.inputPerM, outputPerM: pricing.outputPerM, monthlyCost: stages.afterBatch, tradeoff: parts.join(" ") };
    });
}

function reasonFor(
  line: ValidWorkloadLine,
  recommendedId: string,
  routedId: string | null,
  easyShare: number,
  allowedTier: Tier,
  baseline: number,
  optimized: number,
  c: Contributions,
  currentMeetsQuality: boolean,
  currentTier: Tier,
): string {
  const task = TASK_LABELS[line.taskType].toLowerCase();
  const nonCommitted = c.downgrade + c.routing + c.caching + c.batch;
  if (nonCommitted <= EPS) {
    if (!currentMeetsQuality) {
      return `No lower-cost model with a documented quality placement meets your requirement. Your current model is tier ${currentTier} for ${task}, above your selected maximum tier ${allowedTier}; suitable higher-cost options are shown below for comparison.`;
    }
    return "Already efficient: no cheaper suitable model, caching or batch option lowers this line's cost, so the only saving left is the assumed committed discount.";
  }
  // Says why, not what: the action itself is shown separately as the headline.
  const why: string[] = [];
  if (recommendedId !== line.modelId) {
    why.push(`${label(recommendedId)} is rated tier ${tierOf(recommendedId, line.taskType)} for ${task}, which your requirement allows (up to tier ${allowedTier})`);
  }
  if (routedId) why.push(`about ${Math.round(easyShare * 100)}% of requests are assumed easy enough for ${label(routedId)}`);
  if (c.caching > EPS) why.push("the repeated part of each prompt can be cached");
  if (c.batch > EPS) why.push("some requests can wait up to 24 hours");
  const joined = why.length > 1 ? `${why.slice(0, -1).join(", ")} and ${why[why.length - 1]}` : why[0]!;
  const pct = baseline > 0 ? pctText(1 - optimized / baseline) : "about 0%";
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}, which in total, including the assumed 20% committed discount, is ${pct} below the ${usd(baseline)} a month you pay now.`;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function analyzeWorkloads(lines: ValidWorkloadLine[]): WorkloadAnalysis {
  const results = lines.map(analyzeLine);
  const contributions: Contributions = {
    downgrade: sum(results.map((r) => r.contributions.downgrade)),
    routing: sum(results.map((r) => r.contributions.routing)),
    caching: sum(results.map((r) => r.contributions.caching)),
    batch: sum(results.map((r) => r.contributions.batch)),
    committed: sum(results.map((r) => r.contributions.committed)),
  };
  const baselineMonthly = sum(results.map((r) => r.baseline));
  const optimizedMonthly = sum(results.map((r) => r.optimized));
  const savingsMonthly = baselineMonthly - optimizedMonthly;
  const alreadyEfficient = contributions.downgrade + contributions.routing + contributions.caching + contributions.batch <= EPS;
  return {
    lines: results,
    baselineMonthly,
    optimizedMonthly,
    savingsMonthly,
    savingsAnnual: savingsMonthly * 12,
    contributions,
    alreadyEfficient,
    verdict: verdictFor(savingsMonthly, alreadyEfficient),
  };
}

export { QUALITY_REQUIREMENTS };
