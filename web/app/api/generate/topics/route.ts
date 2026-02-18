import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb, ContentItem, Pillar, Schedule, Angle, ThemeContext } from "@/lib/supabase-db"
import { v4 as uuidv4 } from "uuid"
import { getCurrentUser, SessionData } from "@/lib/session"
import type { UserProfile } from "@/lib/auth"
import {
  withAIGuardrails,
  rateLimitResponse,
  extractTextContent,
} from "@/lib/ai-guardrails"

interface TopicGeneration {
  id: string
  date: string
  weekday: string
  pillarId: string
  angleId: string
  topic: string
  hook: string
  whyThisWorks: string
}

export async function POST(request: NextRequest) {
  try {
    const { days = 7, topicsPerDay = 3 } = await request.json()

    const claudeApiKey = process.env.CLAUDE_API_KEY
    if (!claudeApiKey) {
      return NextResponse.json(
        { error: "Claude API key not configured" },
        { status: 500 }
      )
    }

    // Get current authenticated user (optional for backward compatibility)
    let sessionData: SessionData | null = null
    let themeContexts: ThemeContext[] = []
    let userProfile: UserProfile | null = null

    try {
      sessionData = await getCurrentUser()
      if (sessionData?.user?.userId) {
        // Fetch user's theme contexts for personalized generation
        themeContexts = await supabaseDb.getThemeContexts(sessionData.user.userId)
        userProfile = sessionData.profile
      }
    } catch (error) {
      // Continue without user context if auth fails (backward compatibility)
      console.log("No authenticated user, generating without personalization")
    }

    const userId = sessionData?.user?.userId

    // Require authentication for AI generation
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    // Fetch configuration data and existing content (filtered by userId if available)
    const [pillars, schedule, angles, voice, existingContent] = await Promise.all([
      supabaseDb.getPillars(userId),
      supabaseDb.getSchedule(userId),
      supabaseDb.getAngles(userId),
      supabaseDb.getVoice(userId),
      supabaseDb.getContentCalendar(userId),
    ])

    if (pillars.length === 0) {
      return NextResponse.json(
        { error: "No themes configured. Please add themes first." },
        { status: 400 }
      )
    }

    // Calculate the 3-week limit (21 days from today)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const maxAllowedDate = new Date(today)
    maxAllowedDate.setDate(today.getDate() + 21) // 3 weeks ahead max

    // Find the last date with content and start from the day after
    let startDate: Date
    if (existingContent.length > 0) {
      const dates = existingContent
        .map(c => c.date)
        .filter(d => d)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())

      if (dates.length > 0) {
        const lastDate = new Date(dates[0])
        startDate = new Date(lastDate)
        startDate.setDate(startDate.getDate() + 1) // Start from day after last content
      } else {
        startDate = new Date(today) // No valid dates, start from today
      }
    } else {
      startDate = new Date(today) // No content yet, start from today
    }

    // Check if startDate exceeds the 3-week limit
    if (startDate > maxAllowedDate) {
      const maxDateStr = maxAllowedDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      })
      return NextResponse.json(
        {
          error: `Cannot generate topics beyond 3 weeks. Maximum allowed date is ${maxDateStr}. Please wait or archive existing topics.`,
          maxAllowedDate: maxAllowedDate.toISOString().split("T")[0],
          currentLastDate: existingContent.length > 0 ? existingContent[0].date : null
        },
        { status: 400 }
      )
    }

    // Adjust days if it would exceed the 3-week limit
    const daysUntilLimit = Math.floor((maxAllowedDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
    const actualDays = Math.min(days, daysUntilLimit)

    if (actualDays < days) {
      console.log(`Limiting generation to ${actualDays} days (requested ${days}) due to 3-week limit`)
    }

    const anthropic = new Anthropic({ apiKey: claudeApiKey })
    const model = "claude-sonnet-4-20250514"

    // Generate topics for each day
    const allTopics: TopicGeneration[] = []
    const start = startDate
    const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

    for (let i = 0; i < actualDays; i++) {
      const currentDate = new Date(start)
      currentDate.setDate(start.getDate() + i)
      const dateStr = currentDate.toISOString().split("T")[0]
      const weekday = weekdays[currentDate.getDay()]

      // Get schedule for this day
      const daySchedule = schedule.find(s => s.day === weekday)
      if (!daySchedule || daySchedule.pillarId === "OFF" || !daySchedule.pillarId) {
        continue // Skip off days
      }

      const pillar = pillars.find(p => p.id === daySchedule.pillarId)
      const angle = angles.find(a => a.id === daySchedule.angleId)

      if (!pillar) continue

      // Get theme-specific context for this pillar
      const pillarContext = themeContexts.filter(tc => tc.themeId === pillar.id)

      // Build prompt with user context
      const prompt = buildTopicPrompt(pillar, angle, voice, topicsPerDay, dateStr, pillarContext, userProfile)

      // Call AI with guardrails
      const result = await withAIGuardrails(
        userId,
        "generate/topics",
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
        console.error(`Error generating topics for ${dateStr}:`, result.error)
        continue
      }

      const textContent = extractTextContent(result.data!)
      if (textContent) {
        const topics = parseTopicResponse(textContent, dateStr, weekday, pillar.id, daySchedule.angleId || "")
        allTopics.push(...topics)
      }
    }

    // Save topics to Google Sheets
    if (allTopics.length > 0) {
      const contentItems: Partial<ContentItem>[] = allTopics.map(topic => ({
        id: topic.id,
        date: topic.date,
        weekday: topic.weekday,
        pillarId: topic.pillarId,
        angleId: topic.angleId,
        topic: topic.topic,
        hook: topic.hook,
        whyThisWorks: topic.whyThisWorks,
        status: "idea",
      }))

      await supabaseDb.appendContent(contentItems)
    }

    // Calculate date range for response
    const startDateStr = start.toISOString().split("T")[0]
    const endDate = new Date(start)
    endDate.setDate(start.getDate() + days - 1)
    const endDateStr = endDate.toISOString().split("T")[0]

    return NextResponse.json({
      success: true,
      topics: allTopics,
      count: allTopics.length,
      dateRange: {
        start: startDateStr,
        end: endDateStr,
      },
      message: `Generated ${allTopics.length} topics for ${startDateStr} to ${endDateStr}`,
    })
  } catch (error) {
    console.error("Error generating topics:", error)
    return NextResponse.json(
      { error: "Failed to generate topics" },
      { status: 500 }
    )
  }
}

