import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    // Check for platform query parameter
    const searchParams = request.nextUrl.searchParams
    const platformParam = searchParams.get("platform")

    // Validate platform parameter
    const validPlatforms = ["linkedin", "twitter", "all"]
    const platform = platformParam && validPlatforms.includes(platformParam)
      ? platformParam as "linkedin" | "twitter" | "all"
      : "all"

    // Use platform-aware query if platform is specified
    const voice = platform === "all"
      ? await supabaseDb.getVoice(session.user.userId)
      : await supabaseDb.getVoiceByPlatform(session.user.userId, platform)

    return NextResponse.json(voice)
  } catch (error) {
    console.error("Error fetching voice:", error)
    return NextResponse.json(
      { error: "Failed to fetch voice" },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const body = await request.json()

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Voice settings object is required" },
        { status: 400 }
      )
    }

    // Check for platform in request body
    const { platform, ...voiceSettings } = body
    const validPlatforms = ["linkedin", "twitter", null]

    // Validate platform if provided
    if (platform !== undefined && !validPlatforms.includes(platform)) {
      return NextResponse.json(
        { error: "Invalid platform. Must be 'linkedin', 'twitter', or null" },
        { status: 400 }
      )
    }

    // Use platform-aware update if platform is specified
    let success: boolean
    if (platform !== undefined) {
      success = await supabaseDb.updateVoiceByPlatform(
        voiceSettings,
        session.user.userId,
        platform
      )
    } else {
      success = await supabaseDb.updateVoice(body, session.user.userId)
    }

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to update voice settings" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error updating voice:", error)
    return NextResponse.json(
      { error: "Failed to update voice settings" },
      { status: 500 }
    )
  }
}
