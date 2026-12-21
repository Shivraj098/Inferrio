import { describe, expect, it } from "vitest";
import { leadInputSchema } from "./schema";

const base = { kind: "save_report", reportId: "AAAAAAAAAAAAAAAA", email: "  Dev@Example.COM " };

describe("lead input validation", () => {
  it("normalises the email, trims optional text and drops empty optional fields", () => {
    const lead = leadInputSchema.parse({ ...base, company: "  Acme  ", role: "", spendBand: "5k_25k" });
    expect(lead.email).toBe("dev@example.com");
    expect(lead.company).toBe("Acme");
    expect(lead.role).toBeUndefined();
    expect(lead.spendBand).toBe("5k_25k");
  });

  it("rejects bad emails, unknown kinds, malformed report ids and unknown spend bands", () => {
    for (const bad of [{ email: "nope" }, { email: "a@b" }, { email: "" }, { kind: "spam" }, { reportId: "short" }, { reportId: "../../etc/passwd!!" }, { spendBand: "a_lot" }]) {
      expect(leadInputSchema.safeParse({ ...base, ...bad }).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it("caps text lengths so the table cannot be stuffed", () => {
    expect(leadInputSchema.safeParse({ ...base, company: "x".repeat(121) }).success).toBe(false);
    expect(leadInputSchema.safeParse({ ...base, email: `${"a".repeat(250)}@b.co` }).success).toBe(false);
  });
});
