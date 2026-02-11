/**
 * AI Rate Limiting
 *
 * Basic rate limiting for AI API calls to prevent cost explosion during testing.
 * Uses in-memory storage with cleanup - suitable for development/testing.
 * Production should use Redis or database-backed storage.
 *
 * Features:
 * - Per-user rate limiting
 * - Per-endpoint rate limiting
 * - Configurable limits per tier
 * - Cost estimation tracking
 *
 * @see DELIVERY_TRACKER.csv P4B-11
 */

// Rate limit configuration per user tier
export interface RateLimitConfig {
  requestsPerMinute: number
  requestsPerHour: number
  requestsPerDay: number
  maxTokensPerDay: number
  maxCostPerDay: number // in USD
}

// Rate limit tiers
export const RATE_LIMIT_TIERS: Record<string, RateLimitConfig> = {
  free: {
    requestsPerMinute: 5,
    requestsPerHour: 30,
    requestsPerDay: 100,
    maxTokensPerDay: 50000,
    maxCostPerDay: 0.5,
  },
  user: {
    requestsPerMinute: 10,
    requestsPerHour: 100,
    requestsPerDay: 500,
    maxTokensPerDay: 200000,
    maxCostPerDay: 2.0,
  },
  admin: {
    requestsPerMinute: 30,
    requestsPerHour: 500,
    requestsPerDay: 2000,
    maxTokensPerDay: 1000000,
    maxCostPerDay: 10.0,
  },
}

