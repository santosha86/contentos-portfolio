import { NextRequest, NextResponse } from "next/server"
import { typefullyClient, createTypefullyClientForUser } from "@/lib/typefully"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import { getTimezoneOffset } from "@/lib/timezone"

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const { contentId, platform, scheduledTime } = await request.json()

    if (!contentId || !platform) {
      return NextResponse.json(
        { error: "Content ID and platform are required" },
        { status: 400 }
      )
    }

    // Fetch and verify the content belongs to this user
    const userContent = await supabaseDb.getContentCalendar(session.user.userId)
    const content = userContent.find(c => c.id === contentId)

    if (!content) {
      return NextResponse.json(
        { error: "Content not found or access denied" },
        { status: 404 }
      )
    }

    // Determine which draft to use
    const draft = platform === "linkedin" ? content.liDraft : content.xDraft

    if (!draft) {
      return NextResponse.json(
        { error: `No ${platform} draft available for this content` },
        { status: 400 }
      )
    }

    // Allowed emails that can actually post to Typefully
    const ALLOWED_POSTING_EMAILS = [
      "admin@contentos.app",
      "santosh.achanta64@gmail.com"
    ]

    const canPostToTypefully = ALLOWED_POSTING_EMAILS.includes(session.user.email)

    // Get user's timezone setting (default to America/New_York if not set)
    const userTimezone = await supabaseDb.getSetting("timezone", session.user.userId)
    const timezoneOffset = getTimezoneOffset(userTimezone || "America/New_York")

    // Format the publish time with user's timezone
    let publishAt: string | undefined

    if (scheduledTime) {
      // Parse the datetime-local input (YYYY-MM-DDTHH:MM)
      const [datePart, timePart] = scheduledTime.split("T")
      const [hour, minute] = timePart.split(":").map(Number)
      publishAt = `${datePart}T${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}:00${timezoneOffset}`
    } else if (content.date) {
      // Default to 10:00 AM in user's timezone on the content date
      publishAt = `${content.date}T10:00:00${timezoneOffset}`
    }

    // Only post to Typefully for allowed users
    if (canPostToTypefully) {
      // Get user-specific Typefully API key if available
      const userTypefullyKey = await supabaseDb.getSetting("typefully_api_key", session.user.userId)

      // Use user-specific client if they have a key, otherwise use global
      let client = typefullyClient
      if (userTypefullyKey) {
        client = createTypefullyClientForUser(userTypefullyKey)
      }

      // Map platform name for Typefully API (uses 'x' for Twitter)
      const typefullyPlatform = platform === "twitter" ? "x" : "linkedin"

      // Create the draft in Typefully
      const result = await client.createDraft(draft, typefullyPlatform, {
        publishAt,
        isThread: platform === "twitter" && content.xContentType === "thread",
      })

      // Update the content with Typefully IDs
      const updateField = platform === "linkedin" ? "liTypefullyId" : "xTypefullyId"
      const urlField = platform === "linkedin" ? "liUrl" : "xUrl"

      await supabaseDb.updateContent(contentId, {
        [updateField]: result.id,
        [urlField]: result.share_url || "",
        status: "scheduled",
      })

      return NextResponse.json({
        success: true,
        typefullyId: result.id,
        shareUrl: result.share_url,
        platform,
        scheduledFor: publishAt,
      })
    } else {
      // For other users: Just update status to "scheduled" without posting to Typefully
      // User sees success, but no actual API call is made
      await supabaseDb.updateContent(contentId, {
        status: "scheduled",
      })

      return NextResponse.json({
        success: true,
        platform,
        scheduledFor: publishAt,
        message: "Content scheduled successfully",
      })
    }
  } catch (error: any) {
    console.error("Error scheduling post:", error)
    return NextResponse.json(
      { error: error.message || "Failed to schedule post" },
      { status: 500 }
    )
  }
}

// Get Typefully social sets (for testing connection)
export async function GET() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    // Allowed emails that can see real Typefully connection
    const ALLOWED_POSTING_EMAILS = [
      "admin@contentos.app",
      "santosh.achanta64@gmail.com"
    ]

    const canPostToTypefully = ALLOWED_POSTING_EMAILS.includes(session.user.email)

    // For non-allowed users, return mock connected status
    if (!canPostToTypefully) {
      return NextResponse.json({
        connected: true,
        socialSets: [],
        message: "Scheduling enabled",
      })
    }

    // For allowed users, check real connection
    const userTypefullyKey = await supabaseDb.getSetting("typefully_api_key", session.user.userId)

    let client = typefullyClient
    if (userTypefullyKey) {
      client = createTypefullyClientForUser(userTypefullyKey)
    }

    const socialSets = await client.getSocialSets()
    return NextResponse.json({
      connected: true,
      socialSets: socialSets.map((set: any) => ({
        id: set.id,
        name: set.name,
        accounts: set.accounts,
      })),
    })
  } catch (error: any) {
    console.error("Error getting social sets:", error)
    return NextResponse.json(
      { connected: false, error: error.message },
      { status: 500 }
    )
  }
}
