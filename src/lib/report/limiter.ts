export type LimitDecision = { ok: true } | { ok: false; retryAfterSec: number };

export interface RateLimiter {
  check(bucket: string, ipHash: string, max: number, windowSec: number): Promise<LimitDecision>;
}

export interface RpcClientLike {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

/** Shared limiter backed by the atomic check_rate_limit() function in Postgres. */
export function createSupabaseRateLimiter(client: RpcClientLike): RateLimiter {
  return {
    async check(bucket, ipHash, max, windowSec) {
      const { data, error } = await client.rpc("check_rate_limit", {
        p_bucket: bucket,
        p_ip_hash: ipHash,
        p_max: max,
        p_window_seconds: windowSec,
      });
      if (error) throw new Error("rate limit check failed");
      const row = (Array.isArray(data) ? data[0] : data) as { allowed?: boolean; retry_after?: number } | null;
      if (!row || typeof row.allowed !== "boolean") throw new Error("rate limit check returned no result");
      return row.allowed ? { ok: true } : { ok: false, retryAfterSec: Math.max(1, Number(row.retry_after) || 1) };
    },
  };
}

/** Per-process limiter for local development only. */
const globalForLimits = globalThis as typeof globalThis & { __inferrioDevHits?: Map<string, number[]> };

export function createMemoryRateLimiter(now: () => number = () => Date.now(), hits: Map<string, number[]> = (globalForLimits.__inferrioDevHits ??= new Map())): RateLimiter {
  return {
    async check(bucket, ipHash, max, windowSec) {
      const key = `${bucket}:${ipHash}`;
      const t = now();
      const recent = (hits.get(key) ?? []).filter((ts) => t - ts < windowSec * 1000);
      if (recent.length >= max) {
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil(((recent[0] ?? t) + windowSec * 1000 - t) / 1000)) };
      }
      recent.push(t);
      hits.set(key, recent);
      return { ok: true };
    },
  };
}
