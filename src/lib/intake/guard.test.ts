import { describe, expect, it, vi } from "vitest";
import { DAILY_BUDGET_MICRO_USD, actualMicroUsd, createMemoryLedger, createSupabaseLedger, estimateWorstCaseMicroUsd, type BudgetLedger } from "./budget";
import { DEFAULT_GEMINI_MODEL } from "./config";
import { INTAKE_MAX_PER_WINDOW, buildIntakeGuard, createIntakeGuard, getClientIp, hashIp } from "./guard";
import { createMemoryRateLimiter, type RateLimiter } from "@/lib/report/limiter";

const NOW = () => new Date("2026-12-21T10:00:00Z");
const fresh = () => ({ limiter: createMemoryRateLimiter(() => Date.now(), new Map()), ledger: createMemoryLedger(new Map()) });

describe("daily budget arithmetic", () => {
  it("prices a worst-case call at about a cent, so $5 allows several hundred calls and never an unbounded number", () => {
    const worst = estimateWorstCaseMicroUsd(DEFAULT_GEMINI_MODEL);
    expect(worst).toBeGreaterThan(5_000);
    expect(worst).toBeLessThan(30_000);
    const calls = Math.floor(DAILY_BUDGET_MICRO_USD / worst);
    expect(calls).toBeGreaterThan(100);
    expect(calls).toBeLessThan(1_000);
  });

  it("prices an unknown model at the most expensive Gemini rate, so a mistaken override cannot loosen the cap", () => {
    expect(estimateWorstCaseMicroUsd("some-other-model")).toBeGreaterThan(estimateWorstCaseMicroUsd(DEFAULT_GEMINI_MODEL) * 5);
  });

  it("computes the real cost from token usage in micro-dollars", () => {
    // 1,000 in x $0.30/M + 500 out x $2.50/M = 300 + 1,250 micro-dollars
    expect(actualMicroUsd(DEFAULT_GEMINI_MODEL, { inputTokens: 1000, outputTokens: 500 })).toBe(1550);
  });
});

describe("budget ledger", () => {
  it("refuses a reservation that would pass the cap and keeps a running total", async () => {
    const ledger = createMemoryLedger(new Map());
    expect(await ledger.reserve("2026-12-21", 4_000_000, DAILY_BUDGET_MICRO_USD)).toBe(true);
    expect(await ledger.reserve("2026-12-21", 1_000_000, DAILY_BUDGET_MICRO_USD)).toBe(true);
    expect(await ledger.reserve("2026-12-21", 1, DAILY_BUDGET_MICRO_USD)).toBe(false);
    expect(await ledger.reserve("2026-12-22", 1, DAILY_BUDGET_MICRO_USD)).toBe(true);
  });

  it("settling to the real cost gives unused budget back", async () => {
    const ledger = createMemoryLedger(new Map());
    await ledger.reserve("d", 5_000_000, 5_000_000);
    expect(await ledger.reserve("d", 1, 5_000_000)).toBe(false);
    await ledger.settle("d", 5_000_000, 1_000_000);
    expect(await ledger.reserve("d", 4_000_000, 5_000_000)).toBe(true);
  });

  it("maps the Postgres functions' answers and throws when they cannot be read", async () => {
    const answer = (data: unknown, error: { message: string } | null = null) => createSupabaseLedger({ rpc: async () => ({ data, error }) });
    expect(await answer([{ allowed: true, reserved: 10 }]).reserve("d", 1, 5)).toBe(true);
    expect(await answer([{ allowed: false, reserved: 5 }]).reserve("d", 1, 5)).toBe(false);
    await expect(answer(null, { message: "down" }).reserve("d", 1, 5)).rejects.toThrow();
    await expect(answer([]).reserve("d", 1, 5)).rejects.toThrow();
  });
});

