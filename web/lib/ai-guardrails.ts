/**
 * AI Guardrails Library
 *
 * Provides Higher-Order Functions (HOF) to wrap AI API calls with:
 * - Rate limiting (per-minute, per-hour, per-day)
 * - Usage tracking (tokens, cost)
 * - Error handling
 * - Request timing
 *
 * Usage:
 * ```typescript
 * // In your API route
 * const result = await withAIGuardrails(
 *   userId,
 *   "generate/content",
 *   async () => {
 *     return await anthropic.messages.create({ ... })
 *   }
 * )
 * ```
 *
 * @module lib/ai-guardrails
 */

import { NextResponse } from "next/server"
import {
  checkAllRateLimits,
  recordAnthropicUsage,
  recordAIError,
  calculateCostCents,
  getTimeUntilReset,
} from "./ai-usage"

// ============================================================================
// Types
// ============================================================================

export interface GuardrailsOptions {
  /** Skip rate limit check (use with caution) */
  skipRateLimit?: boolean
  /** Custom request ID for correlation */
  requestId?: string
  /** Model name override (for pre-calculation) */
  model?: string
}

export interface GuardrailsResult<T> {
  success: boolean
  data?: T
  error?: string
  rateLimited?: boolean
  resetAt?: Date
  usageId?: string
  durationMs?: number
}

export interface AnthropicResponse {
  model: string
  usage?: {
    input_tokens: number
    output_tokens: number
  }
  content: Array<{ type: string; text?: string }>
}

// ============================================================================
// Main Guardrails Function
// ============================================================================

/**
 * Wrap an AI API call with guardrails (rate limiting, usage tracking, error handling)
 *
 * @param userId - The user making the request
 * @param endpoint - The API endpoint name (e.g., "generate/content")
 * @param aiCall - Async function that makes the AI API call
 * @param options - Optional configuration
 * @returns GuardrailsResult with data or error
 */
export async function withAIGuardrails<T extends AnthropicResponse>(
  userId: string,
  endpoint: string,
  aiCall: () => Promise<T>,
  options?: GuardrailsOptions
): Promise<GuardrailsResult<T>> {
  const startTime = Date.now()

  try {
    // Step 1: Check rate limits (unless skipped)
    if (!options?.skipRateLimit) {
      const rateLimitStatus = await checkAllRateLimits(userId)

      if (rateLimitStatus.isLimited) {
        return {
          success: false,
          error: rateLimitStatus.reason || "Rate limit exceeded",
          rateLimited: true,
          resetAt: rateLimitStatus.resetAt || undefined,
        }
      }
    }

    // Step 2: Execute the AI call
    const response = await aiCall()
    const durationMs = Date.now() - startTime

    // Step 3: Record usage
    const usageId = await recordAnthropicUsage(
      userId,
      endpoint,
      response,
      durationMs,
      options?.requestId
    )

    return {
      success: true,
      data: response,
      usageId: usageId || undefined,
      durationMs,
    }
  } catch (error) {
    const durationMs = Date.now() - startTime
    const errorMessage = error instanceof Error ? error.message : "Unknown error"

    // Record the error
    await recordAIError(
      userId,
      endpoint,
      options?.model || "unknown",
      errorMessage,
      durationMs
    )

    // Check for specific Anthropic errors
    if (errorMessage.includes("rate_limit")) {
      return {
        success: false,
        error: "Anthropic API rate limit exceeded. Please try again later.",
        rateLimited: true,
        durationMs,
      }
    }

    if (errorMessage.includes("insufficient_quota") || errorMessage.includes("credit")) {
      return {
        success: false,
        error: "AI service quota exceeded. Please contact support.",
        durationMs,
      }
    }

    return {
      success: false,
      error: `AI request failed: ${errorMessage}`,
      durationMs,
    }
  }
}

// ============================================================================
// Response Helpers
// ============================================================================

/**
 * Create a NextResponse for rate limit errors
 */
export function rateLimitResponse(
  reason: string,
  resetAt?: Date
): NextResponse {
  const headers: Record<string, string> = {
    "X-RateLimit-Limited": "true",
  }

  if (resetAt) {
    headers["X-RateLimit-Reset"] = resetAt.toISOString()
    headers["Retry-After"] = String(Math.ceil((resetAt.getTime() - Date.now()) / 1000))
  }

  const message = resetAt
    ? `${reason} Try again in ${getTimeUntilReset(resetAt)}.`
    : reason

  return NextResponse.json(
    { error: message, rateLimited: true },
    { status: 429, headers }
  )
}

