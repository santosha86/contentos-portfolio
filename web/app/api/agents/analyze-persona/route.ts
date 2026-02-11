/**
 * AI Persona Analysis API
 *
 * Analyzes user profile to detect the best persona with AI.
 * Replaces keyword-based matching with deep AI analysis.
 *
 * POST /api/agents/analyze-persona
 */

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { profileAgent } from "@/lib/agents/profile-agent"
import { createInitialState, Profile } from "@/lib/agents/state"

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { user } = session

    // Parse request body
    const body = await request.json()
    const { profile } = body as { profile: Profile }

    // Validate required fields
    if (!profile?.profession || !profile?.industry || !profile?.goals) {
      return NextResponse.json(
        { error: "Missing required profile fields: profession, industry, goals" },
        { status: 400 }
      )
    }

    // Create initial state
    const state = createInitialState(user.userId, profile)

    // Run profile agent for persona detection
    const result = await profileAgent(state)

    // Check for errors
    if (result.currentStep === "error") {
      return NextResponse.json(
        {
          error: "Persona analysis failed",
          details: result.metadata?.errors,
        },
        { status: 500 }
      )
    }

    // Return persona result
    return NextResponse.json({
      success: true,
      persona: result.persona,
      metadata: {
        tokensUsed: result.metadata?.tokensUsed,
        estimatedCost: result.metadata?.estimatedCost,
      },
    })
  } catch (error) {
    console.error("Persona analysis error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
