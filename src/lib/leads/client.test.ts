import { describe, expect, it } from "vitest";
import { submitLead } from "./client";

const values = { kind: "save_report" as const, reportId: "AAAAAAAAAAAAAAAA", email: "a@b.co" };
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe("lead client", () => {
  it("returns whether an email went out and the report link on success", async () => {
    const outcome = await submitLead(values, { fetchImpl: () => json({ ok: true, emailed: false, reportUrl: "https://s.example/r/A" }, 201) });
    expect(outcome).toEqual({ ok: true, emailed: false, reportUrl: "https://s.example/r/A" });
  });

  it("shows the server's message on refusal and a plain fallback on anything unexpected", async () => {
    expect(await submitLead(values, { fetchImpl: () => json({ ok: false, code: "invalid_email", message: "Please enter a valid email address." }, 400) })).toEqual({ ok: false, message: "Please enter a valid email address." });
    for (const fetchImpl of [() => Promise.reject(new TypeError("down")), () => Promise.resolve(new Response("<html>", { status: 502 })), () => json({ ok: true })]) {
      const outcome = await submitLead(values, { fetchImpl: fetchImpl as typeof fetch });
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) expect(outcome.message).toMatch(/still on this page/);
    }
  });
});