/**
 * Create a NextResponse for AI errors
 */
export function aiErrorResponse(
  error: string,
  status: number = 500
): NextResponse {
  return NextResponse.json({ error }, { status })
}

// ============================================================================
// Convenience Wrappers
// ============================================================================

/**
 * Extract text content from Anthropic response
 */
export function extractTextContent(response: AnthropicResponse): string {
  const textBlock = response.content.find((c) => c.type === "text")
  return textBlock?.text?.trim() || ""
}

/**
 * Check if response contains text content
 */
export function hasTextContent(response: AnthropicResponse): boolean {
  return response.content.some((c) => c.type === "text" && c.text)
}

// ============================================================================
// Cost Estimation
// ============================================================================

/**
 * Estimate cost before making a request (for pre-flight checks)
 *
 * @param model - The model to use
 * @param estimatedInputTokens - Estimated input token count
 * @param estimatedOutputTokens - Estimated output token count
 * @returns Estimated cost in cents
 */
export function estimateCost(
  model: string,
  estimatedInputTokens: number,
  estimatedOutputTokens: number
): number {
  return calculateCostCents(model, estimatedInputTokens, estimatedOutputTokens)
}

/**
 * Estimate tokens from text (rough approximation)
 * Rule of thumb: ~4 characters per token for English
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

// ============================================================================
// Middleware Pattern (Alternative)
// ============================================================================

/**
 * Create a guardrailed AI client factory
 *
 * Usage:
 * ```typescript
 * const guardrailedCall = createGuardrailedCall(userId, "generate/content")
 * const response = await guardrailedCall(() => anthropic.messages.create({ ... }))
 * ```
 */
export function createGuardrailedCall(userId: string, endpoint: string) {
  return async <T extends AnthropicResponse>(
    aiCall: () => Promise<T>,
    options?: GuardrailsOptions
  ): Promise<GuardrailsResult<T>> => {
    return withAIGuardrails(userId, endpoint, aiCall, options)
  }
}

// ============================================================================
// Batch Processing Support
// ============================================================================

/**
 * Process multiple AI calls with shared guardrails
 * Useful for batch content generation
 */
export async function withBatchGuardrails<T extends AnthropicResponse>(
  userId: string,
  endpoint: string,
  aiCalls: Array<() => Promise<T>>,
  options?: GuardrailsOptions & { stopOnError?: boolean }
): Promise<Array<GuardrailsResult<T>>> {
  const results: Array<GuardrailsResult<T>> = []

  // Check rate limit once before batch
  if (!options?.skipRateLimit) {
    const rateLimitStatus = await checkAllRateLimits(userId)
    if (rateLimitStatus.isLimited) {
      // Return rate limit error for all calls
      return aiCalls.map(() => ({
        success: false,
        error: rateLimitStatus.reason || "Rate limit exceeded",
        rateLimited: true,
        resetAt: rateLimitStatus.resetAt || undefined,
      }))
    }
  }

  // Process each call
  for (let i = 0; i < aiCalls.length; i++) {
    // Re-check rate limit between calls
    if (i > 0 && !options?.skipRateLimit) {
      const rateLimitStatus = await checkAllRateLimits(userId)
      if (rateLimitStatus.isLimited) {
        // Add rate limit error for remaining calls
        for (let j = i; j < aiCalls.length; j++) {
          results.push({
            success: false,
            error: rateLimitStatus.reason || "Rate limit exceeded",
            rateLimited: true,
            resetAt: rateLimitStatus.resetAt || undefined,
          })
        }
        break
      }
    }

    const result = await withAIGuardrails(
      userId,
      endpoint,
      aiCalls[i],
      { ...options, skipRateLimit: true } // Already checked
    )

    results.push(result)

    // Stop on error if requested
    if (!result.success && options?.stopOnError) {
      // Add placeholder errors for remaining calls
      for (let j = i + 1; j < aiCalls.length; j++) {
        results.push({
          success: false,
          error: "Batch processing stopped due to previous error",
        })
      }
      break
    }
  }

  return results
}
