import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ, SOCIAL_PROOF } from "./landing-copy";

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

  it("keeps the social proof identical to the document and labelled as mocked there", () => {
    expect(SOCIAL_PROOF.length).toBeGreaterThanOrEqual(2);
    for (const item of SOCIAL_PROOF) expect(doc).toContain(item.quote);
    expect(doc).toMatch(/MOCKED/i);
  });
});
