import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

export async function POST(request: NextRequest) {
  try {
    const { prompt, templateId, platforms } = await request.json()

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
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

    // Get current user for data isolation
    let userId: string | undefined
    try {
      const sessionData = await getCurrentUser()
      userId = sessionData?.user?.userId
    } catch (error) {
      console.log("No authenticated user, using default voice settings")
    }

    // Fetch voice settings for personalization (filtered by userId)
    const voice = await supabaseDb.getVoice(userId)
    const voiceGuidelines = Object.entries(voice)
      .map(([key, value]) => `- ${key}: ${value}`)
      .join("\n")

    const anthropic = new Anthropic({ apiKey: claudeApiKey })

    const results: { linkedin?: string; twitter?: string } = {}

    // Generate LinkedIn content if requested
    if (platforms.includes("LinkedIn")) {
      const linkedInResponse = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2000,
        messages: [{
          role: "user",
          content: `${prompt}

Voice Guidelines:
${voiceGuidelines || "Professional, insightful, authentic"}

Write this as a LinkedIn post:
- Length: 1200-1500 characters
- Start with a strong hook (first 2 lines are crucial)
- Use line breaks for readability
- Include 2-3 relevant hashtags at the end
- End with a conversation-starter question or CTA
- Be authentic, no generic advice
- No emojis unless absolutely necessary

Write only the post content, no explanations.`
        }],
      })

      if (linkedInResponse.content[0].type === "text") {
        results.linkedin = linkedInResponse.content[0].text.trim()
      }
    }

    // Generate Twitter content if requested
    if (platforms.includes("Twitter")) {
      const twitterResponse = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{
          role: "user",
          content: `${prompt}

Voice Guidelines:
${voiceGuidelines || "Concise, punchy, authentic"}

Write this as a Twitter/X post:
- Max 280 characters for a single tweet
- If more depth needed, create a thread (3-5 tweets, each max 280 chars)
- Start with strongest insight
- No hashtags unless highly relevant
- Be direct, no filler words

For threads, separate tweets with ---

Write only the post content, no explanations.`
        }],
      })

      if (twitterResponse.content[0].type === "text") {
        results.twitter = twitterResponse.content[0].text.trim()
      }
    }

    return NextResponse.json({
      success: true,
      templateId,
      ...results,
    })
  } catch (error) {
    console.error("Error generating template content:", error)
    return NextResponse.json(
      { error: "Failed to generate content" },
      { status: 500 }
    )
  }
}
