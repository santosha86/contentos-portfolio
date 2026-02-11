/**
 * AI Rate Limiting Tests
 */

import {
  checkRateLimit,
  recordAICall,
  getUsageStats,
  resetRateLimits,
  estimateCost,
  checkBudget,
  rateLimitStore,
  RATE_LIMIT_TIERS,
} from "@/lib/ai-rate-limit"

describe("AI Rate Limiting", () => {
  beforeEach(() => {
    // Clear the rate limit store before each test
    rateLimitStore.clear()
  })

  describe("checkRateLimit", () => {
    it("should allow first request", () => {
      const result = checkRateLimit("user-1")
      expect(result.allowed).toBe(true)
      expect(result.remaining.minute).toBe(RATE_LIMIT_TIERS.user.requestsPerMinute)
    })

    it("should track remaining requests", () => {
      recordAICall("user-1")
      const result = checkRateLimit("user-1")

      expect(result.allowed).toBe(true)
      expect(result.remaining.minute).toBe(RATE_LIMIT_TIERS.user.requestsPerMinute - 1)
    })

    it("should block when minute limit exceeded", () => {
      const config = RATE_LIMIT_TIERS.user
      for (let i = 0; i < config.requestsPerMinute; i++) {
        recordAICall("user-2")
      }

      const result = checkRateLimit("user-2")
      expect(result.allowed).toBe(false)
      expect(result.reason).toContain("per minute")
      expect(result.retryAfter).toBeGreaterThan(0)
    })

    it("should use different limits for different tiers", () => {
      const freeConfig = RATE_LIMIT_TIERS.free
      const adminConfig = RATE_LIMIT_TIERS.admin

      const freeResult = checkRateLimit("user-3", "free")
      const adminResult = checkRateLimit("user-4", "admin")

      expect(freeResult.remaining.minute).toBe(freeConfig.requestsPerMinute)
      expect(adminResult.remaining.minute).toBe(adminConfig.requestsPerMinute)
    })

    it("should default to user tier if invalid tier provided", () => {
      const result = checkRateLimit("user-5", "invalid-tier")
      expect(result.remaining.minute).toBe(RATE_LIMIT_TIERS.user.requestsPerMinute)
    })
  })

  describe("recordAICall", () => {
    it("should increment count", () => {
      recordAICall("user-10")
      const stats = getUsageStats("user-10")
      expect(stats.minute.count).toBe(1)
      expect(stats.hour.count).toBe(1)
      expect(stats.day.count).toBe(1)
    })

    it("should track tokens", () => {
      recordAICall("user-11", 1000, 0.01)
      const stats = getUsageStats("user-11")
      expect(stats.day.tokens).toBe(1000)
    })

    it("should track cost", () => {
      recordAICall("user-12", 1000, 0.05)
      const stats = getUsageStats("user-12")
      expect(stats.day.cost).toBe(0.05)
    })

    it("should accumulate multiple calls", () => {
      recordAICall("user-13", 500, 0.02)
      recordAICall("user-13", 750, 0.03)
      recordAICall("user-13", 250, 0.01)

      const stats = getUsageStats("user-13")
      expect(stats.day.count).toBe(3)
      expect(stats.day.tokens).toBe(1500)
      expect(stats.day.cost).toBeCloseTo(0.06)
    })
  })

  describe("getUsageStats", () => {
    it("should return zeros for new user", () => {
      const stats = getUsageStats("new-user")
      expect(stats.minute.count).toBe(0)
      expect(stats.hour.count).toBe(0)
      expect(stats.day.count).toBe(0)
    })

    it("should return accurate stats after calls", () => {
      recordAICall("user-20", 2000, 0.1)
      recordAICall("user-20", 1000, 0.05)

      const stats = getUsageStats("user-20")
      expect(stats.day.count).toBe(2)
      expect(stats.day.tokens).toBe(3000)
      expect(stats.day.cost).toBeCloseTo(0.15)
    })
  })

  describe("resetRateLimits", () => {
    it("should clear all limits for a user", () => {
      recordAICall("user-30", 1000, 0.05)
      recordAICall("user-30", 1000, 0.05)

      const beforeReset = getUsageStats("user-30")
      expect(beforeReset.day.count).toBe(2)

      resetRateLimits("user-30")

      const afterReset = getUsageStats("user-30")
      expect(afterReset.day.count).toBe(0)
    })

    it("should not affect other users", () => {
      recordAICall("user-31", 1000, 0.05)
      recordAICall("user-32", 2000, 0.10)

      resetRateLimits("user-31")

      const user31Stats = getUsageStats("user-31")
      const user32Stats = getUsageStats("user-32")

      expect(user31Stats.day.count).toBe(0)
      expect(user32Stats.day.count).toBe(1)
    })
  })

  describe("estimateCost", () => {
    it("should calculate cost correctly", () => {
      // 1000 input tokens, 500 output tokens
      // Input: 1000/1000000 * 3 = 0.003
      // Output: 500/1000000 * 15 = 0.0075
      // Total: 0.0105
      const cost = estimateCost(1000, 500)
      expect(cost).toBeCloseTo(0.0105, 4)
    })

    it("should return 0 for 0 tokens", () => {
      const cost = estimateCost(0, 0)
      expect(cost).toBe(0)
    })

    it("should handle large token counts", () => {
      // 1 million input, 1 million output
      // Input: 1 * 3 = 3
      // Output: 1 * 15 = 15
      // Total: 18
      const cost = estimateCost(1000000, 1000000)
      expect(cost).toBe(18)
    })
  })

  describe("checkBudget", () => {
    it("should allow if sufficient budget", () => {
      const result = checkBudget("user-40", 1000, 500)
      expect(result.allowed).toBe(true)
      expect(result.estimatedCost).toBeCloseTo(0.0105, 4)
      expect(result.remainingBudget).toBe(RATE_LIMIT_TIERS.user.maxCostPerDay)
    })

    it("should deny if budget exceeded", () => {
      // Record calls until budget is almost exhausted
      const config = RATE_LIMIT_TIERS.free
      recordAICall("user-41", 0, config.maxCostPerDay)

      const result = checkBudget("user-41", 1000000, 100000, "free")
      expect(result.allowed).toBe(false)
      expect(result.remainingBudget).toBe(0)
    })

    it("should track remaining budget", () => {
      recordAICall("user-42", 0, 0.5)

      const result = checkBudget("user-42", 1000, 500)
      expect(result.remainingBudget).toBeCloseTo(RATE_LIMIT_TIERS.user.maxCostPerDay - 0.5)
    })
  })

  describe("Cost-based rate limiting", () => {
    it("should block when cost limit reached", () => {
      const config = RATE_LIMIT_TIERS.user
      // Record call with cost at limit
      recordAICall("user-50", 0, config.maxCostPerDay)

      const result = checkRateLimit("user-50")
      expect(result.allowed).toBe(false)
      expect(result.reason).toContain("Cost limit")
    })
  })

  describe("Tier configurations", () => {
    it("should have free tier with lowest limits", () => {
      const free = RATE_LIMIT_TIERS.free
      const user = RATE_LIMIT_TIERS.user
      const admin = RATE_LIMIT_TIERS.admin

      expect(free.requestsPerMinute).toBeLessThan(user.requestsPerMinute)
      expect(user.requestsPerMinute).toBeLessThan(admin.requestsPerMinute)
    })

    it("should have admin tier with highest limits", () => {
      const admin = RATE_LIMIT_TIERS.admin
      expect(admin.requestsPerDay).toBe(2000)
      expect(admin.maxCostPerDay).toBe(10.0)
    })

    it("should have all required fields in each tier", () => {
      for (const [, config] of Object.entries(RATE_LIMIT_TIERS)) {
        expect(config).toHaveProperty("requestsPerMinute")
        expect(config).toHaveProperty("requestsPerHour")
        expect(config).toHaveProperty("requestsPerDay")
        expect(config).toHaveProperty("maxTokensPerDay")
        expect(config).toHaveProperty("maxCostPerDay")
      }
    })
  })
})
