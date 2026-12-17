import { describe, expect, it } from "vitest";
import { defaultModelFor } from "@/lib/catalog/models";
import { createDraft, isComplete, missingFields, sanitizeLines, workloadLineSchema } from "./schema";

function validDraft() {
  return {
    ...createDraft("a"),
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 400,
  };
}

describe("workload line schema", () => {
  it("accepts a complete line and reports nothing missing", () => {
    const draft = validDraft();
    expect(isComplete(draft)).toBe(true);
    expect(missingFields(draft)).toEqual([]);
  });

  it("flags empty numeric fields on a fresh draft", () => {
    expect(missingFields(createDraft("a"))).toEqual([
      "Requests per month",
      "Average input tokens",
      "Average output tokens",
    ]);
  });

  it("rejects zero requests, unknown models and mismatched provider/model pairs", () => {
    expect(workloadLineSchema.safeParse({ ...validDraft(), requestsPerMonth: 0 }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...validDraft(), modelId: "not-a-model" }).success).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...validDraft(), provider: "anthropic" }).success,
    ).toBe(false);
  });
});

describe("restoring saved form state", () => {
  it("repairs corrupted or stale entries instead of throwing", () => {
    const lines = sanitizeLines([
      { id: "x", provider: "nope", modelId: "gone", requestsPerMonth: -5, repeatedPrefixPct: 900, taskType: "??" },
      "garbage",
      null,
    ]);
    expect(lines).toHaveLength(1);
    const [line] = lines;
    expect(line?.provider).toBe("openai");
    expect(line?.modelId).toBe(defaultModelFor("openai").id);
    expect(line?.requestsPerMonth).toBeNull();
    expect(line?.repeatedPrefixPct).toBe(100);
    expect(line?.taskType).toBe("chat");
  });

  it("returns an empty list for non-array input and drops duplicate ids", () => {
    expect(sanitizeLines(undefined)).toEqual([]);
    expect(sanitizeLines([{ id: "d" }, { id: "d" }])).toHaveLength(1);
  });
});
