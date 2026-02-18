import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb, Pillar, Angle, ThemeContext } from "@/lib/supabase-db"
import { getCurrentUser, SessionData } from "@/lib/session"
import type { UserProfile } from "@/lib/auth"
import {
  withAIGuardrails,
  rateLimitResponse,
  aiErrorResponse,
  extractTextContent,
} from "@/lib/ai-guardrails"

export async function POST(request: NextRequest) {
  try {
    const { contentId } = await request.json()

    if (!contentId) {
      return NextResponse.json(
        { error: "Content ID is required" },
        { status: 400 }
      )
    }

    const claudeApiKey = process.env.CLAUDE_API_KEY
    if (!claudeApiKey) {
      return NextResponse.json(
        { error: "Claude API key not configured" },
        { status: 500 }
      )
    }

    // Get current authenticated user first for data isolation
    let sessionData: SessionData | null = null
    let themeContexts: ThemeContext[] = []
    let userProfile: UserProfile | null = null

    try {
      sessionData = await getCurrentUser()
      if (sessionData?.user?.userId) {
        themeContexts = await supabaseDb.getThemeContexts(sessionData.user.userId)
        userProfile = sessionData.profile
      }
    } catch (error) {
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

    // Fetch the content item (filtered by userId for data isolation)
    const allContent = await supabaseDb.getContentCalendar(userId)
    const content = allContent.find(c => c.id === contentId)

    if (!content) {
      return NextResponse.json(
        { error: "Content not found" },
        { status: 404 }
      )
    }

    // Validate 3-week limit for content generation
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const maxAllowedDate = new Date(today)
    maxAllowedDate.setDate(today.getDate() + 21) // 3 weeks ahead max

    if (content.date) {
      const contentDate = new Date(content.date)
      contentDate.setHours(0, 0, 0, 0)

      if (contentDate > maxAllowedDate) {
        const maxDateStr = maxAllowedDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric"
        })
        return NextResponse.json(
          {
            error: `Content can only be generated for topics within the next 3 weeks. Maximum allowed date is ${maxDateStr}.`,
            maxAllowedDate: maxAllowedDate.toISOString().split("T")[0],
            contentDate: content.date
          },
          { status: 400 }
        )
      }
    }

    // Fetch configuration data (filtered by userId if available)
    const [pillars, angles, voice] = await Promise.all([
      supabaseDb.getPillars(userId),
      supabaseDb.getAngles(userId),
      supabaseDb.getVoice(userId),
    ])

    const pillar = pillars.find(p => p.id === content.pillarId)
    const angle = angles.find(a => a.id === content.angleId)

    // Get theme-specific context for this pillar
    const pillarContext = pillar
      ? themeContexts.filter(tc => tc.themeId === pillar.id)
      : []

    const anthropic = new Anthropic({ apiKey: claudeApiKey })
    const model = "claude-sonnet-4-20250514"

    // Generate LinkedIn post with guardrails
    const linkedInPrompt = buildLinkedInPrompt(content.topic, content.hook, pillar, angle, voice, pillarContext, userProfile)
    const linkedInResult = await withAIGuardrails(
      userId,
      "generate/content/linkedin",
      async () => anthropic.messages.create({
        model,
        max_tokens: 2000,
        messages: [{ role: "user", content: linkedInPrompt }],
      }),
      { model }
    )

    if (!linkedInResult.success) {
      if (linkedInResult.rateLimited) {
        return rateLimitResponse(linkedInResult.error!, linkedInResult.resetAt)
      }
      return aiErrorResponse(linkedInResult.error!)
    }

    const liDraft = extractTextContent(linkedInResult.data!)

    // Generate Twitter/X post with guardrails
    const twitterPrompt = buildTwitterPrompt(content.topic, content.hook, pillar, angle, voice, pillarContext, userProfile)
    const twitterResult = await withAIGuardrails(
      userId,
      "generate/content/twitter",
      async () => anthropic.messages.create({
        model,
        max_tokens: 1000,
        messages: [{ role: "user", content: twitterPrompt }],
      }),
      { model }
    )

    if (!twitterResult.success) {
      if (twitterResult.rateLimited) {
        return rateLimitResponse(twitterResult.error!, twitterResult.resetAt)
      }
      return aiErrorResponse(twitterResult.error!)
    }

    const twitterText = extractTextContent(twitterResult.data!)
    const { content: xDraft, type: xContentType } = parseTwitterResponse(twitterText)

    // Generate image prompt with guardrails
    const imagePromptText = buildImagePromptPrompt(content.topic)
    const imageResult = await withAIGuardrails(
      userId,
      "generate/content/image",
      async () => anthropic.messages.create({
        model,
        max_tokens: 500,
        messages: [{ role: "user", content: imagePromptText }],
      }),
      { model }
    )

    if (!imageResult.success) {
      if (imageResult.rateLimited) {
        return rateLimitResponse(imageResult.error!, imageResult.resetAt)
      }
      return aiErrorResponse(imageResult.error!)
    }

    const imagePrompt = extractTextContent(imageResult.data!)

    // Update content in Google Sheets
    const updateSuccess = await supabaseDb.updateContent(contentId, {
      liDraft,
      xDraft,
      xContentType,
      imagePrompt,
      status: "draft",
    })

    if (!updateSuccess) {
      return NextResponse.json(
        { error: "Failed to save generated content" },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      liDraft,
      xDraft,
      xContentType,
      imagePrompt,
    })
  } catch (error) {
    console.error("Error generating content:", error)
    return NextResponse.json(
      { error: "Failed to generate content" },
      { status: 500 }
    )
  }
}

