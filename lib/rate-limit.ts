import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

let cached: Ratelimit | null = null

export function getOrgRateLimiter() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) {
    return null
  }
  if (!cached) {
    cached = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(60, "1 m"),
      prefix: "dm_saas",
    })
  }
  return cached
}
