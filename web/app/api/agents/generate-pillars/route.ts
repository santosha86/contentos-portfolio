/**
 * AI Pillar Generation API
 *
 * Generates profession-specific content pillars using AI.
 * Creates personalized pillars based on user profile and persona.
 *
 * POST /api/agents/generate-pillars
 */

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { strategyAgent } from "@/lib/agents/strategy-agent"
import { createInitialState, Profile, PersonaResult } from "@/lib/agents/state"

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
    const { profile, persona } = body as {
      profile: Profile
      persona: PersonaResult
    }

    // Validate required fields - at minimum we need goals or some context
    if (!profile?.goals && !profile?.profession) {
      return NextResponse.json(
        { error: "Please provide your goals or profession to generate pillars" },
        { status: 400 }
      )
    }

    // Apply defaults for optional fields
    const normalizedProfile = {
      ...profile,
      profession: profile.profession || "Professional",
      industry: profile.industry || "Technology",
      goals: profile.goals || "Build personal brand and grow network",
    }

    if (!persona?.type || persona?.confidence === undefined) {
      return NextResponse.json(
        { error: "Missing required persona fields: type, confidence" },
        { status: 400 }
      )
    }

    // Create initial state with persona
    const state = createInitialState(user.userId, normalizedProfile)
    state.persona = persona
    state.currentStep = "detect_persona"

    // Run strategy agent for pillar generation
    const result = await strategyAgent(state)

    // Check for errors
    if (result.currentStep === "error") {
      return NextResponse.json(
        {
          error: "Pillar generation failed",
          details: result.metadata?.errors,
        },
        { status: 500 }
      )
    }

    // Return pillars
    return NextResponse.json({
      success: true,
      pillars: result.pillars,
      postingCadence: result.postingCadence,
      contentMix: result.contentMix,
      metadata: {
        tokensUsed: result.metadata?.tokensUsed,
        estimatedCost: result.metadata?.estimatedCost,
      },
    })
  } catch (error) {
    console.error("Pillar generation error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
