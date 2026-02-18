import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb, ThemeContext } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import {
  withAIGuardrails,
  extractTextContent,
} from "@/lib/ai-guardrails"

interface PillarPerformance {
  pillarId: string
  pillarName: string
  totalContent: number
  publishedContent: number
  scheduledContent: number
  draftContent: number
  lastContentDate: string | null
  engagementScore: number // Placeholder for future engagement data
}

interface PillarRecommendation {
  type: "add" | "remove" | "modify" | "keep"
  pillarId?: string
  pillarName: string
  reason: string
  suggestedAction?: string
  priority: "high" | "medium" | "low"
}

interface ReviewResponse {
  lastReviewDate: string | null
  currentPillars: PillarPerformance[]
  recommendations: PillarRecommendation[]
  summary: string
  nextReviewDate: string
}

/**
 * GET /api/pillars/review
 * Get monthly pillar review with AI recommendations
 */
export async function GET(request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()

    if (!sessionData?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = sessionData.user.userId
    const userProfile = sessionData.profile

    // Fetch data
    const [pillars, content, themeContexts] = await Promise.all([
      supabaseDb.getPillars(userId),
      supabaseDb.getContentCalendar(userId),
      supabaseDb.getThemeContexts(userId),
    ])

    if (pillars.length === 0) {
      return NextResponse.json({
        lastReviewDate: null,
        currentPillars: [],
        recommendations: [{
          type: "add",
          pillarName: "Get Started",
          reason: "You haven't set up any content pillars yet. Complete onboarding to get AI-recommended pillars based on your profile.",
          priority: "high",
        }],
        summary: "No pillars configured. Please complete onboarding to set up your content strategy.",
        nextReviewDate: getNextReviewDate(),
      })
    }

    // Calculate performance for each pillar
    const pillarPerformance: PillarPerformance[] = pillars.map(pillar => {
      const pillarContent = content.filter(c => c.pillarId === pillar.id)
      const published = pillarContent.filter(c => c.status === "published")
      const scheduled = pillarContent.filter(c => c.status === "scheduled")
      const drafts = pillarContent.filter(c => c.status === "draft")

      const dates = pillarContent
        .map(c => c.date)
        .filter(d => d)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())

      return {
        pillarId: pillar.id,
        pillarName: pillar.name,
        totalContent: pillarContent.length,
        publishedContent: published.length,
        scheduledContent: scheduled.length,
        draftContent: drafts.length,
        lastContentDate: dates[0] || null,
        engagementScore: 0, // Future: calculate from engagement data
      }
    })

    // Generate AI recommendations
    const recommendations = await generateAIRecommendations(
      userId,
      pillarPerformance,
      userProfile,
      themeContexts,
      sessionData.user.persona
    )

    const response: ReviewResponse = {
      lastReviewDate: new Date().toISOString(),
      currentPillars: pillarPerformance,
      recommendations: recommendations.recommendations,
      summary: recommendations.summary,
      nextReviewDate: getNextReviewDate(),
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Error generating pillar review:", error)
    return NextResponse.json(
      { error: "Failed to generate pillar review" },
      { status: 500 }
    )
  }
}

async function generateAIRecommendations(
  userId: string,
  performance: PillarPerformance[],
  userProfile: any,
  themeContexts: ThemeContext[],
  persona: string | null
): Promise<{ recommendations: PillarRecommendation[]; summary: string }> {
  const claudeApiKey = process.env.CLAUDE_API_KEY

  if (!claudeApiKey) {
    // Return basic recommendations without AI
    return generateBasicRecommendations(performance)
  }

  try {
    const anthropic = new Anthropic({ apiKey: claudeApiKey })
    const model = "claude-sonnet-4-20250514"

    // Build context
    const performanceData = performance.map(p => ({
      name: p.pillarName,
      total: p.totalContent,
      published: p.publishedContent,
      scheduled: p.scheduledContent,
      drafts: p.draftContent,
      lastContent: p.lastContentDate,
    }))

    const userContext = userProfile ? {
      profession: userProfile.profession,
      industry: userProfile.industry,
      targetAudience: userProfile.targetAudience,
      goals: userProfile.goals,
    } : {}

    const prompt = `You are a content strategy advisor. Analyze the following content pillar performance data and provide recommendations.

USER CONTEXT:
${JSON.stringify(userContext, null, 2)}

PERSONA: ${persona || "Not specified"}

CURRENT PILLARS PERFORMANCE (last 30 days):
${JSON.stringify(performanceData, null, 2)}

THEME CONTEXTS FROM USER:
${themeContexts.map(tc => `- ${tc.question}: ${tc.answer}`).join('\n') || "No additional context"}

Analyze this data and provide:
1. A brief summary (2-3 sentences) of their content strategy health
2. Specific recommendations for each pillar (keep, modify, remove) or suggest new pillars

Consider:
- Pillars with no recent content may need attention or removal
- Content balance across pillars
- Alignment with user's goals and target audience
- Opportunities based on their industry/profession

Return your response as JSON:
{
  "summary": "Brief overall assessment",
  "recommendations": [
    {
      "type": "keep|modify|remove|add",
      "pillarName": "Pillar name",
      "reason": "Why this recommendation",
      "suggestedAction": "Specific action to take (if applicable)",
      "priority": "high|medium|low"
    }
  ]
}

Only return the JSON, no other text.`

    const result = await withAIGuardrails(
      userId,
      "pillars/review",
      async () => anthropic.messages.create({
        model,
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }],
      }),
      { model }
    )

    if (!result.success) {
      console.error("AI recommendation error:", result.error)
      return generateBasicRecommendations(performance)
    }

    const text = extractTextContent(result.data!)
    if (text) {
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        return {
          summary: parsed.summary || "Review completed.",
          recommendations: parsed.recommendations || [],
        }
      }
    }

    return generateBasicRecommendations(performance)
  } catch (error) {
    console.error("AI recommendation error:", error)
    return generateBasicRecommendations(performance)
  }
}

