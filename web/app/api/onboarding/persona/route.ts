import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"
import { PERSONAS, type PersonaType } from "@/lib/onboarding"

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
        onboardingStep: "themes",
      })
      return NextResponse.json({ success: true, skipped: true })
    }

    const { persona } = body

    // Validate persona
    const validPersonas = PERSONAS.map((p) => p.id)
    if (!persona || !validPersonas.includes(persona as PersonaType)) {
      return NextResponse.json(
        { error: "Please select a valid persona" },
        { status: 400 }
      )
    }

    // Update user with persona and next step
    await supabaseDb.updateUser(session.userId, {
      persona: persona,
      onboardingStep: "themes",
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Onboarding persona error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
