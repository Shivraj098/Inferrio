import { describe, expect, it } from "vitest";
import { MODELS, PROVIDER_IDS } from "@/lib/catalog/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/workload/schema";
import { validLine } from "./fixtures";
import { GEMINI_RESPONSE_SCHEMA, UNKNOWN, llmLineSchema, lineToReview } from "./output-schema";

type JsonProps = Record<string, { properties: { value: { enum?: string[] } } }>;
const lineProps = (GEMINI_RESPONSE_SCHEMA.properties.lines.items.properties as unknown) as JsonProps;

describe("LLM output validation: schema", () => {
  it("accepts a well-formed line and rejects wrong enums, out-of-range numbers and missing fields", () => {
    expect(llmLineSchema.safeParse(validLine()).success).toBe(true);
    const badEnum = validLine({ taskType: { value: "poetry", basis: "stated", reason: "" } });
    const tooBig = validLine({ avgInputTokens: { value: 9_999_999, basis: "stated", reason: "" } });
    const pct = validLine({ batchEligiblePct: { value: 150, basis: "inferred", reason: "" } });
    const missingModel: Record<string, unknown> = { ...validLine() };
    delete missingModel.model;
    for (const bad of [badEnum, tooBig, pct, missingModel]) {
      expect(llmLineSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("keeps the JSON schema sent to Gemini in sync with the validation enums", () => {
    expect(lineProps.provider!.properties.value.enum).toEqual([...PROVIDER_IDS, UNKNOWN]);
    expect(lineProps.model!.properties.value.enum).toEqual([...MODELS.map((m) => m.id), UNKNOWN]);
    expect(lineProps.taskType!.properties.value.enum).toEqual([...TASK_TYPES, UNKNOWN]);
    expect(lineProps.quality!.properties.value.enum).toEqual([...QUALITY_REQUIREMENTS, UNKNOWN]);
  });
});

describe("LLM output validation: conversion to editable drafts", () => {
  it("marks inferred values and never treats unknown numbers as real", () => {
    const parsed = llmLineSchema.parse(
      validLine({ requestsPerMonth: { value: 0, basis: "unknown", reason: "Not stated" } }),
    );
    const { draft, notes } = lineToReview(parsed, "x");
    expect(draft.requestsPerMonth).toBeNull();
    expect(notes.requestsPerMonth?.kind).toBe("missing");
    expect(draft.avgInputTokens).toBe(3000);
    expect(notes.avgInputTokens).toEqual({ kind: "inferred", reason: "Long system prompt assumed" });
  });

  it("does not mark values the user stated explicitly", () => {
    const { notes, draft } = lineToReview(llmLineSchema.parse(validLine()), "x");
    expect(draft.requestsPerMonth).toBe(40_000);
    expect(notes.requestsPerMonth).toBeUndefined();
    expect(notes.taskType).toBeUndefined();
  });

  it("falls back to safe defaults, flagged, when quality or model is unknown", () => {
    const parsed = llmLineSchema.parse(
      validLine({
        provider: { value: UNKNOWN, basis: "unknown", reason: "" },
        model: { value: UNKNOWN, basis: "unknown", reason: "" },
      }),
    );
    const { draft, notes } = lineToReview(parsed, "x");
    expect(draft.quality).toBe("good_enough");
    expect(notes.quality?.kind).toBe("default");
    expect(notes.modelId?.kind).toBe("default");
    expect(draft.provider).toBe(MODELS.find((m) => m.id === draft.modelId)?.provider);
  });

  it("derives the provider from the model so a mismatched pair can never reach the form", () => {
    const anthropic = MODELS.find((m) => m.provider === "anthropic")!;
    const parsed = llmLineSchema.parse(
      validLine({
        provider: { value: "openai", basis: "stated", reason: "" },
        model: { value: anthropic.id, basis: "stated", reason: "" },
      }),
    );
    const { draft } = lineToReview(parsed, "x");
    expect(draft.provider).toBe("anthropic");
    expect(draft.modelId).toBe(anthropic.id);
  });
});
