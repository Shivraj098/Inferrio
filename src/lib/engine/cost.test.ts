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
    expect(cacheSaving(getPricing("groq-qwen3-8-27b"), traffic({ repeatedPrefixPct: 80 }))).toBe(0);
    expect(cacheSaving(getPricing("openai-gpt-6-luna"), traffic({ repeatedPrefixPct: 50 }))).toBeGreaterThan(0);
    expect(cacheSaving(getPricing("openai-gpt-6-3-astra"), traffic({ repeatedPrefixPct: 10 }))).toBe(0);
  });

  it("stacks batch on cached input and cache writes where the provider publishes stacked rates", () => {
    const t = traffic({ repeatedPrefixPct: 50, batchEligiblePct: 100 });
    for (const id of ["anthropic-claude-sonnet-5-5", "openai-gpt-6-1-terra", "openai-gpt-6-luna"]) {
      const stages = costStages(getPricing(id), t);
      expect(stages.afterBatch).toBeCloseTo(stages.afterCache * 0.5, 6);
    }
  });

  it("uses Gemini 4's 4,096-token implicit-cache threshold instead of the default threshold", () => {
    const gemini4 = getPricing("google-gemini-4-neon");
    expect(cacheSaving(gemini4, traffic({ inputTokens: 5_000, repeatedPrefixPct: 81.9 }))).toBe(0); // 4,095 tokens
    expect(cacheSaving(gemini4, traffic({ inputTokens: 5_120, repeatedPrefixPct: 80 }))).toBeGreaterThan(0); // 4,096 tokens
  });

  it("does not claim Gemini 3.5 Flash-Lite cache savings without modelling hourly cache storage", () => {
    expect(cacheSaving(getPricing("google-gemini-3-5-flash-lite"), traffic({ inputTokens: 5_000, repeatedPrefixPct: 80 }))).toBe(0);
  });

  it("claims no batch saving where batch pricing is not verified", () => {
    const stages = costStages(getPricing("mistral-small-4"), traffic({ batchEligiblePct: 100 }));
    expect(stages.afterBatch).toBeCloseTo(stages.afterCache, 9);
  });
});