function buildTopicPrompt(
  pillar: Pillar,
  angle: Angle | undefined,
  voice: Record<string, string>,
  count: number,
  date: string,
  themeContext: ThemeContext[] = [],
  userProfile: UserProfile | null = null
): string {
  const voiceGuidelines = Object.entries(voice)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n")

  // Build user context section from profile
  let userContextSection = ""
  if (userProfile) {
    const profileDetails: string[] = []
    if (userProfile.profession) profileDetails.push(`- Profession: ${userProfile.profession}`)
    if (userProfile.industry) profileDetails.push(`- Industry: ${userProfile.industry}`)
    if (userProfile.experienceYears) profileDetails.push(`- Experience: ${userProfile.experienceYears} years`)
    if (userProfile.companyName) profileDetails.push(`- Company: ${userProfile.companyName}`)
    if (userProfile.productName) profileDetails.push(`- Product: ${userProfile.productName}`)
    if (userProfile.productDescription) profileDetails.push(`- Product Description: ${userProfile.productDescription}`)
    if (userProfile.targetAudience) profileDetails.push(`- Target Audience: ${userProfile.targetAudience}`)
    if (userProfile.bio) profileDetails.push(`- Bio: ${userProfile.bio}`)
    if (userProfile.goals) profileDetails.push(`- Goals: ${userProfile.goals}`)

    if (profileDetails.length > 0) {
      userContextSection = `
USER PROFILE:
${profileDetails.join("\n")}
`
    }
  }

  // Build theme-specific context section from onboarding answers
  let themeContextSection = ""
  if (themeContext.length > 0) {
    const contextEntries = themeContext
      .filter(tc => tc.answer && tc.answer.trim() !== "")
      .map(tc => `- ${tc.question}: ${tc.answer}`)
      .join("\n")

    if (contextEntries) {
      themeContextSection = `
THEME-SPECIFIC CONTEXT:
${contextEntries}
`
    }
  }

  return `You are a content strategist helping create social media topics for a professional.
${userContextSection}
PILLAR: ${pillar.name}
Description: ${pillar.description}
Example Topics: ${pillar.exampleTopics}
${themeContextSection}
${angle ? `ANGLE: ${angle.name}
Description: ${angle.description}
Guidelines: ${angle.guidelines}` : ""}

VOICE GUIDELINES:
${voiceGuidelines || "Professional, insightful, authentic"}

Generate ${count} unique topic ideas for ${date}. The topics should be:
- Highly personalized to the user's background and context
- Relevant to their target audience
- Aligned with their goals and expertise
- Fresh and engaging, not generic

For each topic provide:
1. A compelling topic title (max 100 chars)
2. A hook line that creates curiosity (max 200 chars)
3. Why this topic works for engagement

Return as JSON array:
[
  {
    "topic": "Topic title here",
    "hook": "Hook line here",
    "whyThisWorks": "Explanation here"
  }
]

Only return the JSON array, no other text.`
}

function parseTopicResponse(
  response: string,
  date: string,
  weekday: string,
  pillarId: string,
  angleId: string
): TopicGeneration[] {
  try {
    // Extract JSON from response
    const jsonMatch = response.match(/\[[\s\S]*\]/)
    if (!jsonMatch) return []

    const topics = JSON.parse(jsonMatch[0])
    return topics.map((t: any, index: number) => ({
      id: `${date}-${pillarId}-${index + 1}-${uuidv4().slice(0, 4)}`,
      date,
      weekday,
      pillarId,
      angleId,
      topic: t.topic || "",
      hook: t.hook || "",
      whyThisWorks: t.whyThisWorks || "",
    }))
  } catch (error) {
    console.error("Error parsing topic response:", error)
    return []
  }
}
