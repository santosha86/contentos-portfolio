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

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status")
    const platformParam = searchParams.get("platform")

    // Validate platform parameter
    const validPlatforms = ["linkedin", "twitter", "all"]
    const platform = platformParam && validPlatforms.includes(platformParam)
      ? platformParam as "linkedin" | "twitter" | "all"
      : "all"

    if (status) {
      // For status filtering, get all then filter by platform if needed
      let content = await supabaseDb.getContentByStatus(
        status as "idea" | "selected" | "draft" | "ready" | "scheduled" | "published",
        session.user.userId
      )
      // Filter by platform if specified
      if (platform !== "all") {
        content = content.filter((c: any) => c.platform === platform)
      }
      return NextResponse.json(content)
    }

    // Use platform-aware query
    const content = platform === "all"
      ? await supabaseDb.getContentCalendar(session.user.userId)
      : await supabaseDb.getContentCalendarByPlatform(session.user.userId, platform)

    return NextResponse.json(content)
  } catch (error) {
    console.error("Error fetching content:", error)
    return NextResponse.json(
      { error: "Failed to fetch content" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const items = Array.isArray(body) ? body : [body]

    // Add userId to all items
    const itemsWithUser = items.map(item => ({
      ...item,
      userId: session.user.userId
    }))

    const success = await supabaseDb.appendContent(itemsWithUser)

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to add content" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error adding content:", error)
    return NextResponse.json(
      { error: "Failed to add content" },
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
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json(
        { error: "Content ID is required" },
        { status: 400 }
      )
    }

    // Verify the content belongs to this user
    const content = await supabaseDb.getContentCalendar(session.user.userId)
    const item = content.find(c => c.id === id)
    if (!item) {
      return NextResponse.json(
        { error: "Content not found or access denied" },
        { status: 404 }
      )
    }

    const success = await supabaseDb.updateContent(id, updates)

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to update content" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error updating content:", error)
    return NextResponse.json(
      { error: "Failed to update content" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        { error: "Content ID is required" },
        { status: 400 }
      )
    }

    // Verify the content belongs to this user
    const content = await supabaseDb.getContentCalendar(session.user.userId)
    const item = content.find(c => c.id === id)
    if (!item) {
      return NextResponse.json(
        { error: "Content not found or access denied" },
        { status: 404 }
      )
    }

    const success = await supabaseDb.deleteContent(id)

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to delete content" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error deleting content:", error)
    return NextResponse.json(
      { error: "Failed to delete content" },
      { status: 500 }
    )
  }
}
