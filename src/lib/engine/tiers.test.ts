import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/catalog/models";
import { TASK_TYPES } from "@/lib/workload/schema";
import { MODEL_CLASSES, TIER_MATRIX, classOf, isRecommendable, tierOf } from "./tiers";

describe("quality tiers", () => {
  it("classifies every catalogue model with evidence and at least one source", () => {
    expect(MODEL_CLASSES).toHaveLength(MODELS.length);
    for (const model of MODELS) {
      const entry = MODEL_CLASSES.find((c) => c.modelId === model.id);
      expect(entry, model.id).toBeDefined();
      expect(entry!.evidence.length).toBeGreaterThan(20);
      expect(entry!.sources.length).toBeGreaterThan(0);
      for (const source of entry!.sources) expect(source).toMatch(/^https:\/\//);
    }
  });

  it("rates frontier models tier 1 everywhere and never recommends small models for agentic work", () => {
    for (const task of TASK_TYPES) expect(TIER_MATRIX.frontier[task]).toBe(1);
    expect(tierOf("openai-gpt-6-luna", "agentic")).toBe(4);
    expect(tierOf("mistral-ministral-3-3b", "code_generation")).toBe(4);
    expect(classOf("anthropic-claude-fable-5-2")).toBe("frontier");
  });

  it("never rates a weaker class better than a stronger one on the same task", () => {
    const order = ["frontier", "strong", "efficient", "micro"] as const;
    for (const task of TASK_TYPES) {
      for (let i = 1; i < order.length; i++) {
        expect(TIER_MATRIX[order[i]!][task]).toBeGreaterThanOrEqual(TIER_MATRIX[order[i - 1]!][task]);
      }
    }
  });

  it("treats a placement as recommendable only when it rests on a measurement or the provider's own positioning", () => {
    for (const entry of MODEL_CLASSES) {
      expect(isRecommendable(entry.modelId)).toBe(entry.basis !== "judgement");
    }
    expect(isRecommendable("mistral-large-4")).toBe(false);
    expect(isRecommendable("openai-gpt-6-3-astra")).toBe(true);
  });
});
