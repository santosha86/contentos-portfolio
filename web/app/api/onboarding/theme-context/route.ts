import { NextRequest, NextResponse } from "next/server"
import { supabaseDb, ThemeContext } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import { v4 as uuidv4 } from "uuid"

interface ThemeContextAnswer {
  question: string
  answer: string
}

interface ThemeContextRequest {
  themeId: string
  answers: ThemeContextAnswer[]
}

/**
 * PUT /api/onboarding/theme-context
 * Save theme-specific context answers for the current user
 */
export async function PUT(request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()

    if (!sessionData?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = sessionData.user.userId
    const body: ThemeContextRequest = await request.json()

    if (!body.themeId) {
      return NextResponse.json(
        { error: "Theme ID is required" },
        { status: 400 }
      )
    }

    if (!body.answers || !Array.isArray(body.answers)) {
      return NextResponse.json(
        { error: "Answers array is required" },
        { status: 400 }
      )
    }

    // Save each answer as a theme context entry
    const now = new Date().toISOString()
    const contextsToSave: ThemeContext[] = body.answers
      .filter((a) => a.question && a.answer?.trim())
      .map((a) => ({
        id: `ctx_${uuidv4().slice(0, 8)}`,
        userId,
        themeId: body.themeId,
        question: a.question,
        answer: a.answer.trim(),
        createdAt: now,
        updatedAt: now,
      }))

    if (contextsToSave.length > 0) {
      const success = await supabaseDb.saveThemeContexts(contextsToSave)
      if (!success) {
        return NextResponse.json(
          { error: "Failed to save theme context" },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({
      success: true,
      saved: contextsToSave.length,
    })
  } catch (error) {
    console.error("Error saving theme context:", error)
    return NextResponse.json(
      { error: "Failed to save theme context" },
      { status: 500 }
    )
  }
}

/**
 * GET /api/onboarding/theme-context
 * Get theme context for current user
 */
export async function GET(request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()

    if (!sessionData?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = sessionData.user.userId
    const { searchParams } = new URL(request.url)
    const themeId = searchParams.get("themeId")

    let contexts: ThemeContext[]

    if (themeId) {
      // Get context for specific theme
      const context = await supabaseDb.getThemeContext(userId, themeId)
      contexts = context ? [context] : []
    } else {
      // Get all theme contexts for user
      contexts = await supabaseDb.getThemeContexts(userId)
    }

    return NextResponse.json(contexts)
  } catch (error) {
    console.error("Error fetching theme context:", error)
    return NextResponse.json(
      { error: "Failed to fetch theme context" },
      { status: 500 }
    )
  }
}
