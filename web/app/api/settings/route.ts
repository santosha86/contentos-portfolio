/**
 * User Settings API
 *
 * GET: Retrieve user settings
 * PUT: Update user settings (including timezone)
 *
 * @see DELIVERY_TRACKER.csv P4B-05
 */

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { supabaseDb } from "@/lib/supabase-db"
import { COMMON_TIMEZONES, isValidTimezone } from "@/lib/timezone"

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.userId

    // Get timezone setting
    const timezone = await supabaseDb.getSetting("timezone", userId)

    // Get all settings for this user
    const allSettings = await supabaseDb.getSettings(userId)
    const userSettings = allSettings.filter((s) => s.userId === userId)

    return NextResponse.json({
      timezone: timezone || "America/New_York", // Default to ET
      availableTimezones: COMMON_TIMEZONES,
      settings: userSettings.map((s) => ({
        key: s.key,
        value: s.value,
      })),
    })
  } catch (error) {
    console.error("Error fetching settings:", error)
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.userId
    const body = await request.json()

    // Validate timezone if provided
    if (body.timezone) {
      if (!isValidTimezone(body.timezone)) {
        return NextResponse.json(
          { error: "Invalid timezone" },
          { status: 400 }
        )
      }

      // Save timezone
      const success = await supabaseDb.updateSetting("timezone", body.timezone, userId)
      if (!success) {
        return NextResponse.json(
          { error: "Failed to save timezone" },
          { status: 500 }
        )
      }
    }

    // Handle other settings
    if (body.settings) {
      for (const [key, value] of Object.entries(body.settings)) {
        if (typeof value === "string") {
          await supabaseDb.updateSetting(key, value, userId)
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Settings updated",
    })
  } catch (error) {
    console.error("Error updating settings:", error)
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    )
  }
}
