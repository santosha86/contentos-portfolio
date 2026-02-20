import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

// Pillars are always shared across platforms - they define WHAT you talk about
// Platform-specific differences (tone, format, schedule) are handled separately
export async function GET() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      )
    }

    const pillars = await supabaseDb.getPillars(session.user.userId)
    return NextResponse.json(pillars)
  } catch (error) {
    console.error("Error fetching pillars:", error)
    return NextResponse.json(
      { error: "Failed to fetch pillars" },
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

    // Add userId to the pillar (pillars are always shared across platforms)
    const pillarWithUser = {
      ...body,
      userId: session.user.userId,
    }
    const success = await supabaseDb.appendPillar(pillarWithUser)

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to add pillar" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error adding pillar:", error)
    return NextResponse.json(
      { error: "Failed to add pillar" },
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
        { error: "Pillar ID is required" },
        { status: 400 }
      )
    }

    // Verify the pillar belongs to this user before updating
    const pillars = await supabaseDb.getPillars(session.user.userId)
    const pillar = pillars.find(p => p.id === id)
    if (!pillar) {
      return NextResponse.json(
        { error: "Pillar not found or access denied" },
        { status: 404 }
      )
    }

    const success = await supabaseDb.updatePillar(id, updates)

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to update pillar" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error updating pillar:", error)
    return NextResponse.json(
      { error: "Failed to update pillar" },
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
        { error: "Pillar ID is required" },
        { status: 400 }
      )
    }

    // Verify the pillar belongs to this user before deleting
    const pillars = await supabaseDb.getPillars(session.user.userId)
    const pillar = pillars.find(p => p.id === id)
    if (!pillar) {
      return NextResponse.json(
        { error: "Pillar not found or access denied" },
        { status: 404 }
      )
    }

    const success = await supabaseDb.deletePillar(id)

    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: "Failed to delete pillar" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error deleting pillar:", error)
    return NextResponse.json(
      { error: "Failed to delete pillar" },
      { status: 500 }
    )
  }
}
