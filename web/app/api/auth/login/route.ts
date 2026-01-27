import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  verifyPassword,
  generateSessionToken,
  createSessionObject,
  setSessionCookie,
} from "@/lib/auth"
import { loginSchema } from "@/lib/validations"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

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

    // Find user by email
    const user = await supabaseDb.getUserByEmail(email)
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Check user status
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Account is not active. Please contact support." },
        { status: 403 }
      )
    }

    // Verify password
    const passwordValid = await verifyPassword(password, user.passwordHash)
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Create new session
    const sessionToken = generateSessionToken()
    const deviceInfo = request.headers.get("user-agent") || undefined
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0] ||
                      request.headers.get("x-real-ip") ||
                      undefined

    const session = await createSessionObject(user.userId, sessionToken, deviceInfo, ipAddress)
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