// In-memory rate limit store
// Key format: "userId:window" -> { count, firstRequest }
interface RateLimitEntry {
  count: number
  tokens: number
  cost: number
  firstRequest: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

// Cleanup interval (5 minutes)
const CLEANUP_INTERVAL = 5 * 60 * 1000

// Window durations in milliseconds
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// Cleanup old entries periodically
let cleanupTimer: NodeJS.Timeout | null = null

function startCleanup() {
  if (cleanupTimer) return

  cleanupTimer = setInterval(() => {
    const now = Date.now()
    // Use forEach instead of for-of to avoid downlevelIteration requirement
    const keysToDelete: string[] = []
    rateLimitStore.forEach((entry, key) => {
      // Remove entries older than 24 hours
      if (now - entry.firstRequest > DAY) {
        keysToDelete.push(key)
      }
    })
    keysToDelete.forEach((key) => rateLimitStore.delete(key))
  }, CLEANUP_INTERVAL)
}

// Start cleanup on module load
if (typeof window === "undefined") {
  // Only run on server side
  startCleanup()
}

/**
 * Get rate limit key for a specific window
 */
function getRateLimitKey(userId: string, window: "minute" | "hour" | "day"): string {
  const now = Date.now()
  const windowSize = window === "minute" ? MINUTE : window === "hour" ? HOUR : DAY
  const windowStart = Math.floor(now / windowSize) * windowSize
  return `${userId}:${window}:${windowStart}`
}

/**
 * Get or create rate limit entry
 */
function getOrCreateEntry(key: string): RateLimitEntry {
  const existing = rateLimitStore.get(key)
  if (existing) return existing

  const entry: RateLimitEntry = {
    count: 0,
    tokens: 0,
    cost: 0,
    firstRequest: Date.now(),
  }
  rateLimitStore.set(key, entry)
  return entry
}

/**
 * Check if a user is rate limited
 */
export interface RateLimitCheck {
  allowed: boolean
  remaining: {
    minute: number
    hour: number
    day: number
  }
  resetAt: {
    minute: number
    hour: number
    day: number
  }
  reason?: string
  retryAfter?: number // seconds
}

export function checkRateLimit(
  userId: string,
  tier: string = "user"
): RateLimitCheck {
  const config = RATE_LIMIT_TIERS[tier] || RATE_LIMIT_TIERS.user
  const now = Date.now()

  // Get entries for each window
  const minuteKey = getRateLimitKey(userId, "minute")
  const hourKey = getRateLimitKey(userId, "hour")
  const dayKey = getRateLimitKey(userId, "day")

  const minuteEntry = getOrCreateEntry(minuteKey)
  const hourEntry = getOrCreateEntry(hourKey)
  const dayEntry = getOrCreateEntry(dayKey)

  // Calculate remaining
  const remaining = {
    minute: Math.max(0, config.requestsPerMinute - minuteEntry.count),
    hour: Math.max(0, config.requestsPerHour - hourEntry.count),
    day: Math.max(0, config.requestsPerDay - dayEntry.count),
  }

  // Calculate reset times
  const resetAt = {
    minute: minuteEntry.firstRequest + MINUTE,
    hour: hourEntry.firstRequest + HOUR,
    day: dayEntry.firstRequest + DAY,
  }

  // Check limits
  if (minuteEntry.count >= config.requestsPerMinute) {
    return {
      allowed: false,
      remaining,
      resetAt,
      reason: "Rate limit exceeded: too many requests per minute",
      retryAfter: Math.ceil((resetAt.minute - now) / 1000),
    }
  }

  if (hourEntry.count >= config.requestsPerHour) {
    return {
      allowed: false,
      remaining,
      resetAt,
      reason: "Rate limit exceeded: too many requests per hour",
      retryAfter: Math.ceil((resetAt.hour - now) / 1000),
    }
  }

  if (dayEntry.count >= config.requestsPerDay) {
    return {
      allowed: false,
      remaining,
      resetAt,
      reason: "Rate limit exceeded: daily limit reached",
      retryAfter: Math.ceil((resetAt.day - now) / 1000),
    }
  }

  // Check cost limit
  if (dayEntry.cost >= config.maxCostPerDay) {
    return {
      allowed: false,
      remaining,
      resetAt,
      reason: "Cost limit exceeded: daily budget reached",
      retryAfter: Math.ceil((resetAt.day - now) / 1000),
    }
  }

  return {
    allowed: true,
    remaining,
    resetAt,
  }
}

/**
 * Record an AI API call
 */
export function recordAICall(
  userId: string,
  tokens: number = 0,
  cost: number = 0
): void {
  // Update all windows
  const minuteKey = getRateLimitKey(userId, "minute")
  const hourKey = getRateLimitKey(userId, "hour")
  const dayKey = getRateLimitKey(userId, "day")

  const minuteEntry = getOrCreateEntry(minuteKey)
  const hourEntry = getOrCreateEntry(hourKey)
  const dayEntry = getOrCreateEntry(dayKey)

  minuteEntry.count++
  minuteEntry.tokens += tokens
  minuteEntry.cost += cost

  hourEntry.count++
  hourEntry.tokens += tokens
  hourEntry.cost += cost

  dayEntry.count++
  dayEntry.tokens += tokens
  dayEntry.cost += cost
}

/**
 * Get usage statistics for a user
 */
export interface UsageStats {
  minute: { count: number; tokens: number; cost: number }
  hour: { count: number; tokens: number; cost: number }
  day: { count: number; tokens: number; cost: number }
}

export function getUsageStats(userId: string): UsageStats {
  const minuteKey = getRateLimitKey(userId, "minute")
  const hourKey = getRateLimitKey(userId, "hour")
  const dayKey = getRateLimitKey(userId, "day")

  const minuteEntry = rateLimitStore.get(minuteKey)
  const hourEntry = rateLimitStore.get(hourKey)
  const dayEntry = rateLimitStore.get(dayKey)

  return {
    minute: {
      count: minuteEntry?.count || 0,
      tokens: minuteEntry?.tokens || 0,
      cost: minuteEntry?.cost || 0,
    },
    hour: {
      count: hourEntry?.count || 0,
      tokens: hourEntry?.tokens || 0,
      cost: hourEntry?.cost || 0,
    },
    day: {
      count: dayEntry?.count || 0,
      tokens: dayEntry?.tokens || 0,
      cost: dayEntry?.cost || 0,
    },
  }
}

/**
 * Reset rate limits for a user (admin function)
 */
export function resetRateLimits(userId: string): void {
  // Clear all entries for this user
  // Use forEach instead of for-of to avoid downlevelIteration requirement
  const keysToDelete: string[] = []
  rateLimitStore.forEach((_, key) => {
    if (key.startsWith(`${userId}:`)) {
      keysToDelete.push(key)
    }
  })
  keysToDelete.forEach((key) => rateLimitStore.delete(key))
}

/**
 * Estimate cost for an AI call
 * Based on Claude Sonnet pricing: ~$3 per million input tokens, ~$15 per million output tokens
 */
export function estimateCost(inputTokens: number, outputTokens: number): number {
  const inputCost = (inputTokens / 1000000) * 3
  const outputCost = (outputTokens / 1000000) * 15
  return inputCost + outputCost
}

/**
 * Check if user has sufficient budget for estimated tokens
 */
export function checkBudget(
  userId: string,
  estimatedInputTokens: number,
  estimatedOutputTokens: number,
  tier: string = "user"
): { allowed: boolean; estimatedCost: number; remainingBudget: number } {
  const config = RATE_LIMIT_TIERS[tier] || RATE_LIMIT_TIERS.user
  const estimatedCost = estimateCost(estimatedInputTokens, estimatedOutputTokens)
  const stats = getUsageStats(userId)
  const remainingBudget = Math.max(0, config.maxCostPerDay - stats.day.cost)

  return {
    allowed: remainingBudget >= estimatedCost,
    estimatedCost,
    remainingBudget,
  }
}

// Export for testing
export { rateLimitStore, MINUTE, HOUR, DAY }
