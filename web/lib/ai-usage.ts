/**
 * AI Usage Tracking Library
 *
 * Tracks Claude API usage including:
 * - Token counts (input/output)
 * - Cost calculations
 * - Per-user rate limiting
 *
 * @module lib/ai-usage
 */

import { supabaseAdmin } from "./supabase"

// ============================================================================
// Types
// ============================================================================

export interface AIUsageRecord {
  userId: string
  endpoint: string
  model: string
  inputTokens: number
  outputTokens: number
  costCents: number
  durationMs?: number
  requestId?: string
  success: boolean
  errorMessage?: string
}

export interface AIUsageSummary {
  totalRequests: number
  totalInputTokens: number
  totalOutputTokens: number
  totalTokens: number
  totalCostCents: number
  avgDurationMs: number
  successRate: number
}

export interface RateLimitStatus {
  isLimited: boolean
  reason: string | null
  currentValue: number
  limitValue: number
  resetAt: Date | null
}

// ============================================================================
// Cost Configuration
// ============================================================================

/**
 * Claude model pricing (per 1M tokens, in USD)
 * Updated: February 2026
 */
export const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  // Claude 4 Opus
  "claude-opus-4-5-20251101": { input: 15.0, output: 75.0 },
  // Claude 4 Sonnet
  "claude-sonnet-4-20250514": { input: 3.0, output: 15.0 },
  // Claude 3.5 Sonnet (legacy)
  "claude-3-5-sonnet-20241022": { input: 3.0, output: 15.0 },
  // Claude 3.5 Haiku
  "claude-3-5-haiku-20241022": { input: 0.8, output: 4.0 },
  // Default fallback
  "default": { input: 3.0, output: 15.0 },
}

/**
 * Calculate cost in cents for a request
 */
export function calculateCostCents(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = MODEL_PRICING[model] || MODEL_PRICING["default"]

  // Convert from per-million to actual cost, then to cents
  const inputCost = (inputTokens / 1_000_000) * pricing.input
  const outputCost = (outputTokens / 1_000_000) * pricing.output
  const totalUSD = inputCost + outputCost

  // Convert to cents and round up
  return Math.ceil(totalUSD * 100)
}

// ============================================================================
// Usage Recording
// ============================================================================

/**
 * Record AI usage to database
 */
export async function recordAIUsage(record: AIUsageRecord): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("record_ai_usage", {
      p_user_id: record.userId,
      p_endpoint: record.endpoint,
      p_model: record.model,
      p_input_tokens: record.inputTokens,
      p_output_tokens: record.outputTokens,
      p_cost_cents: record.costCents,
      p_duration_ms: record.durationMs || null,
      p_request_id: record.requestId || null,
      p_success: record.success,
      p_error_message: record.errorMessage || null,
    })

    if (error) {
      console.error("Error recording AI usage:", error)
      return null
    }

    return data
  } catch (err) {
    console.error("Exception recording AI usage:", err)
    return null
  }
}

/**
 * Record usage from Anthropic API response
 */
export async function recordAnthropicUsage(
  userId: string,
  endpoint: string,
  response: {
    model: string
    usage?: {
      input_tokens: number
      output_tokens: number
    }
  },
  durationMs?: number,
  requestId?: string
): Promise<string | null> {
  const inputTokens = response.usage?.input_tokens || 0
  const outputTokens = response.usage?.output_tokens || 0
  const costCents = calculateCostCents(response.model, inputTokens, outputTokens)

  return recordAIUsage({
    userId,
    endpoint,
    model: response.model,
    inputTokens,
    outputTokens,
    costCents,
    durationMs,
    requestId,
    success: true,
  })
}

/**
 * Record a failed AI request
 */
export async function recordAIError(
  userId: string,
  endpoint: string,
  model: string,
  errorMessage: string,
  durationMs?: number
): Promise<string | null> {
  return recordAIUsage({
    userId,
    endpoint,
    model,
    inputTokens: 0,
    outputTokens: 0,
    costCents: 0,
    durationMs,
    success: false,
    errorMessage,
  })
}

// ============================================================================
// Rate Limiting
// ============================================================================

