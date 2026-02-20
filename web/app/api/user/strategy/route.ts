import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

export async function GET() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const platformStrategy = await supabaseDb.getUserPlatformStrategy(
      session.user.userId
    )

    return NextResponse.json({ platformStrategy })
  } catch (error) {
    console.error("Error fetching platform strategy:", error)
    return NextResponse.json(
      { error: "Failed to fetch platform strategy" },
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
    const { platformStrategy } = body

    // Validate strategy
    if (!platformStrategy || !["same", "different"].includes(platformStrategy)) {
      return NextResponse.json(
        { error: "Invalid platform strategy. Must be 'same' or 'different'" },
        { status: 400 }
      )
    }

    const success = await supabaseDb.updateUserPlatformStrategy(
      session.user.userId,
      platformStrategy
    )

    if (success) {
      return NextResponse.json({ success: true, platformStrategy })
    } else {
      return NextResponse.json(
        { error: "Failed to update platform strategy" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error updating platform strategy:", error)
    return NextResponse.json(
      { error: "Failed to update platform strategy" },
      { status: 500 }
    )
  }
}
