import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"
import { PERSONAS, type PersonaType } from "@/lib/onboarding"

interface ContextAnswer {
  question: string
  answer: string
}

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
      await supabaseDb.updateUser(session.userId, {
        onboardingStep: "schedule",
      })
      return NextResponse.json({ success: true, skipped: true })
    }

    const { persona, answers } = body as {
      persona: PersonaType
      answers: ContextAnswer[]
    }

    // Validate persona
    if (!persona || !PERSONAS.find((p) => p.id === persona)) {
      return NextResponse.json(
        { error: "Invalid persona" },
        { status: 400 }
      )
    }

    // Validate answers array
    if (!answers || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: "Invalid answers format" },
        { status: 400 }
      )
    }

    // Map answers to profile fields based on persona
    const profileUpdates: Record<string, string | null> = {}

    if (persona === "builder") {
      // For builders: productDescription (what building), targetAudience (ideal customer)
      const buildingAnswer = answers[0]?.answer?.trim()
      const customerAnswer = answers[1]?.answer?.trim()
      const learningsAnswer = answers[2]?.answer?.trim()

      if (buildingAnswer) {
        profileUpdates.productDescription = buildingAnswer
      }
      if (customerAnswer) {
        profileUpdates.targetAudience = customerAnswer
      }
      // Store additional context in bio as JSON
      if (learningsAnswer) {
        profileUpdates.bio = JSON.stringify({
          type: "builder-context",
          surprisingLearnings: learningsAnswer,
        })
      }
    } else if (persona === "thought-leader") {
      // For thought leaders: store expertise, perspective, and common mistakes
      const expertiseAnswer = answers[0]?.answer?.trim()
      const perspectiveAnswer = answers[1]?.answer?.trim()
      const mistakesAnswer = answers[2]?.answer?.trim()

      profileUpdates.bio = JSON.stringify({
        type: "thought-leader-context",
        expertise: expertiseAnswer || "",
        perspective: perspectiveAnswer || "",
        mistakes: mistakesAnswer || "",
      })
    } else if (persona === "career-professional") {
      // For career professionals: targetRole, uniqueSkills, careerLessons
      const roleAnswer = answers[0]?.answer?.trim()
      const skillsAnswer = answers[1]?.answer?.trim()
      const lessonsAnswer = answers[2]?.answer?.trim()

      if (roleAnswer) {
        profileUpdates.goals = roleAnswer
      }
      profileUpdates.bio = JSON.stringify({
        type: "career-context",
        targetRole: roleAnswer || "",
        uniqueSkills: skillsAnswer || "",
        careerLessons: lessonsAnswer || "",
      })
    }

    // Update profile if we have any data
    if (Object.keys(profileUpdates).length > 0) {
      await supabaseDb.updateUserProfile(session.userId, profileUpdates)
    }

    // Update onboarding step
    await supabaseDb.updateUser(session.userId, {
      onboardingStep: "schedule",
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Onboarding context error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
