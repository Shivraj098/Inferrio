import { describe, expect, it } from "vitest";
import { createDraft, type ValidWorkloadLine } from "@/lib/workload/schema";
import { requestShare } from "./client";

const lines = [{ ...createDraft("a"), name: "Acme secret project", requestsPerMonth: 1, avgInputTokens: 1, avgOutputTokens: 1 }] as ValidWorkloadLine[];
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe("share client", () => {
  it("returns the link on success and never sends the user's workload names", async () => {
    let sent = "";
    const outcome = await requestShare(lines, { fetchImpl: async (_u, init) => { sent = String(init?.body); return json({ ok: true, id: "x", url: "https://s.example/r/x" }, 201); } });
    expect(outcome).toEqual({ ok: true, id: "x", url: "https://s.example/r/x" });
    expect(sent).not.toContain("Acme");
  });

  it("passes the server's message through on refusal and falls back to a plain message on anything unexpected", async () => {
    expect(await requestShare(lines, { fetchImpl: () => json({ ok: false, code: "rate_limited", message: "Wait a while." }, 429) })).toEqual({ ok: false, message: "Wait a while." });
    for (const fetchImpl of [() => Promise.reject(new TypeError("down")), () => Promise.resolve(new Response("<html>", { status: 502 })), () => json({ ok: true })]) {
      const outcome = await requestShare(lines, { fetchImpl: fetchImpl as typeof fetch });
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) expect(outcome.message).toMatch(/still on this page/);
    }
  });
});
