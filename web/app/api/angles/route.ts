import { NextResponse } from "next/server"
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

    const angles = await supabaseDb.getAngles(session.user.userId)
    return NextResponse.json(angles)
  } catch (error) {
    console.error("Error fetching angles:", error)
    return NextResponse.json(
      { error: "Failed to fetch angles" },
      { status: 500 }
    )
  }
}
