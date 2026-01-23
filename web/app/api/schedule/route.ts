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

    const schedule = await supabaseDb.getSchedule(session.user.userId)
    return NextResponse.json(schedule)
  } catch (error) {
    console.error("Error fetching schedule:", error)
    return NextResponse.json(
      { error: "Failed to fetch schedule" },
      { status: 500 }
    )
  }
}
