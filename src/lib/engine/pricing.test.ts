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
