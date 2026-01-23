import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"

export async function GET() {
  try {
    // Get session token from cookies
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get("session_token")?.value

    let userId: string | undefined

    // If authenticated, get user-specific templates too
    if (sessionToken) {
      const sessions = await supabaseDb.getAllValidSessions()
      const session = await validateSessionToken(sessionToken, sessions)
      if (session) {
        userId = session.userId
      }
    }

    // Get templates (system templates + user templates if authenticated)
    const templates = await supabaseDb.getTemplates(userId)

    // Sort by sortOrder
    templates.sort((a, b) => a.sortOrder - b.sortOrder)

    return NextResponse.json({ templates })
  } catch (error) {
    console.error("Error fetching templates:", error)
    return NextResponse.json(
      { error: "Failed to fetch templates" },
      { status: 500 }
    )
  }
}
