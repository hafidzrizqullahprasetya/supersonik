import type { MiddlewareHandler } from "hono";

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

interface BucketEntry {
  timestamps: number[];
}

export function createRateLimiter({ windowMs, maxRequests }: RateLimitOptions): MiddlewareHandler {
  const buckets = new Map<string, BucketEntry>();

  return async (c, next) => {
    const now = Date.now();
    const clientIp =
      c.req.header("cf-connecting-ip") ||
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    const entry = buckets.get(clientIp) ?? { timestamps: [] };
    const cutoff = now - windowMs;
    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

    if (entry.timestamps.length >= maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      c.header("Retry-After", String(retryAfterSec));
      return c.json(
        { error: "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi." },
        429,
      );
    }

    entry.timestamps.push(now);
    buckets.set(clientIp, entry);

    // Opportunistic sweep to bound memory under distributed probes.
    if (buckets.size > 1000) {
      for (const [ip, item] of buckets.entries()) {
        if (item.timestamps.every((ts) => ts <= cutoff)) {
          buckets.delete(ip);
        }
      }
    }

    await next();
  };
}