function buildUserContextSection(userProfile: UserProfile | null): string {
  if (!userProfile) return ""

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
    return `
AUTHOR PROFILE:
${profileDetails.join("\n")}
`
  }
  return ""
}

function buildThemeContextSection(themeContext: ThemeContext[]): string {
  if (themeContext.length === 0) return ""

  const contextEntries = themeContext
    .filter(tc => tc.answer && tc.answer.trim() !== "")
    .map(tc => `- ${tc.question}: ${tc.answer}`)
    .join("\n")

  if (contextEntries) {
    return `
THEME-SPECIFIC CONTEXT:
${contextEntries}
`
  }
  return ""
}

function buildLinkedInPrompt(
  topic: string,
  hook: string,
  pillar: Pillar | undefined,
  angle: Angle | undefined,
  voice: Record<string, string>,
  themeContext: ThemeContext[] = [],
  userProfile: UserProfile | null = null
): string {
  const voiceGuidelines = Object.entries(voice)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n")

  const userContextSection = buildUserContextSection(userProfile)
  const themeContextSection = buildThemeContextSection(themeContext)

  return `Write a LinkedIn post about: ${topic}

Hook to use as inspiration: ${hook}
${userContextSection}
${pillar ? `Content Pillar: ${pillar.name}
Description: ${pillar.description}` : ""}
${themeContextSection}
${angle ? `Angle: ${angle.name}
Guidelines: ${angle.guidelines}` : ""}

Voice Guidelines:
${voiceGuidelines || "Professional, insightful, authentic"}

Requirements:
- Length: 1200-1500 characters (LinkedIn's sweet spot)
- Start with a strong hook (first 2 lines are crucial)
- Use line breaks for readability
- Include 2-3 relevant hashtags at the end
- End with a conversation-starter question or CTA
- Be authentic, share real insights from the author's experience
- Reference specific details from the author's background when relevant
- No emojis unless absolutely necessary

Write only the post content, no explanations.`
}

function buildTwitterPrompt(
  topic: string,
  hook: string,
  pillar: Pillar | undefined,
  angle: Angle | undefined,
  voice: Record<string, string>,
  themeContext: ThemeContext[] = [],
  userProfile: UserProfile | null = null
): string {
  const voiceGuidelines = Object.entries(voice)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n")

  const userContextSection = buildUserContextSection(userProfile)
  const themeContextSection = buildThemeContextSection(themeContext)

  return `Write a Twitter/X post about: ${topic}

Hook to use as inspiration: ${hook}
${userContextSection}
${pillar ? `Content Pillar: ${pillar.name}` : ""}
${themeContextSection}
${angle ? `Angle: ${angle.name}` : ""}

Voice Guidelines:
${voiceGuidelines || "Concise, punchy, authentic"}

Requirements:
- If the topic can be covered concisely: single tweet (max 280 characters)
- If more depth needed: thread format (3-5 tweets, each max 280 chars)
- Start with strongest insight
- Reference the author's specific experience when relevant
- No hashtags unless highly relevant
- Be direct, no filler words

Return format:
TYPE: single OR thread
CONTENT:
[the tweet content]

For threads, separate tweets with ---`
}

function buildImagePromptPrompt(topic: string): string {
  return `Create a DALL-E image prompt for a LinkedIn/Twitter post about: ${topic}

Requirements:
- Professional, clean aesthetic
- Abstract or conceptual representation
- No text in the image
- Suitable for tech/business audience
- Colors: blues, purples, or muted professional tones

Return only the image generation prompt, nothing else. Keep it under 200 characters.`
}

function parseTwitterResponse(response: string): { type: string; content: string } {
  const typeMatch = response.match(/TYPE:\s*(single|thread)/i)
  const contentMatch = response.match(/CONTENT:\s*([\s\S]+)/i)

  return {
    type: typeMatch ? typeMatch[1].toLowerCase() : "single",
    content: contentMatch ? contentMatch[1].trim() : response.trim(),
  }
}
