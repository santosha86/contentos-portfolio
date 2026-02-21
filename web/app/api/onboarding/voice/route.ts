import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"
import { VOICE_TONES, VOICE_STYLES } from "@/lib/onboarding"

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
        onboardingStep: "complete",
      })
      return NextResponse.json({ success: true, skipped: true })
    }

    const { tone, style, useEmojis, avoid, samplePost } = body

    // Validate tone
    const validTones = VOICE_TONES.map((t) => t.id)
    if (!tone || !validTones.includes(tone)) {
      return NextResponse.json(
        { error: "Please select a valid tone" },
        { status: 400 }
      )
    }

    // Validate style if provided
    if (style) {
      const validStyles = VOICE_STYLES.map((s) => s.id)
      if (!validStyles.includes(style)) {
        return NextResponse.json(
          { error: "Invalid style selected" },
          { status: 400 }
        )
      }
    }

    // Save voice settings
    // The voice is stored as key-value pairs in Config_Voice sheet
    await supabaseDb.updateVoice(
      {
        tone,
        style: style || "",
        useEmojis: useEmojis !== undefined ? String(useEmojis) : "true",
        avoid: avoid || "",
        samplePost: samplePost || "",
      },
      session.userId
    )

    // Update onboarding step
    await supabaseDb.updateUser(session.userId, {
      onboardingStep: "complete",
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Onboarding voice error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
