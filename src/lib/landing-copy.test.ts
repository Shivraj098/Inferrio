import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ } from "./landing-copy";

const doc = readFileSync(path.join(process.cwd(), "LANDING_COPY.md"), "utf8");
const flat = (s: string) => s.split(/\s+/).join(" ");

describe("landing page copy", () => {
  it("shows five FAQs including the two the brief requires, word for word as written in LANDING_COPY.md", () => {
    expect(FAQ.length).toBeGreaterThanOrEqual(5);
    const questions = FAQ.map((f) => f.question);
    expect(questions).toContain("Is my data stored?");
    expect(questions).toContain("How accurate is this?");
    for (const item of FAQ) {
      expect(doc).toContain(`**${item.question}**`);
      expect(flat(doc)).toContain(item.answer);
    }
  });

  it("does not include fabricated social proof in the landing-copy document", () => {
    expect(doc).not.toMatch(/^## Social proof\s*$/im);
    expect(doc).not.toMatch(/\bMOCKED\b/i);
  });
});
