import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import type { UserProfile } from "@/lib/auth"
import {
  withAIGuardrails,
  rateLimitResponse,
  aiErrorResponse,
  extractTextContent,
} from "@/lib/ai-guardrails"

export interface TrendItem {
  topic: string
  relevance: string
  contentAngle: string
  hashtags: string[]
  urgency: "high" | "medium" | "low"
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const count = body.count || 5

    const claudeApiKey = process.env.CLAUDE_API_KEY
    if (!claudeApiKey) {
      return NextResponse.json(
        { error: "Claude API key not configured" },
        { status: 500 }
      )
    }

    // Get current authenticated user
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId
    const userProfile = sessionData.profile

    if (!userProfile) {
      return NextResponse.json(
        { error: "User profile not found. Please complete onboarding first." },
        { status: 400 }
      )
    }

    // Get user's pillars/themes
    const pillars = await supabaseDb.getPillars(userId)

    const anthropic = new Anthropic({ apiKey: claudeApiKey })
    const model = "claude-sonnet-4-20250514"

    const prompt = buildTrendAnalysisPrompt(userProfile, pillars, count)

    const result = await withAIGuardrails(
      userId,
      "generate/trends",
      async () => anthropic.messages.create({
        model,
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
      { model }
    )

    if (!result.success) {
      if (result.rateLimited) {
        return rateLimitResponse(result.error!, result.resetAt)
      }
      return aiErrorResponse(result.error!)
    }

    let trends: TrendItem[] = []

    const text = extractTextContent(result.data!)
    if (text) {
      try {
        // Try to parse JSON from response
        const jsonMatch = text.match(/\[[\s\S]*\]/)
        if (jsonMatch) {
          trends = JSON.parse(jsonMatch[0])
        }
      } catch (parseError) {
        console.error("Error parsing trends response:", parseError)
        return NextResponse.json(
          { error: "Failed to parse trend analysis results" },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({
      success: true,
      trends,
    })
  } catch (error) {
    console.error("Error generating trends:", error)
    return NextResponse.json(
      { error: "Failed to analyze trends" },
      { status: 500 }
    )
  }
}

function buildTrendAnalysisPrompt(
  userProfile: UserProfile,
  pillars: { id: string; name: string }[],
  count: number = 5
): string {
  const pillarNames = pillars.map(p => p.name).join(", ") || "general content"

  return `You are a trend analyst for social media content creators.

USER PROFILE:
- Profession: ${userProfile.profession || "Professional"}
- Industry: ${userProfile.industry || "Technology"}
- Experience: ${userProfile.experienceYears || 5} years
- Target Audience: ${userProfile.targetAudience || "Professionals"}
- Content Goals: ${userProfile.goals || "Build personal brand"}
${userProfile.companyName ? `- Company: ${userProfile.companyName}` : ""}
${userProfile.productName ? `- Product: ${userProfile.productName}` : ""}

CONTENT THEMES: ${pillarNames}

TASK:
Identify ${count} current trends or timely topics that would resonate with this user's audience. Consider:
- Recent industry developments and news
- Seasonal or cyclical patterns
- Emerging technologies or practices
- Current debates or discussions in the field
- Upcoming events or milestones

For each trend, provide:
1. Topic: A specific, actionable content topic (not just a broad trend)
2. Relevance: Why this matters to the user's specific audience (1-2 sentences)
3. Content Angle: A unique perspective the user could take (1 sentence)
4. Hashtags: 2-3 relevant hashtags
5. Urgency: "high" (post within days), "medium" (within 2 weeks), or "low" (anytime)

Return as JSON array:
[
  {
    "topic": "Topic title here",
    "relevance": "Why this matters to your audience",
    "contentAngle": "Suggested approach",
    "hashtags": ["#tag1", "#tag2"],
    "urgency": "high"
  }
]

Only return the JSON array, no other text.`
}
