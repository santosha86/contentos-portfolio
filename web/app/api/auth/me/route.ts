import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  getSessionCookie,
  validateSessionToken,
} from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    // Get session token from cookie
    const sessionToken = await getSessionCookie()

    if (!sessionToken) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    // Find and validate the session
    const sessions = await supabaseDb.getAllValidSessions()
    const session = await validateSessionToken(sessionToken, sessions)

    if (!session) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      )
    }

    // Get user data
    const user = await supabaseDb.getUserById(session.userId)

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // Check user status
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Account is not active" },
        { status: 403 }
      )
    }

    // Update session activity
    await supabaseDb.updateSessionActivity(session.sessionId)

    // Get user profile
    const profile = await supabaseDb.getUserProfile(user.userId)

    // Get platform strategy
    const platformStrategy = await supabaseDb.getUserPlatformStrategy(user.userId)

    // Return user data (excluding sensitive fields)
    return NextResponse.json({
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        persona: user.persona,
        onboardingStep: user.onboardingStep,
        onboardingCompleted: user.onboardingCompleted,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
        platformStrategy: platformStrategy,
      },
      profile: profile ? {
        profession: profile.profession,
        industry: profile.industry,
        experienceYears: profile.experienceYears,
        companyName: profile.companyName,
        productName: profile.productName,
        targetAudience: profile.targetAudience,
        bio: profile.bio,
        linkedinUrl: profile.linkedinUrl,
        twitterHandle: profile.twitterHandle,
        websiteUrl: profile.websiteUrl,
        goals: profile.goals,
        detailedObjective: profile.detailedObjective,
        cvResumeUrl: profile.cvResumeUrl,
        platformPrimary: profile.platformPrimary,
        platformSecondary: profile.platformSecondary,
      } : null,
    })
  } catch (error) {
    console.error("Get current user error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
