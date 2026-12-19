import { describe, expect, it } from "vitest";
import { cacheSaving, costStages, standardCost, type Traffic } from "./cost";
import { getPricing } from "./pricing";

const traffic = (overrides: Partial<Traffic> = {}): Traffic => ({
  requests: 40_000,
  inputTokens: 3_000,
  outputTokens: 400,
  repeatedPrefixPct: 0,
  batchEligiblePct: 0,
  ...overrides,
});

describe("baseline and lever maths", () => {
  it("computes the baseline from per-token prices (hand-checked: 40k x (3000 in + 400 out) on GPT-6.3 Astra = $1,600)", () => {
    // 40,000 x (3,000 x $8 + 400 x $40) / 1,000,000 = 40,000 x $0.04 = $1,600
    expect(standardCost(getPricing("openai-gpt-6-3-astra"), traffic())).toBeCloseTo(1600, 6);
  });

  it("prices caching with the provider's real read and write prices (hand-checked)", () => {
    // Prefix = 1,500 tokens/request. Effective price = 0.9 x $0.40 + 0.1 x $10 = $1.36 per 1M.
    // Saving = 40,000 x 1,500 x ($8 - $1.36) / 1M = $398.40
    const saving = cacheSaving(getPricing("openai-gpt-6-3-astra"), traffic({ repeatedPrefixPct: 50 }));
    expect(saving).toBeCloseTo(398.4, 6);
  });

  it("claims no caching saving when caching is unsupported or the prefix is too short", () => {
    expect(cacheSaving(getPricing("openai-gpt-6-luna"), traffic({ repeatedPrefixPct: 80 }))).toBe(0);
    expect(cacheSaving(getPricing("openai-gpt-6-3-astra"), traffic({ repeatedPrefixPct: 10 }))).toBe(0);
  });

  it("stacks batch on top of caching only where the provider allows it", () => {
    const t = traffic({ repeatedPrefixPct: 50, batchEligiblePct: 100 });
    const stacking = costStages(getPricing("anthropic-claude-sonnet-5-5"), t);
    expect(stacking.afterBatch).toBeCloseTo(stacking.afterCache * 0.5, 6);

    const terra = getPricing("openai-gpt-6-1-terra");
    const nonStacking = costStages(terra, t);
    // Never worse than caching alone, and never better than batch-only pricing.
    expect(nonStacking.afterBatch).toBeLessThanOrEqual(nonStacking.afterCache + 1e-9);
    expect(nonStacking.afterBatch).toBeGreaterThanOrEqual(nonStacking.standard * 0.5 - 1e-9);
  });

  it("claims no batch saving where batch pricing is not verified", () => {
    const stages = costStages(getPricing("mistral-small-4"), traffic({ batchEligiblePct: 100 }));
    expect(stages.afterBatch).toBeCloseTo(stages.afterCache, 9);
  });
});
