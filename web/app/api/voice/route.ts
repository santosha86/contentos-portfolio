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

    const voice = await supabaseDb.getVoice(session.user.userId)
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

    const success = await supabaseDb.updateVoice(body, session.user.userId)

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
