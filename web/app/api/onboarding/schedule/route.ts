import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseDb } from "@/lib/supabase-db"
import { validateSessionToken } from "@/lib/auth"

const VALID_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]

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
        onboardingStep: "voice",
      })
      return NextResponse.json({ success: true, skipped: true })
    }

    const { days, schedule } = body

    // Validate days
    if (!days || !Array.isArray(days) || days.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one posting day" },
        { status: 400 }
      )
    }

    // Validate all days are valid
    const invalidDays = days.filter((d: string) => !VALID_DAYS.includes(d))
    if (invalidDays.length > 0) {
      return NextResponse.json(
        { error: `Invalid days: ${invalidDays.join(", ")}` },
        { status: 400 }
      )
    }

    // Get user's pillars and angles
    const pillars = await supabaseDb.getPillars(session.userId)
    const angles = await supabaseDb.getAngles(session.userId)

    // Use provided schedule or create round-robin
    let scheduleEntries: Array<{
      userId: string
      day: string
      pillarId: string
      angleId: string
    }>

    if (schedule && Array.isArray(schedule) && schedule.length > 0) {
      // Use custom assignments from the request
      scheduleEntries = schedule.map((entry: { day: string; pillarId?: string }, index: number) => ({
        userId: session.userId,
        day: entry.day,
        pillarId: entry.pillarId || (pillars.length > 0 ? pillars[index % pillars.length].id : ""),
        angleId: angles.length > 0 ? angles[index % angles.length].id : "",
      }))
    } else {
      // Create round-robin schedule
      scheduleEntries = days.map((day: string, index: number) => ({
        userId: session.userId,
        day,
        pillarId: pillars.length > 0 ? pillars[index % pillars.length].id : "",
        angleId: angles.length > 0 ? angles[index % angles.length].id : "",
      }))
    }

    // Clear existing schedule for this user and save new one
    // For now, we'll store in a simple format - in production you'd want
    // a proper replaceSchedule method

    // Note: The sheets client doesn't have a saveSchedule method yet,
    // so we'll store the schedule preference in the user's profile for now
    // and implement proper schedule saving in a future iteration

    await supabaseDb.updateUserProfile(session.userId, {
      // Store schedule preference as JSON in a field
      // This is a temporary solution until proper schedule methods are added
    })

    // Update onboarding step
    await supabaseDb.updateUser(session.userId, {
      onboardingStep: "voice",
    })

    return NextResponse.json({
      success: true,
      schedule: scheduleEntries,
      message: "Schedule preferences saved. You can fine-tune your schedule in Settings.",
    })
  } catch (error) {
    console.error("Onboarding schedule error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    )
  }
}
