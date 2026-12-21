import { describe, expect, it } from "vitest";
import { createDraft, type ValidWorkloadLine } from "@/lib/workload/schema";
import { MAX_TIER, analyzeLine, analyzeWorkloads, verdictFor } from "./analyze";
import { ROUTING_MAX_TIER } from "./assumptions";
import { cacheSaving } from "./cost";
import { getPricing } from "./pricing";
import { classOf, isRecommendable, tierOf } from "./tiers";

function line(overrides: Partial<ValidWorkloadLine> = {}): ValidWorkloadLine {
  return {
    ...createDraft("l1"),
    name: "Support bot",
    modelId: "openai-gpt-6-3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 400,
    ...overrides,
  } as ValidWorkloadLine;
}

const sumContributions = (c: ReturnType<typeof analyzeLine>["contributions"]) =>
  c.downgrade + c.routing + c.caching + c.batch + c.committed;

describe("cost engine pipeline", () => {
  it("never double counts: contributions add up exactly to the saving, and each lever acts on what the previous one left", () => {
    const result = analyzeLine(line({ repeatedPrefixPct: 50, batchEligiblePct: 30 }));
    expect(sumContributions(result.contributions)).toBeCloseTo(result.baseline - result.optimized, 6);
    expect(result.optimized).toBeLessThan(result.baseline);
    for (const value of Object.values(result.contributions)) expect(value).toBeGreaterThanOrEqual(-1e-9);
  });

  it("prices caching on the recommended model, not the one being replaced", () => {
    // Frontier requirement disables routing, so the model switch is the only change before caching.
    const result = analyzeLine(
      line({ modelId: "anthropic-claude-fable-5-2", quality: "frontier", repeatedPrefixPct: 50, taskType: "agentic" }),
    );
    expect(result.recommendedModelId).not.toBe("anthropic-claude-fable-5-2");
    const traffic = { requests: 40_000, inputTokens: 3_000, outputTokens: 400, repeatedPrefixPct: 50, batchEligiblePct: 0 };
    const onNewModel = cacheSaving(getPricing(result.recommendedModelId), traffic);
    const onOldModel = cacheSaving(getPricing("anthropic-claude-fable-5-2"), traffic);
    expect(result.contributions.caching).toBeCloseTo(onNewModel, 6);
    expect(Math.abs(result.contributions.caching - onOldModel)).toBeGreaterThan(1);
  });

  it("only recommends, routes to or lists models whose placement rests on a public source", () => {
    const tasks = ["chat", "classification_extraction", "code_generation", "agentic"] as const;
    for (const task of tasks) {
      for (const quality of ["good_enough", "cheapest"] as const) {
        const r = analyzeLine(line({ taskType: task, quality, repeatedPrefixPct: 40, batchEligiblePct: 50 }));
        expect(isRecommendable(r.recommendedModelId)).toBe(true);
        if (r.routedModelId) expect(isRecommendable(r.routedModelId)).toBe(true);
        for (const alt of r.alternatives) expect(isRecommendable(alt.modelId)).toBe(true);
      }
    }
    // A model with a judgement-only placement may still be the user's current model.
    expect(analyzeLine(line({ modelId: "anthropic-claude-haiku-5-5" })).currentModelId).toBe("anthropic-claude-haiku-5-5");
  });

  it("applies the committed discount last, to what remains after every other lever", () => {
    const result = analyzeLine(line({ repeatedPrefixPct: 50, batchEligiblePct: 40 }));
    const { downgrade, routing, caching, batch, committed } = result.contributions;
    const beforeCommitted = result.baseline - (downgrade + routing + caching + batch);
    expect(committed).toBeCloseTo(beforeCommitted * 0.2, 6);
    expect(result.optimized).toBeCloseTo(beforeCommitted * 0.8, 6);
  });

  it("respects the quality requirement: frontier lines stay on tier-1 models and are never routed", () => {
    for (const task of ["chat", "code_generation", "agentic"] as const) {
      const result = analyzeLine(line({ quality: "frontier", taskType: task, modelId: "anthropic-claude-fable-5-2" }));
      expect(classOf(result.recommendedModelId)).toBe("frontier");
      expect(result.routedModelId).toBeNull();
    }
  });

  it("never recommends a model rated below what the user allows, and ranks alternatives cheapest first", () => {
    for (const quality of ["good_enough", "cheapest"] as const) {
      const result = analyzeLine(line({ quality, taskType: "classification_extraction" }));
      expect(tierOf(result.recommendedModelId, "classification_extraction")).toBeLessThanOrEqual(MAX_TIER[quality]);
      expect(result.alternatives.length).toBeLessThanOrEqual(3);
      const costs = result.alternatives.map((a) => a.monthlyCost);
      expect(costs).toEqual([...costs].sort((a, b) => a - b));
      for (const alt of result.alternatives) {
        expect(alt.modelId).not.toBe("openai-gpt-6-3-astra");
        expect(alt.tier).toBeLessThanOrEqual(MAX_TIER[quality]);
      }
    }
  });

  it("routes only the stated easy share to a cheaper tier-3 model and keeps harder requests on the current model", () => {
    const result = analyzeLine(line({ modelId: "openai-gpt-6-1-terra", quality: "good_enough", taskType: "chat" }));
    expect(result.routedModelId).toBe("openai-gpt-6-luna");
    expect(result.recommendedModelId).toBe("openai-gpt-6-1-terra");
    expect(tierOf(result.routedModelId!, "chat")).toBeLessThanOrEqual(ROUTING_MAX_TIER);
    expect(tierOf(result.routedModelId!, "chat")).toBeGreaterThan(tierOf(result.recommendedModelId, "chat"));
    expect(result.easyShare).toBe(0.4);
    expect(result.contributions.downgrade).toBeCloseTo(0, 9);
    expect(result.contributions.routing).toBeGreaterThan(0);
    expect(result.reason).toMatch(/about 40% of requests are assumed easy/i);
    expect(result.notes.join(" ")).toMatch(/remaining requests stay on GPT-6\.1 Terra/);
    expect(result.notes.join(" ")).toMatch(/Validate this split and quality/);
  });


  it("shows three quality-compliant model options even when they cost more than the current model", () => {
    const result = analyzeLine(line({ modelId: "mistral-large-4", quality: "frontier", taskType: "agentic" }));

    // The current model is retained as the cost baseline because no cheaper
    // frontier model exists; the UI must not imply that it meets the quality floor.
    expect(result.recommendedModelId).toBe("mistral-large-4");
    expect(result.reason).toMatch(/No lower-cost model with a documented quality placement meets your requirement/);
    expect(result.notes.join(" ")).toMatch(/above your selected maximum tier 1/);

    expect(result.alternatives).toHaveLength(3);
    for (const alternative of result.alternatives) {
      expect(alternative.tier).toBeLessThanOrEqual(MAX_TIER.frontier);
      expect(alternative.monthlyCost).toBeGreaterThan(result.baseline);
      expect(alternative.tradeoff).toMatch(/more expensive than today/);
    }
  });

  it("keeps the full-workload recommendation within the selected quality tier and caps easy-share routing at tier 3", () => {
    const cases = [
      { quality: "frontier" as const, allowed: MAX_TIER.frontier },
      { quality: "good_enough" as const, allowed: MAX_TIER.good_enough },
      { quality: "cheapest" as const, allowed: MAX_TIER.cheapest },
    ];

    for (const taskType of ["chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic"] as const) {
      for (const scenario of cases) {
        const result = analyzeLine(line({ modelId: "openai-gpt-6-1-terra", quality: scenario.quality, taskType }));
        const recommendedTier = tierOf(result.recommendedModelId, taskType);
        if (recommendedTier > scenario.allowed) {
          expect(result.routedModelId).toBeNull();
          expect(result.notes.join(" ")).toMatch(/above your selected maximum tier/);
        }
        if (result.routedModelId) {
          expect(scenario.quality).not.toBe("frontier");
          expect(tierOf(result.currentModelId, taskType)).toBeLessThanOrEqual(scenario.allowed);
          expect(tierOf(result.routedModelId, taskType)).toBeLessThanOrEqual(ROUTING_MAX_TIER);
          expect(result.recommendedModelId).toBe(result.currentModelId);
        }
      }
    }
  });

  it("does not route when the current model already violates the selected quality requirement", () => {
    const result = analyzeLine(line({
      modelId: "mistral-ministral-3-3b",
      quality: "good_enough",
      taskType: "chat",
    }));
    expect(tierOf(result.currentModelId, "chat")).toBeGreaterThan(MAX_TIER.good_enough);
    expect(result.routedModelId).toBeNull();
  });

  it("says so honestly when a setup is already efficient and invents no savings beyond the committed discount", () => {
    const efficient = analyzeWorkloads([
      line({ modelId: "mistral-ministral-3-3b", quality: "cheapest", taskType: "classification_extraction", requestsPerMonth: 5_000, avgInputTokens: 200, avgOutputTokens: 20 }),
    ]);
    expect(efficient.alreadyEfficient).toBe(true);
    expect(efficient.verdict).toBe("low");
    expect(efficient.lines[0]!.reason).toMatch(/^Already efficient/);
    expect(efficient.contributions.downgrade + efficient.contributions.routing + efficient.contributions.caching + efficient.contributions.batch).toBeCloseTo(0, 9);
  });

  it("applies the $1,000 and $50 thresholds strictly and never invents a band in between", () => {
    expect(verdictFor(1000.01, false)).toBe("high");
    expect(verdictFor(1000, false)).toBe("mid");
    expect(verdictFor(50, false)).toBe("mid");
    expect(verdictFor(49.99, false)).toBe("low");
    expect(verdictFor(5000, true)).toBe("high");
    expect(verdictFor(500, true)).toBe("low");
  });

  it("totals several workloads, with annual savings equal to twelve months", () => {
    const report = analyzeWorkloads([
      line({ id: "a" }),
      line({ id: "b", name: "Nightly tagger", taskType: "classification_extraction", requestsPerMonth: 200_000, avgInputTokens: 500, avgOutputTokens: 50, batchEligiblePct: 100 }),
    ]);
    expect(report.lines).toHaveLength(2);
    expect(report.baselineMonthly).toBeCloseTo(report.lines[0]!.baseline + report.lines[1]!.baseline, 6);
    expect(report.savingsAnnual).toBeCloseTo(report.savingsMonthly * 12, 6);
    expect(report.verdict).toBe("high");
  });
});
