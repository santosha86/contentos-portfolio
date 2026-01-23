import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"
import { THEME_TEMPLATES } from "@/lib/onboarding"
import { v4 as uuidv4 } from "uuid"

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
        onboardingStep: "context",
      })
      return NextResponse.json({ success: true, skipped: true })
    }

    const { themeIds, customThemes } = body

    // Validate themes
    if (!themeIds || !Array.isArray(themeIds) || themeIds.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one theme" },
        { status: 400 }
      )
    }

    if (themeIds.length > 5) {
      return NextResponse.json(
        { error: "Please select no more than 5 themes" },
        { status: 400 }
      )
    }

    // Separate standard and custom theme IDs
    const standardThemeIds = themeIds.filter((id: string) => !id.startsWith("custom-"))

    // Validate standard theme IDs exist
    const validThemeIds = THEME_TEMPLATES.map((t) => t.id)
    const invalidIds = standardThemeIds.filter((id: string) => !validThemeIds.includes(id))
    if (invalidIds.length > 0) {
      return NextResponse.json(
        { error: `Invalid theme IDs: ${invalidIds.join(", ")}` },
        { status: 400 }
      )
    }

    // Get existing pillars for this user to avoid duplicates
    const existingPillars = await supabaseDb.getPillars(session.userId)
    const existingPillarNames = existingPillars.map((p) => p.name.toLowerCase())

    // Create pillars for selected standard themes
    const themesToCreate = THEME_TEMPLATES.filter(
      (t) =>
        standardThemeIds.includes(t.id) &&
        !existingPillarNames.includes(t.name.toLowerCase())
    )

    for (const theme of themesToCreate) {
      await supabaseDb.appendPillar({
        id: `pil_${uuidv4().slice(0, 8)}`,
        userId: session.userId,
        name: theme.name,
        description: theme.description,
        exampleTopics: theme.exampleTopics,
        hashtags: theme.hashtags,
      })
    }

    // Create pillars for custom themes
    const customThemesToCreate = (customThemes || []).filter(
      (t: { name: string }) => !existingPillarNames.includes(t.name.toLowerCase())
    )

    for (const theme of customThemesToCreate) {
      await supabaseDb.appendPillar({
        id: `pil_${uuidv4().slice(0, 8)}`,
        userId: session.userId,
        name: theme.name,
        description: theme.description || `Content about ${theme.name}`,
        exampleTopics: "",
        hashtags: "",
      })
    }

    // Update onboarding step
    await supabaseDb.updateUser(session.userId, {
      onboardingStep: "context",
    })

    return NextResponse.json({
      success: true,
      created: themesToCreate.length + customThemesToCreate.length,
      skipped: standardThemeIds.length - themesToCreate.length,
    })
  } catch (error) {
    console.error("Onboarding themes error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
