import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  validateEmail,
  validatePassword,
  validateName,
  hashPassword,
  createUserObject,
  createProfileObject,
  generateSessionToken,
  createSessionObject,
  setSessionCookie,
} from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, name } = body

    // Validate required fields
    if (!email || !password || !name) {
      return NextResponse.json(
        { error: "Email, password, and name are required" },
        { status: 400 }
      )
    }

    // Validate email format
    if (!validateEmail(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      )
    }

    // Validate password strength
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      )
    }

    // Validate name
    const nameValidation = validateName(name)
    if (!nameValidation.valid) {
      return NextResponse.json(
        { error: nameValidation.message },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await supabaseDb.getUserByEmail(email)
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user object
    const user = createUserObject(email, passwordHash, name)

    // Save user to sheet
    const userCreated = await supabaseDb.createUser(user)
    if (!userCreated) {
      return NextResponse.json(
        { error: "Failed to create user account" },
        { status: 500 }
      )
    }

    // Create user profile
    const profile = createProfileObject(user.userId)
    await supabaseDb.createUserProfile(profile)

    // Create session
    const sessionToken = generateSessionToken()
    const deviceInfo = request.headers.get("user-agent") || undefined
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0] ||
                      request.headers.get("x-real-ip") ||
                      undefined

    const session = await createSessionObject(user.userId, sessionToken, deviceInfo, ipAddress)
    const sessionCreated = await supabaseDb.createSession(session)

    if (!sessionCreated) {
      console.error("Failed to create session, but user was created")
    }

    // Set session cookie
    await setSessionCookie(sessionToken)

    // Return success with user data (excluding sensitive fields)
    return NextResponse.json({
      success: true,
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        onboardingStep: user.onboardingStep,
        onboardingCompleted: user.onboardingCompleted,
      },
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
