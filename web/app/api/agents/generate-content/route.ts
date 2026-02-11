/**
 * Unified Content Generation API
 *
 * Uses the full agent orchestrator pipeline:
 * 1. Profile Agent -> Persona detection
 * 2. Voice Agent -> Writing style analysis (optional)
 * 3. Strategy Agent -> Pillar generation (if needed)
 * 4. Creator Agent -> Content creation
 * 5. Optimizer Agent -> Scoring and suggestions
 *
 * @see DELIVERY_TRACKER.csv P4B-07
 */

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { supabaseDb } from "@/lib/supabase-db"
import {
  runOneClickGeneration,
  Profile,
  Topic,
  ContentState,
  Pillar,
  VoiceSignature,
  PersonaResult,
} from "@/lib/agents"
import { checkRateLimit, recordAICall, estimateCost } from "@/lib/ai-rate-limit"

interface GenerateContentRequest {
  /** Topic title for content generation */
  topic: string
  /** Target platform */
  platform: "linkedin" | "twitter"
  /** Optional pillar ID to use */
  pillarId?: string
  /** Optional hook suggestion */
  hook?: string
  /** Optional key points to include */
  keyPoints?: string[]
  /** Include voice learning from samples */
  useVoiceLearning?: boolean
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.userId

    // Check rate limit
    const rateLimitResult = checkRateLimit(userId)
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        {
          error: rateLimitResult.reason,
          retryAfter: rateLimitResult.retryAfter,
        },
        { status: 429 }
      )
    }

    // Parse request
    const body: GenerateContentRequest = await request.json()

    if (!body.topic || body.topic.length < 10) {
      return NextResponse.json(
        { error: "Topic must be at least 10 characters" },
        { status: 400 }
      )
    }

    if (!body.platform || !["linkedin", "twitter"].includes(body.platform)) {
      return NextResponse.json(
        { error: "Platform must be 'linkedin' or 'twitter'" },
        { status: 400 }
      )
    }

    // Load user profile
    const userProfile = session.profile
    if (!userProfile) {
      return NextResponse.json(
        { error: "User profile not found. Please complete onboarding." },
        { status: 400 }
      )
    }

    // Build Profile object for agents
    const profile: Profile = {
      profession: userProfile.profession || "Professional",
      industry: userProfile.industry || "Technology",
      experience: userProfile.experienceYears || 5,
      goals: userProfile.goals || "Build thought leadership",
      bio: userProfile.bio || undefined,
      company: userProfile.companyName || undefined,
      product: userProfile.productName || undefined,
    }

    // Build Topic object
    const topic: Topic = {
      title: body.topic,
      platform: body.platform,
      hook: body.hook,
      keyPoints: body.keyPoints,
      pillarId: body.pillarId,
    }

    // Load existing pillars
    const existingPillars = await supabaseDb.getPillars(userId)
    const pillars: Pillar[] = existingPillars.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description || "",
      exampleTopics: [],
      hashtags: Array.isArray(p.hashtags) ? p.hashtags : [],
      aiGenerated: false,
      platform: "both" as const,
    }))

    // Load voice samples if voice learning is enabled
    let writingSamples: string[] = []
    if (body.useVoiceLearning) {
      const voiceData = await supabaseDb.getVoice(userId)
      const samplesJson = voiceData["voice_samples"]
      if (samplesJson) {
        try {
          const samples = JSON.parse(samplesJson) as Array<{ content: string }>
          writingSamples = samples.map((s) => s.content)
        } catch {
          // Invalid JSON, ignore
        }
      }
    }

    // Load existing persona if available
    let existingPersona: PersonaResult | undefined
    if (session.user.persona) {
      existingPersona = {
        type: session.user.persona as PersonaResult["type"],
        confidence: 100,
        reasoning: "Previously detected persona",
      }
    }

    // Load voice settings as voice signature
    let existingVoice: VoiceSignature | undefined
    const voiceSettings = await supabaseDb.getVoice(userId)
    if (voiceSettings && Object.keys(voiceSettings).length > 0) {
      existingVoice = {
        tone: voiceSettings.tone || "professional",
        style: voiceSettings.style || "personal",
        emojiUsage: (voiceSettings.emojiUsage as VoiceSignature["emojiUsage"]) || "minimal",
        patterns: [],
        vocabulary: [],
        avoidWords: voiceSettings.avoidPhrases
          ? voiceSettings.avoidPhrases.split(",").map((s) => s.trim())
          : [],
      }
    }

    // Run the one-click generation pipeline
    const result = await runOneClickGeneration(userId, profile, topic, {
      writingSamples,
      existingPillars: pillars.length > 0 ? pillars : undefined,
      existingVoice,
      existingPersona,
    })

    // Record AI usage for rate limiting (estimate 70% input, 30% output)
    const tokensUsed = result.metadata?.tokensUsed || 0
    const inputTokens = Math.round(tokensUsed * 0.7)
    const outputTokens = Math.round(tokensUsed * 0.3)
    const cost = estimateCost(inputTokens, outputTokens)
    recordAICall(userId, tokensUsed, cost)

    // Check for errors
    if (result.currentStep === "error") {
      return NextResponse.json(
        {
          success: false,
          error: "Content generation failed",
          details: result.metadata?.errors,
        },
        { status: 500 }
      )
    }

    // Format response
    const response = formatResponse(result, body.platform)

    return NextResponse.json({
      success: true,
      ...response,
      metadata: {
        agentsUsed: result.metadata?.agentsInvoked || [],
        tokensUsed,
        estimatedCost: cost,
        generatedAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("Error in content generation:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

/**
 * Format the response based on platform
 */
function formatResponse(result: ContentState, platform: string) {
  const content = result.content
  const scores = result.scores

  if (platform === "linkedin" && content?.linkedin) {
    return {
      content: content.linkedin.content,
      hook: content.linkedin.hook,
      hashtags: content.linkedin.hashtags,
      estimatedReadTime: content.linkedin.estimatedReadTime,
      templateUsed: content.linkedin.templateUsed,
      scores: scores
        ? {
            overall: scores.overall,
            breakdown: scores.breakdown,
            suggestions: scores.suggestions,
            predictedEngagement: scores.predictedEngagement,
          }
        : undefined,
      persona: result.persona,
    }
  }

  if ((platform === "twitter" || platform === "x") && content?.twitter) {
    return {
      thread: content.twitter.thread,
      hashtags: content.twitter.hashtags,
      templateUsed: content.twitter.templateUsed,
      scores: scores
        ? {
            overall: scores.overall,
            breakdown: scores.breakdown,
            suggestions: scores.suggestions,
            predictedEngagement: scores.predictedEngagement,
          }
        : undefined,
      persona: result.persona,
    }
  }

  return {
    content: null,
    error: "No content generated for platform",
  }
}

/**
 * GET endpoint to check generation status or get user's generation history
 */
export async function GET() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Return pipeline capabilities and user's rate limit status
    const rateLimitResult = checkRateLimit(session.user.userId)

    return NextResponse.json({
      capabilities: {
        agents: [
          "profile-agent",
          "voice-agent",
          "strategy-agent",
          "creator-agent",
          "optimizer-agent",
        ],
        platforms: ["linkedin", "twitter"],
        features: {
          voiceLearning: true,
          algorithmScoring: true,
          abVariants: true,
        },
      },
      rateLimit: {
        allowed: rateLimitResult.allowed,
        remaining: rateLimitResult.remaining,
        resetAt: rateLimitResult.resetAt,
      },
    })
  } catch (error) {
    console.error("Error getting generation status:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