describe("intake guard", () => {
  it("allows a call, reserves the worst case, and gives the difference back once real usage is known", async () => {
    const { limiter, ledger } = fresh();
    const reserve = vi.spyOn(ledger, "reserve");
    const settle = vi.spyOn(ledger, "settle");
    const decision = await createIntakeGuard({ limiter, ledger, model: DEFAULT_GEMINI_MODEL, now: NOW }).check("ip");
    expect(decision.ok).toBe(true);
    const reserved = estimateWorstCaseMicroUsd(DEFAULT_GEMINI_MODEL);
    expect(reserve).toHaveBeenCalledWith("2026-12-21", reserved, DAILY_BUDGET_MICRO_USD);
    if (decision.ok) await decision.settle({ inputTokens: 1000, outputTokens: 500 });
    expect(settle).toHaveBeenCalledWith("2026-12-21", reserved, 1550);
  });

  it("keeps the full reservation when the call's usage is unknown, such as after a timeout", async () => {
    const { limiter, ledger } = fresh();
    const settle = vi.spyOn(ledger, "settle");
    const decision = await createIntakeGuard({ limiter, ledger, model: DEFAULT_GEMINI_MODEL, now: NOW }).check("ip");
    if (decision.ok) await decision.settle(undefined);
    expect(settle).not.toHaveBeenCalled();
  });

  it("limits each IP and tells it when to retry", async () => {
    const { limiter, ledger } = fresh();
    const guard = createIntakeGuard({ limiter, ledger, model: DEFAULT_GEMINI_MODEL, now: NOW });
    for (let i = 0; i < INTAKE_MAX_PER_WINDOW; i++) expect((await guard.check("a")).ok).toBe(true);
    expect(await guard.check("a")).toMatchObject({ ok: false, code: "rate_limited" });
    expect((await guard.check("b")).ok).toBe(true);
  });

  it("stops everyone once the day's $5 is reserved, and starts again the next day", async () => {
    const { limiter, ledger } = fresh();
    const cap = estimateWorstCaseMicroUsd(DEFAULT_GEMINI_MODEL);
    let day = "2026-12-21";
    const guard = createIntakeGuard({ limiter, ledger, model: DEFAULT_GEMINI_MODEL, now: () => new Date(`${day}T10:00:00Z`) });
    const tight: BudgetLedger = { reserve: (d, amount) => ledger.reserve(d, amount, cap), settle: ledger.settle };
    const limited = createIntakeGuard({ limiter, ledger: tight, model: DEFAULT_GEMINI_MODEL, now: () => new Date(`${day}T10:00:00Z`) });
    expect((await limited.check("a")).ok).toBe(true);
    expect(await limited.check("b")).toMatchObject({ ok: false, code: "budget_exhausted" });
    day = "2026-12-22";
    expect((await guard.check("c")).ok).toBe(true);
  });

  it("fails closed when the limiter or the ledger cannot be reached", async () => {
    const { limiter, ledger } = fresh();
    const brokenLimiter: RateLimiter = { check: async () => { throw new Error("db"); } };
    const brokenLedger: BudgetLedger = { reserve: async () => { throw new Error("db"); }, settle: async () => {} };
    expect(await createIntakeGuard({ limiter: brokenLimiter, ledger, model: DEFAULT_GEMINI_MODEL }).check("ip")).toMatchObject({ ok: false, code: "guard_unavailable" });
    expect(await createIntakeGuard({ limiter, ledger: brokenLedger, model: DEFAULT_GEMINI_MODEL }).check("ip")).toMatchObject({ ok: false, code: "guard_unavailable" });
  });

  it("switches intake off entirely when no shared limiter or ledger is configured", async () => {
    const { limiter, ledger } = fresh();
    for (const deps of [{ limiter: null, ledger }, { limiter, ledger: null }, { limiter: null, ledger: null }]) {
      expect(await buildIntakeGuard({ ...deps, model: DEFAULT_GEMINI_MODEL }).check("ip")).toMatchObject({ ok: false, code: "guard_unavailable" });
    }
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
