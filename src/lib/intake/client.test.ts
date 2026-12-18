import { describe, expect, it } from "vitest";
import { createDraft } from "@/lib/workload/schema";
import { requestIntake } from "./client";

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

const goodLine = {
  draft: { ...createDraft("a"), name: "Support bot", requestsPerMonth: 40_000, avgInputTokens: 3000, avgOutputTokens: 400 },
  notes: { avgInputTokens: { kind: "inferred", reason: "Long system prompt assumed" }, bogus: "x" },
};

describe("intake client fallback", () => {
  it("returns repaired review lines on success, dropping malformed notes", async () => {
    const outcome = await requestIntake("x", { fetchImpl: () => json({ ok: true, lines: [goodLine, "junk"], warnings: ["w"] }) });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.lines).toHaveLength(1);
    expect(outcome.lines[0]?.notes.avgInputTokens?.kind).toBe("inferred");
    expect(Object.keys(outcome.lines[0]?.notes ?? {})).toEqual(["avgInputTokens"]);
    expect(outcome.warnings).toEqual(["w"]);
  });

  it("passes the server's user-facing message through when intake is refused", async () => {
    const refusal = { ok: false, code: "rate_limited", message: "Please wait a few minutes." };
    const outcome = await requestIntake("x", { fetchImpl: () => json(refusal, 429) });
    expect(outcome).toEqual(refusal);
  });

  it("falls back to the manual form message for non-JSON bodies and malformed successes", async () => {
    const html = () => Promise.resolve(new Response("<html>502</html>", { status: 502 }));
    for (const fetchImpl of [html, () => json({ ok: true, lines: "nope" }), () => json({ ok: true, lines: ["junk"] })]) {
      const outcome = await requestIntake("x", { fetchImpl });
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) expect(outcome.message).toMatch(/fill in the form below/);
    }
  });

  it("falls back cleanly on network errors and client-side timeouts", async () => {
    const down = await requestIntake("x", { fetchImpl: () => Promise.reject(new TypeError("fetch failed")) });
    expect(down).toMatchObject({ ok: false, code: "network" });

    const hang: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
      });
    const slow = await requestIntake("x", { fetchImpl: hang, timeoutMs: 20 });
    expect(slow).toMatchObject({ ok: false, code: "client_timeout" });
  });
});