/**
 * Check if user is rate limited
 */
export async function checkRateLimit(
  userId: string,
  checkType: "request" | "tokens" | "cost" = "request"
): Promise<RateLimitStatus> {
  try {
    const { data, error } = await supabaseAdmin.rpc("check_ai_rate_limit", {
      p_user_id: userId,
      p_check_type: checkType,
    })

    if (error) {
      console.error("Error checking rate limit:", error)
      // Fail open to prevent blocking users
      return {
        isLimited: false,
        reason: null,
        currentValue: 0,
        limitValue: 0,
        resetAt: null,
      }
    }

    const result = data?.[0]
    if (!result) {
      return {
        isLimited: false,
        reason: null,
        currentValue: 0,
        limitValue: 0,
        resetAt: null,
      }
    }

    return {
      isLimited: result.is_limited || false,
      reason: result.reason || null,
      currentValue: result.current_value || 0,
      limitValue: result.limit_value || 0,
      resetAt: result.reset_at ? new Date(result.reset_at) : null,
    }
  } catch (err) {
    console.error("Exception checking rate limit:", err)
    // Fail open
    return {
      isLimited: false,
      reason: null,
      currentValue: 0,
      limitValue: 0,
      resetAt: null,
    }
  }
}

/**
 * Check all rate limits for a user
 */
export async function checkAllRateLimits(userId: string): Promise<{
  isLimited: boolean
  reason: string | null
  resetAt: Date | null
}> {
  // Check request limit first (most common)
  const requestLimit = await checkRateLimit(userId, "request")
  if (requestLimit.isLimited) {
    return {
      isLimited: true,
      reason: requestLimit.reason,
      resetAt: requestLimit.resetAt,
    }
  }

  // Check cost limit
  const costLimit = await checkRateLimit(userId, "cost")
  if (costLimit.isLimited) {
    return {
      isLimited: true,
      reason: costLimit.reason,
      resetAt: costLimit.resetAt,
    }
  }

  return {
    isLimited: false,
    reason: null,
    resetAt: null,
  }
}

// ============================================================================
// Usage Queries
// ============================================================================

/**
 * Get usage summary for a user
 */
export async function getUsageSummary(
  userId: string,
  startDate?: Date,
  endDate?: Date
): Promise<AIUsageSummary | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("get_ai_usage_summary", {
      p_user_id: userId,
      p_start_date: startDate?.toISOString() || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      p_end_date: endDate?.toISOString() || new Date().toISOString(),
    })

    if (error) {
      console.error("Error getting usage summary:", error)
      return null
    }

    const result = data?.[0]
    if (!result) {
      return {
        totalRequests: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalTokens: 0,
        totalCostCents: 0,
        avgDurationMs: 0,
        successRate: 100,
      }
    }

    return {
      totalRequests: Number(result.total_requests) || 0,
      totalInputTokens: Number(result.total_input_tokens) || 0,
      totalOutputTokens: Number(result.total_output_tokens) || 0,
      totalTokens: Number(result.total_tokens) || 0,
      totalCostCents: Number(result.total_cost_cents) || 0,
      avgDurationMs: Number(result.avg_duration_ms) || 0,
      successRate: Number(result.success_rate) || 100,
    }
  } catch (err) {
    console.error("Exception getting usage summary:", err)
    return null
  }
}

/**
 * Get today's usage for a user
 */
export async function getTodayUsage(userId: string): Promise<AIUsageSummary | null> {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  return getUsageSummary(userId, startOfDay)
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Format cost in cents to USD string
 */
export function formatCost(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

/**
 * Format token count with K/M suffix
 */
export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}K`
  }
  return tokens.toString()
}

/**
 * Get remaining time until reset
 */
export function getTimeUntilReset(resetAt: Date): string {
  const now = new Date()
  const diffMs = resetAt.getTime() - now.getTime()

  if (diffMs <= 0) return "now"

  const diffMins = Math.ceil(diffMs / 60000)
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""}`

  const diffHours = Math.ceil(diffMins / 60)
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""}`

  const diffDays = Math.ceil(diffHours / 24)
  return `${diffDays} day${diffDays > 1 ? "s" : ""}`
}
