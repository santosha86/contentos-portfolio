import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  getSessionCookie,
  clearSessionCookie,
  validateSessionToken,
} from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    // Get session token from cookie
    const sessionToken = await getSessionCookie()

    if (sessionToken) {
      // Find and invalidate the session
      const sessions = await supabaseDb.getAllValidSessions()
      const session = await validateSessionToken(sessionToken, sessions)

      if (session) {
        await supabaseDb.invalidateSession(session.sessionId)
      }
    }

    // Clear the session cookie
    await clearSessionCookie()

    return NextResponse.json({
      success: true,
      message: "Logged out successfully",
    })
  } catch (error) {
    console.error("Logout error:", error)

    // Still clear the cookie even if there's an error
    await clearSessionCookie()

    return NextResponse.json({
      success: true,
      message: "Logged out successfully",
    })
  }
}
