import { createHash } from "node:crypto";

export type GuardRefusal = "rate_limited" | "budget_exhausted" | "guard_unavailable";
export type GuardDecision = { ok: true } | { ok: false; code: GuardRefusal; retryAfterSec?: number };

export interface IntakeGuard {
  check(ipHash: string): Promise<GuardDecision>;
}

/** Hashes an IP with a salt so raw addresses are never stored or logged. */
export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Only platform-set headers are trusted. On Vercel the platform overwrites
 * x-forwarded-for, so its first entry is the real client. Elsewhere that header
 * is client-controlled, so it is ignored.
 */
export function getClientIp(headers: Headers, env: Record<string, string | undefined> = process.env): string {
  const vercel = headers.get("x-vercel-forwarded-for");
  if (vercel) return vercel.split(",")[0]?.trim() || "unknown";
  const real = headers.get("x-real-ip");
  if (real && env.VERCEL) return real.trim();
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded && env.VERCEL) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

interface DevGuardOptions {
  maxPerWindow: number;
  windowMs: number;
  maxPerDay: number;
  now?: () => number;
}

/**
 * In-memory limiter for local development ONLY. Serverless instances do not
 * share memory, so this cannot enforce a real limit in production.
 */
export function createDevGuard(options: DevGuardOptions): IntakeGuard {
  const now = options.now ?? (() => Date.now());
  const hits = new Map<string, number[]>();
  let dayKey = "";
  let dayCount = 0;

  return {
    async check(ipHash) {
      const t = now();
      const today = new Date(t).toISOString().slice(0, 10);
      if (today !== dayKey) {
        dayKey = today;
        dayCount = 0;
      }
      if (dayCount >= options.maxPerDay) return { ok: false, code: "budget_exhausted" };

      const recent = (hits.get(ipHash) ?? []).filter((ts) => t - ts < options.windowMs);
      if (recent.length >= options.maxPerWindow) {
        const oldest = recent[0] ?? t;
        return { ok: false, code: "rate_limited", retryAfterSec: Math.max(1, Math.ceil((oldest + options.windowMs - t) / 1000)) };
      }
      recent.push(t);
      hits.set(ipHash, recent);
      dayCount += 1;
      return { ok: true };
    },
  };
}

const failClosed: IntakeGuard = {
  async check() {
    return { ok: false, code: "guard_unavailable" };
  },
};

let devGuard: IntakeGuard | undefined;

/**
 * Production fails closed until the shared Postgres-backed limiter and daily
 * budget ledger exist (planned for the abuse-protection phase). Plain-English
 * intake is simply off there; the manual form is unaffected.
 */
export function getIntakeGuard(env: Record<string, string | undefined> = process.env): IntakeGuard {
  if (env.NODE_ENV === "production") return failClosed;
  devGuard ??= createDevGuard({ maxPerWindow: 8, windowMs: 10 * 60_000, maxPerDay: 200 });
  return devGuard;
}
