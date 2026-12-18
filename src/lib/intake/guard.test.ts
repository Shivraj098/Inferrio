import { describe, expect, it } from "vitest";
import { createDevGuard, getClientIp, getIntakeGuard, hashIp } from "./guard";

describe("intake guard", () => {
  it("limits requests per IP within a window and frees them afterwards", async () => {
    let t = 0;
    const guard = createDevGuard({ maxPerWindow: 2, windowMs: 1000, maxPerDay: 100, now: () => t });
    expect((await guard.check("a")).ok).toBe(true);
    expect((await guard.check("a")).ok).toBe(true);
    const blocked = await guard.check("a");
    expect(blocked).toMatchObject({ ok: false, code: "rate_limited" });
    expect((await guard.check("b")).ok).toBe(true);
    t = 1500;
    expect((await guard.check("a")).ok).toBe(true);
  });

  it("stops everyone when the daily cap is reached", async () => {
    const guard = createDevGuard({ maxPerWindow: 10, windowMs: 1000, maxPerDay: 2, now: () => 0 });
    await guard.check("a");
    await guard.check("b");
    expect(await guard.check("c")).toMatchObject({ ok: false, code: "budget_exhausted" });
  });

  it("fails closed in production until the shared limiter exists", async () => {
    const guard = getIntakeGuard({ NODE_ENV: "production" });
    expect(await guard.check("a")).toMatchObject({ ok: false, code: "guard_unavailable" });
  });

  it("hashes IPs with a salt and only trusts platform headers", () => {
    expect(hashIp("1.2.3.4", "s")).toHaveLength(32);
    expect(hashIp("1.2.3.4", "s")).not.toBe(hashIp("1.2.3.4", "other"));
    const spoofed = new Headers({ "x-forwarded-for": "9.9.9.9" });
    expect(getClientIp(spoofed, {})).toBe("unknown");
    expect(getClientIp(spoofed, { VERCEL: "1" })).toBe("9.9.9.9");
    expect(getClientIp(new Headers({ "x-vercel-forwarded-for": "5.6.7.8, 1.1.1.1" }), {})).toBe("5.6.7.8");
  });
});
