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
    const schedule = platform === "all"
      ? await supabaseDb.getSchedule(session.user.userId)
      : await supabaseDb.getScheduleByPlatform(session.user.userId, platform)

    return NextResponse.json(schedule)
  } catch (error) {
    console.error("Error fetching schedule:", error)
    return NextResponse.json(
      { error: "Failed to fetch schedule" },
      { status: 500 }
    )
  }
}
