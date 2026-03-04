// ─────────────────────────────────────────────────────────────
//  In-memory rate limiter — per-IP sliding window.
//  MVP: resets on server restart; good enough for development
//  and light production. Use Redis for multi-instance deployments.
// ─────────────────────────────────────────────────────────────

interface RateLimitEntry {
  count: number
  resetAt: number // epoch ms
}

const store = new Map<string, RateLimitEntry>()

/**
 * Check and increment rate limit for a given IP.
 * @param ip      The client IP string
 * @param limit   Max requests per window
 * @param windowMs Window size in milliseconds (default 60 s)
 * @throws H3Error 429 if over limit
 */
export function checkRateLimit(
  ip: string,
  limit: number,
  windowMs = 60_000,
): void {
  const now = Date.now()
  const entry = store.get(ip)

  if (!entry || now > entry.resetAt) {
    // Fresh window
    store.set(ip, { count: 1, resetAt: now + windowMs })
    return
  }

  entry.count += 1

  if (entry.count > limit) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000)
    throw createError({
      statusCode: 429,
      statusMessage: `Rate limit exceeded. Try again in ${retryAfterSec} seconds.`,
      data: { retryAfter: retryAfterSec },
    })
  }
}

// Periodically prune expired entries (every 5 min)
setInterval(
  () => {
    const now = Date.now()
    for (const [key, entry] of store.entries()) {
      if (now > entry.resetAt) store.delete(key)
    }
  },
  5 * 60 * 1000,
)