function generateBasicRecommendations(performance: PillarPerformance[]): {
  recommendations: PillarRecommendation[]
  summary: string
} {
  const recommendations: PillarRecommendation[] = []
  const now = new Date()
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  for (const pillar of performance) {
    // Check for inactive pillars
    if (pillar.lastContentDate) {
      const lastDate = new Date(pillar.lastContentDate)
      if (lastDate < thirtyDaysAgo) {
        recommendations.push({
          type: "modify",
          pillarId: pillar.pillarId,
          pillarName: pillar.pillarName,
          reason: `No content created in the last 30 days. Consider if this pillar is still relevant to your goals.`,
          suggestedAction: "Create new content for this pillar or consider removing it.",
          priority: "medium",
        })
      }
    } else if (pillar.totalContent === 0) {
      recommendations.push({
        type: "remove",
        pillarId: pillar.pillarId,
        pillarName: pillar.pillarName,
        reason: "No content has been created for this pillar since setup.",
        suggestedAction: "Either start creating content or remove this pillar.",
        priority: "high",
      })
    }

    // Acknowledge well-performing pillars
    if (pillar.publishedContent >= 5) {
      recommendations.push({
        type: "keep",
        pillarId: pillar.pillarId,
        pillarName: pillar.pillarName,
        reason: `Strong performance with ${pillar.publishedContent} published posts.`,
        priority: "low",
      })
    }
  }

  // Check for pillar balance
  const totalContent = performance.reduce((sum, p) => sum + p.totalContent, 0)
  const avgContent = totalContent / performance.length

  for (const pillar of performance) {
    if (pillar.totalContent < avgContent * 0.5 && pillar.totalContent > 0) {
      if (!recommendations.find(r => r.pillarId === pillar.pillarId && r.type === "modify")) {
        recommendations.push({
          type: "modify",
          pillarId: pillar.pillarId,
          pillarName: pillar.pillarName,
          reason: "This pillar has less content than others. Consider increasing focus.",
          priority: "low",
        })
      }
    }
  }

  const summary = recommendations.length === 0
    ? "Your content pillars are well-balanced. Keep up the consistent posting!"
    : `Found ${recommendations.length} recommendations to improve your content strategy.`

  return { recommendations, summary }
}

function getNextReviewDate(): string {
  const next = new Date()
  next.setMonth(next.getMonth() + 1)
  next.setDate(1) // First of next month
  return next.toISOString()
}

/**
 * POST /api/pillars/review
 * Apply a pillar recommendation
 */
export async function POST(request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()

    if (!sessionData?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = sessionData.user.userId
    const body = await request.json()
    const { action, pillarId, pillarName, newPillarData } = body

    switch (action) {
      case "remove":
        if (!pillarId) {
          return NextResponse.json({ error: "Pillar ID required" }, { status: 400 })
        }
        const removeSuccess = await supabaseDb.deletePillar(pillarId)
        if (!removeSuccess) {
          return NextResponse.json({ error: "Failed to remove pillar" }, { status: 500 })
        }
        return NextResponse.json({ success: true, message: `Pillar "${pillarName}" removed` })

      case "add":
        if (!newPillarData?.name) {
          return NextResponse.json({ error: "Pillar name required" }, { status: 400 })
        }
        const addSuccess = await supabaseDb.appendPillar({
          id: `pillar_${Date.now()}`,
          userId,
          name: newPillarData.name,
          description: newPillarData.description || "",
          exampleTopics: newPillarData.exampleTopics || "",
          hashtags: newPillarData.hashtags || "",
        })
        if (!addSuccess) {
          return NextResponse.json({ error: "Failed to add pillar" }, { status: 500 })
        }
        return NextResponse.json({ success: true, message: `Pillar "${newPillarData.name}" added` })

      case "dismiss":
        // Just acknowledge the dismissal - no action needed
        return NextResponse.json({ success: true, message: "Recommendation dismissed" })

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }
  } catch (error) {
    console.error("Error applying pillar recommendation:", error)
    return NextResponse.json(
      { error: "Failed to apply recommendation" },
      { status: 500 }
    )
  }
}
