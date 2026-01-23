/**
 * Rate Limiting Helper Functions
 *
 * Provides login rate limiting to prevent brute-force attacks.
 * Uses database for distributed rate limiting across instances.
 *
 * Per Architecture Review 2.1: 5 attempts per 15 minutes
 *
 * @module lib/rate-limit
 */

import { supabaseAdmin } from "./supabase"

// ============================================================================
// Configuration
// ============================================================================

/**
 * Rate limit configuration
 */
export const RATE_LIMIT_CONFIG = {
  /** Maximum failed login attempts before rate limiting */
  maxAttempts: 5,
  /** Time window in minutes for rate limiting */
  windowMinutes: 15,
  /** How long to keep attempt records (for cleanup) */
  retentionHours: 24,
}

// ============================================================================
// Types
// ============================================================================

export interface LoginAttempt {
  id: string
  email: string
  ipAddress: string | null
  userAgent: string | null
  success: boolean
  attemptedAt: string
}

export interface RateLimitStatus {
  isLimited: boolean
  remainingAttempts: number
  resetAt: Date | null
}

// ============================================================================
// Rate Limit Functions
// ============================================================================

/**
 * Check if login is rate limited
 *
 * @param email - The email being used for login
 * @param ipAddress - Optional client IP address
 * @returns True if rate limited (too many attempts)
 */
export async function isLoginRateLimited(
  email: string,
  ipAddress?: string
): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin.rpc("is_login_rate_limited", {
      p_email: email,
      p_ip_address: ipAddress || null,
      p_max_attempts: RATE_LIMIT_CONFIG.maxAttempts,
      p_window_minutes: RATE_LIMIT_CONFIG.windowMinutes,
    })

    if (error) {
      console.error("Rate limit check error:", error)
      // Fail open to prevent lockout
      return false
    }

    return data === true
  } catch (err) {
    console.error("Exception checking rate limit:", err)
    // Fail open to prevent lockout
    return false
  }
}

/**
 * Get detailed rate limit status
 *
 * @param email - The email to check
 * @param ipAddress - Optional client IP address
 * @returns Detailed rate limit status
 */
export async function getRateLimitStatus(
  email: string,
  ipAddress?: string
): Promise<RateLimitStatus> {
  try {
    // Count recent failed attempts
    const windowStart = new Date()
    windowStart.setMinutes(windowStart.getMinutes() - RATE_LIMIT_CONFIG.windowMinutes)

    const { count, error } = await supabaseAdmin
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .or(`email.eq.${email}${ipAddress ? `,ip_address.eq.${ipAddress}` : ""}`)
      .eq("success", false)
      .gte("attempted_at", windowStart.toISOString())

    if (error) {
      console.error("Error getting rate limit status:", error)
      return { isLimited: false, remainingAttempts: RATE_LIMIT_CONFIG.maxAttempts, resetAt: null }
    }

    const attemptCount = count || 0
    const remainingAttempts = Math.max(0, RATE_LIMIT_CONFIG.maxAttempts - attemptCount)
    const isLimited = attemptCount >= RATE_LIMIT_CONFIG.maxAttempts

    // Calculate reset time
    let resetAt: Date | null = null
    if (isLimited) {
      // Get the oldest attempt in the window
      const { data: oldestAttempt } = await supabaseAdmin
        .from("login_attempts")
        .select("attempted_at")
        .or(`email.eq.${email}${ipAddress ? `,ip_address.eq.${ipAddress}` : ""}`)
        .eq("success", false)
        .gte("attempted_at", windowStart.toISOString())
        .order("attempted_at", { ascending: true })
        .limit(1)
        .single()

      if (oldestAttempt) {
        resetAt = new Date(oldestAttempt.attempted_at)
        resetAt.setMinutes(resetAt.getMinutes() + RATE_LIMIT_CONFIG.windowMinutes)
      }
    }

    return { isLimited, remainingAttempts, resetAt }
  } catch (err) {
    console.error("Exception getting rate limit status:", err)
    return { isLimited: false, remainingAttempts: RATE_LIMIT_CONFIG.maxAttempts, resetAt: null }
  }
}

/**
 * Record a login attempt
 *
 * @param email - The email used for login
 * @param success - Whether the login was successful
 * @param ipAddress - Optional client IP address
 * @param userAgent - Optional user agent string
 */
export async function recordLoginAttempt(
  email: string,
  success: boolean,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  try {
    await supabaseAdmin.rpc("record_login_attempt", {
      p_email: email,
      p_success: success,
      p_ip_address: ipAddress || null,
      p_user_agent: userAgent || null,
    })
  } catch (err) {
    console.error("Error recording login attempt:", err)
  }
}

/**
 * Clear login attempts after successful login
 *
 * @param email - The email to clear attempts for
 */
export async function clearLoginAttempts(email: string): Promise<void> {
  try {
    await supabaseAdmin.rpc("clear_login_attempts", {
      p_email: email,
    })
  } catch (err) {
    console.error("Error clearing login attempts:", err)
  }
}

/**
 * Get recent login attempts for an email (for admin viewing)
 *
 * @param email - The email to get attempts for
 * @param limit - Maximum number of attempts to return
 */
export async function getRecentLoginAttempts(
  email: string,
  limit: number = 10
): Promise<LoginAttempt[]> {
  const { data, error } = await supabaseAdmin
    .from("login_attempts")
    .select("*")
    .eq("email", email)
    .order("attempted_at", { ascending: false })
    .limit(limit)

  if (error) {
    console.error("Error fetching login attempts:", error)
    return []
  }

  return (data || []).map((a: any) => ({
    id: a.id,
    email: a.email,
    ipAddress: a.ip_address,
    userAgent: a.user_agent,
    success: a.success,
    attemptedAt: a.attempted_at,
  }))
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Extract IP address from request headers
 *
 * @param headers - Request headers
 * @returns IP address or null
 */
export function getIpFromHeaders(headers: Headers): string | null {
  // Check various headers in order of preference
  const forwardedFor = headers.get("x-forwarded-for")
  if (forwardedFor) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return forwardedFor.split(",")[0].trim()
  }

  const realIp = headers.get("x-real-ip")
  if (realIp) {
    return realIp
  }

  const cfConnectingIp = headers.get("cf-connecting-ip")
  if (cfConnectingIp) {
    return cfConnectingIp
  }

  return null
}

/**
 * Get user agent from request headers
 *
 * @param headers - Request headers
 * @returns User agent or null
 */
export function getUserAgentFromHeaders(headers: Headers): string | null {
  return headers.get("user-agent")
}

/**
 * Format rate limit error message
 *
 * @param status - Rate limit status
 * @returns Human-readable error message
 */
export function formatRateLimitError(status: RateLimitStatus): string {
  if (!status.isLimited) {
    return ""
  }

  if (status.resetAt) {
    const now = new Date()
    const diffMs = status.resetAt.getTime() - now.getTime()
    const diffMins = Math.ceil(diffMs / 60000)

    if (diffMins <= 1) {
      return "Too many login attempts. Please try again in about a minute."
    }
    return `Too many login attempts. Please try again in ${diffMins} minutes.`
  }

  return `Too many login attempts. Please try again in ${RATE_LIMIT_CONFIG.windowMinutes} minutes.`
}
