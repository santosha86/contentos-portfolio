import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  verifyPassword,
  generateSessionToken,
  createSessionObject,
  setSessionCookie,
} from "@/lib/auth"
import { loginSchema } from "@/lib/validations"
import {
  isLoginRateLimited,
  recordLoginAttempt,
  clearLoginAttempts,
  getIpFromHeaders,
  getUserAgentFromHeaders,
} from "@/lib/rate-limit"
import {
  logLogin,
  logLoginFailed,
  logLoginRateLimited,
} from "@/lib/audit"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Extract client info for rate limiting and audit
    const ipAddress = getIpFromHeaders(request.headers) || undefined
    const userAgent = getUserAgentFromHeaders(request.headers) || undefined

    // Validate input with Zod
    const parseResult = loginSchema.safeParse(body)
    if (!parseResult.success) {
      const errors = parseResult.error.issues.map((e) => e.message).join("; ")
      return NextResponse.json(
        { error: errors },
        { status: 400 }
      )
    }

    const { email, password } = parseResult.data

    // Check rate limiting BEFORE processing login
    const rateLimited = await isLoginRateLimited(email, ipAddress)
    if (rateLimited) {
      // Log the rate-limited attempt
      await logLoginRateLimited(email, ipAddress, userAgent)
      return NextResponse.json(
        { error: "Too many login attempts. Please try again in 15 minutes." },
        { status: 429 }
      )
    }

    // Find user by email
    const user = await supabaseDb.getUserByEmail(email)
    if (!user) {
      // Record failed attempt
      await recordLoginAttempt(email, false, ipAddress, userAgent)
      await logLoginFailed(email, ipAddress, userAgent, "user_not_found")
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Check user status
    if (user.status !== "active") {
      await recordLoginAttempt(email, false, ipAddress, userAgent)
      await logLoginFailed(email, ipAddress, userAgent, "account_inactive")
      return NextResponse.json(
        { error: "Account is not active. Please contact support." },
        { status: 403 }
      )
    }

    // Verify password
    const passwordValid = await verifyPassword(password, user.passwordHash)
    if (!passwordValid) {
      // Record failed attempt
      await recordLoginAttempt(email, false, ipAddress, userAgent)
      await logLoginFailed(email, ipAddress, userAgent, "invalid_password")
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Successful login - clear previous failed attempts
    await clearLoginAttempts(email)
    await recordLoginAttempt(email, true, ipAddress, userAgent)

    // Create new session
    const sessionToken = generateSessionToken()

    const session = await createSessionObject(user.userId, sessionToken, userAgent, ipAddress)
    const sessionCreated = await supabaseDb.createSession(session)

    if (!sessionCreated) {
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 }
      )
    }

    // Update last login time
    await supabaseDb.updateUser(user.userId, {
      lastLoginAt: new Date().toISOString(),
    })

    // Set session cookie
    await setSessionCookie(sessionToken)

    // Log successful login for audit trail
    await logLogin(user.userId, ipAddress, userAgent, { email: user.email })

    // Return success with user data (excluding sensitive fields)
    return NextResponse.json({
      success: true,
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        persona: user.persona,
        onboardingStep: user.onboardingStep,
        onboardingCompleted: user.onboardingCompleted,
      },
    })
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
