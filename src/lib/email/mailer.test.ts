import { describe, expect, it } from "vitest";
import { createResendMailer } from "./mailer";
import { buildLeadEmail } from "./templates";

const message = { to: "dev@example.com", subject: "Hi", text: "Hello", html: "<p>Hello</p>" };

describe("transactional email", () => {
  it("calls Resend's API with a bearer key and the right payload", async () => {
    let call: { url: string; init: RequestInit } | undefined;
    const mailer = createResendMailer({ apiKey: "re_test", from: "Inferrio <hi@inferrio.example>", fetchImpl: async (url, init) => { call = { url: String(url), init: init! }; return new Response("{}", { status: 200 }); } });
    await mailer.send(message);
    expect(call?.url).toBe("https://api.resend.com/emails");
    expect((call!.init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    expect(JSON.parse(String(call!.init.body))).toEqual({ from: "Inferrio <hi@inferrio.example>", to: ["dev@example.com"], subject: "Hi", text: "Hello", html: "<p>Hello</p>" });
  });

  it("throws when the provider refuses, so the caller can report that nothing was sent", async () => {
    const mailer = createResendMailer({ apiKey: "k", from: "a@b.co", fetchImpl: async () => new Response("{}", { status: 403 }) });
    await expect(mailer.send(message)).rejects.toThrow(/403/);
  });

  it("writes a short honest email with the report link, the catalogue review date and why it was sent, with markup escaped", () => {
    const email = buildLeadEmail({ kind: "save_report", reportUrl: "https://x.example/r/AAAAAAAAAAAAAAAA", headline: "Could save $1,000 a year <b>", pricingChecked: "2026-12-21", appName: "Inferrio" });
    expect(email.subject).toContain("Could save");
    expect(email.text).toContain("https://x.example/r/AAAAAAAAAAAAAAAA");
    expect(email.text).toContain("2026-12-21");
    expect(email.text).toMatch(/will not add you to a mailing list/);
    expect(email.html).not.toContain("<b>");
    for (const kind of ["talk_to_meterline", "price_alerts"] as const) {
      expect(buildLeadEmail({ kind, reportUrl: "https://x.example/r/A", headline: "h", pricingChecked: "d", appName: "Inferrio" }).subject.length).toBeGreaterThan(5);
    }
  });
});
