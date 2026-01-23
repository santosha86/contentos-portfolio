import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser, SessionData } from "@/lib/session"
import type { UserProfile } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { contentId, targetPlatform } = await request.json()

    if (!contentId) {
      return NextResponse.json(
        { error: "Content ID is required" },
        { status: 400 }
      )
    }

    if (!targetPlatform || !["linkedin", "twitter"].includes(targetPlatform)) {
      return NextResponse.json(
        { error: "Target platform must be 'linkedin' or 'twitter'" },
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

    // Get current authenticated user
    let sessionData: SessionData | null = null
    let userProfile: UserProfile | null = null

    try {
      sessionData = await getCurrentUser()
      if (sessionData?.profile) {
        userProfile = sessionData.profile
      }
    } catch (error) {
      console.log("No authenticated user, generating without personalization")
    }

    const userId = sessionData?.user?.userId

    // Fetch the content item
    const allContent = await supabaseDb.getContentCalendar(userId)
    const content = allContent.find(c => c.id === contentId)

    if (!content) {
      return NextResponse.json(
        { error: "Content not found" },
        { status: 404 }
      )
    }

    // Validate source content exists
    if (targetPlatform === "twitter" && !content.liDraft) {
      return NextResponse.json(
        { error: "No LinkedIn content to convert. Generate LinkedIn content first." },
        { status: 400 }
      )
    }

    if (targetPlatform === "linkedin" && !content.xDraft) {
      return NextResponse.json(
        { error: "No Twitter content to convert. Generate Twitter content first." },
        { status: 400 }
      )
    }

    // Get voice settings
    const voice = await supabaseDb.getVoice(userId)

    const anthropic = new Anthropic({ apiKey: claudeApiKey })

    let generatedContent = ""
    let contentType = "single"

    if (targetPlatform === "twitter") {
      // Convert LinkedIn to Twitter
      const prompt = buildLinkedInToTwitterPrompt(content.liDraft, voice, userProfile)
      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      })

      if (response.content[0].type === "text") {
        const parsed = parseTwitterResponse(response.content[0].text)
        generatedContent = parsed.content
        contentType = parsed.type
      }

      // Update content in Google Sheets
      await supabaseDb.updateContent(contentId, {
        xDraft: generatedContent,
        xContentType: contentType,
      })

      return NextResponse.json({
        success: true,
        platform: "twitter",
        content: generatedContent,
        contentType,
      })
    } else {
      // Convert Twitter to LinkedIn
      const prompt = buildTwitterToLinkedInPrompt(content.xDraft, voice, userProfile)
      const response = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      })

      if (response.content[0].type === "text") {
        generatedContent = response.content[0].text.trim()
      }

      // Update content in Google Sheets
      await supabaseDb.updateContent(contentId, {
        liDraft: generatedContent,
      })

      return NextResponse.json({
        success: true,
        platform: "linkedin",
        content: generatedContent,
      })
    }
  } catch (error) {
    console.error("Error repurposing content:", error)
    return NextResponse.json(
      { error: "Failed to repurpose content" },
      { status: 500 }
    )
  }
}

function buildLinkedInToTwitterPrompt(
  linkedInContent: string,
  voice: Record<string, string>,
  userProfile: UserProfile | null
): string {
  const voiceGuidelines = Object.entries(voice)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join("\n")

  let authorContext = ""
  if (userProfile) {
    const details: string[] = []
    if (userProfile.industry) details.push(`- Industry: ${userProfile.industry}`)
    if (userProfile.targetAudience) details.push(`- Target audience: ${userProfile.targetAudience}`)
    if (details.length > 0) {
      authorContext = `
AUTHOR CONTEXT:
${details.join("\n")}
`
    }
  }

  return `Convert this LinkedIn post to Twitter format.

ORIGINAL LINKEDIN POST:
${linkedInContent}
${authorContext}
VOICE GUIDELINES:
${voiceGuidelines || "Concise, punchy, authentic"}

CONVERSION RULES:
- Extract the core insight/message
- Make it punchy and concise
- If content is substantial, create a thread (3-5 tweets max)
- First tweet must hook the reader
- Remove corporate fluff
- Keep authentic voice
- No hashtags unless highly relevant
- Each tweet max 280 characters

Return format:
TYPE: single OR thread
CONTENT:
[tweet content]

For threads, separate tweets with ---`
}

function buildTwitterToLinkedInPrompt(
  twitterContent: string,
  voice: Record<string, string>,
  userProfile: UserProfile | null
): string {
  const voiceGuidelines = Object.entries(voice)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join("\n")

  let authorContext = ""
  if (userProfile) {
    const details: string[] = []
    if (userProfile.profession) details.push(`- Profession: ${userProfile.profession}`)
    if (userProfile.industry) details.push(`- Industry: ${userProfile.industry}`)
    if (userProfile.targetAudience) details.push(`- Target audience: ${userProfile.targetAudience}`)
    if (details.length > 0) {
      authorContext = `
AUTHOR CONTEXT:
${details.join("\n")}
`
    }
  }

  return `Expand this Twitter post into a LinkedIn post.

ORIGINAL TWITTER CONTENT:
${twitterContent}
${authorContext}
VOICE GUIDELINES:
${voiceGuidelines || "Professional, insightful, authentic"}

EXPANSION RULES:
- Keep the core message intact
- Add context and depth
- Use professional LinkedIn tone
- Add a personal perspective or story element
- Include a call-to-action or question at the end
- Target 1200-1500 characters
- Use line breaks for readability
- Add 2-3 relevant hashtags at the end

Write only the LinkedIn post, no explanations.`
}

function parseTwitterResponse(response: string): { type: string; content: string } {
  const typeMatch = response.match(/TYPE:\s*(single|thread)/i)
  const contentMatch = response.match(/CONTENT:\s*([\s\S]+)/i)

  return {
    type: typeMatch ? typeMatch[1].toLowerCase() : "single",
    content: contentMatch ? contentMatch[1].trim() : response.trim(),
  }
}
