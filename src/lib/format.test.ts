import { describe, expect, it } from "vitest";
import { formatCount, formatRate, formatUsd } from "./format";

describe("display formatting", () => {
  it("shows whole dollars from $100 up and cents below, so small amounts stay honest", () => {
    expect(formatUsd(1234.56)).toBe("$1,235");
    expect(formatUsd(99.5)).toBe("$99.50");
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(-12.3)).toBe("-$12.30");
  });

  it("formats counts and per-million-token rates", () => {
    expect(formatCount(200000)).toBe("200,000");
    expect(formatRate(8)).toBe("$8");
    expect(formatRate(0.4)).toBe("$0.40");
    expect(formatRate(0.075)).toBe("$0.075");
  });
});
