import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"

export async function PUT(request: NextRequest) {
  try {
    // Get session token from cookies
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get("session_token")?.value

    if (!sessionToken) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    // Validate session
    const sessions = await supabaseDb.getAllValidSessions()
    const session = await validateSessionToken(sessionToken, sessions)

    if (!session) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 })
    }

    const body = await request.json()

    // Check if this is a skip request
    if (body.skip) {
      // Just update the onboarding step
      await supabaseDb.updateUser(session.userId, {
        onboardingStep: "persona",
      })
      return NextResponse.json({ success: true, skipped: true })
    }

    const { profession, industry, experienceYears, goals, targetAudience } = body

    // Validate required fields
    if (!profession || !industry) {
      return NextResponse.json(
        { error: "Profession and industry are required" },
        { status: 400 }
      )
    }

    // Update user profile
    const profileUpdated = await supabaseDb.updateUserProfile(session.userId, {
      profession: profession.trim(),
      industry: industry.trim(),
      experienceYears: experienceYears || null,
      goals: goals || null,
      targetAudience: targetAudience || null,
    })

    if (!profileUpdated) {
      return NextResponse.json(
        { error: "Failed to update profile" },
        { status: 500 }
      )
    }

    // Update onboarding step
    await supabaseDb.updateUser(session.userId, {
      onboardingStep: "persona",
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Onboarding profile error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
