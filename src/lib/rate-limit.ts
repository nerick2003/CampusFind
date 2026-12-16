/**
 * Simple in-memory fixed-window rate limiter, keyed per user.
 *
 * Limits are per server instance: good enough to stop one account from hammering a paid AI key
 * on a single server. On multi-instance/serverless hosting, back this with a shared store
 * (e.g. Redis / Upstash) for a strict global limit.
 */
type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
const MAX_TRACKED_KEYS = 10_000

export const checkRateLimit = (key: string, limit: number, windowMs: number) => {
  const now = Date.now()

  if (buckets.size > MAX_TRACKED_KEYS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
  }

  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfterSeconds: 0 }
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) }
  }
  bucket.count += 1
  return { ok: true, retryAfterSeconds: 0 }
}
