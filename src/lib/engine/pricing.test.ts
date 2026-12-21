import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/catalog/models";
import { PRICING, getPricing } from "./pricing";

describe("verified pricing table", () => {
  it("has a verified price for every catalogue model and none for unknown models", () => {
    for (const model of MODELS) expect(() => getPricing(model.id)).not.toThrow();
    expect(PRICING).toHaveLength(MODELS.length);
    expect(() => getPricing("not-a-model")).toThrowError(/No verified pricing/);
  });

  it("gives every price an https source and a checked date", () => {
    for (const p of PRICING) {
      expect(p.source).toMatch(/^https:\/\//);
      expect(p.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });


  it("matches the rechecked official prices for Groq GPT-OSS and OpenAI GPT-6 models", () => {
    expect(getPricing("groq-gpt-oss-120b")).toMatchObject({ inputPerM: 0.33, outputPerM: 0.71, cacheReadPerM: 0.17 });
    expect(getPricing("groq-gpt-oss-20b")).toMatchObject({ inputPerM: 0.17, outputPerM: 0.36, cacheReadPerM: 0.09 });
    expect(getPricing("openai-gpt-6-luna")).toMatchObject({ inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, cacheWritePerM: 0.125, batchStacksWithCache: true });
    expect(getPricing("openai-gpt-6-1-terra")).toMatchObject({ inputPerM: 1, outputPerM: 5, batchStacksWithCache: true });
  });

  it("applies the documented 4,096-token implicit-cache prefix minimum to Gemini 4 and disables incomplete Gemini 3.5 cache estimates", () => {
    for (const id of ["google-gemini-4-carbon", "google-gemini-4-neon", "google-gemini-4-hydrogen"]) {
      expect(getPricing(id).minCacheablePrefixTokens).toBe(4_096);
    }
    expect(getPricing("google-gemini-3-5-flash-lite").cacheReadPerM).toBeNull();
  });

  it("does not claim Mistral caching savings where the current standard pricing table has no cached-input price", () => {
    expect(getPricing("mistral-small-4").cacheReadPerM).toBeNull();
    expect(getPricing("mistral-ministral-3-14b").cacheReadPerM).toBeNull();
    expect(getPricing("mistral-ministral-3-3b").cacheReadPerM).toBeNull();
  });

  it("keeps prices internally sensible: output costs at least input, and cache reads are cheaper than input", () => {
    for (const p of PRICING) {
      expect(p.inputPerM).toBeGreaterThan(0);
      expect(p.outputPerM).toBeGreaterThanOrEqual(p.inputPerM);
      if (p.cacheReadPerM !== null) expect(p.cacheReadPerM).toBeLessThan(p.inputPerM);
      if (p.batchDiscount !== null) expect(p.batchDiscount).toBeGreaterThan(0);
      if (p.batchStacksWithCache) expect(p.batchDiscount).not.toBeNull();
    }
  });
});
