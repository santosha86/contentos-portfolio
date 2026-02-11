/**
 * A/B Variant Generator API
 *
 * Generates 2-3 content variants for A/B testing.
 * Takes existing content and creates variations with different:
 * - Hooks/opening lines
 * - Tones (more casual, more professional, etc.)
 * - Structures (listicle vs narrative)
 *
 * @see DELIVERY_TRACKER.csv P4B-04
 */

import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { checkRateLimit, recordAICall, estimateCost } from "@/lib/ai-rate-limit"

const anthropic = new Anthropic()

interface VariantRequest {
  content: string
  platform: "linkedin" | "twitter"
  variantCount?: number // 2-3, default 2
  userId?: string // For rate limiting
  variationStyles?: ("hook" | "tone" | "structure")[]
}

interface ContentVariant {
  id: string
  content: string
  hook: string
  variationType: string
  description: string
  hashtags: string[]
}

interface VariantResponse {
  success: boolean
  originalContent: string
  variants: ContentVariant[]
  metadata: {
    platform: string
    variantCount: number
    tokensUsed: number
    estimatedCost: number
    generatedAt: string
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as VariantRequest

    // Validate required fields
    if (!body.content || body.content.trim().length < 50) {
      return NextResponse.json(
        { success: false, error: "Content must be at least 50 characters" },
        { status: 400 }
      )
    }

    if (!body.platform || !["linkedin", "twitter"].includes(body.platform)) {
      return NextResponse.json(
        { success: false, error: "Platform must be 'linkedin' or 'twitter'" },
        { status: 400 }
      )
    }

    const variantCount = Math.min(Math.max(body.variantCount || 2, 2), 3)
    const userId = body.userId || "anonymous"
    const variationStyles = body.variationStyles || ["hook", "tone", "structure"]

    // Check rate limit
    const rateLimitCheck = checkRateLimit(userId)
    if (!rateLimitCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: rateLimitCheck.reason,
          retryAfter: rateLimitCheck.retryAfter,
        },
        { status: 429 }
      )
    }

    // Generate variants
    const prompt = buildVariantPrompt(
      body.content,
      body.platform,
      variantCount,
      variationStyles
    )

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 3000,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })

    // Extract text response
    const textContent = response.content[0]
    if (textContent.type !== "text") {
      throw new Error("Unexpected response type from Claude")
    }

    // Parse JSON response
    const jsonText = extractJSON(textContent.text)
    const result = JSON.parse(jsonText)

    // Calculate tokens and cost
    const inputTokens = response.usage?.input_tokens || 0
    const outputTokens = response.usage?.output_tokens || 0
    const totalTokens = inputTokens + outputTokens
    const cost = estimateCost(inputTokens, outputTokens)

    // Record the AI call
    recordAICall(userId, totalTokens, cost)

    // Format response
    const variants: ContentVariant[] = result.variants.map(
      (v: {
        content: string
        hook: string
        variationType: string
        description: string
        hashtags?: string[]
      }, i: number) => ({
        id: `variant-${i + 1}`,
        content: v.content,
        hook: v.hook,
        variationType: v.variationType,
        description: v.description,
        hashtags: v.hashtags || [],
      })
    )

    const apiResponse: VariantResponse = {
      success: true,
      originalContent: body.content,
      variants,
      metadata: {
        platform: body.platform,
        variantCount: variants.length,
        tokensUsed: totalTokens,
        estimatedCost: cost,
        generatedAt: new Date().toISOString(),
      },
    }

    return NextResponse.json(apiResponse)
  } catch (error) {
    console.error("Variant generation error:", error)

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error generating variants"

    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    )
  }
}

/**
 * Build the prompt for generating content variants
 */
function buildVariantPrompt(
  content: string,
  platform: "linkedin" | "twitter",
  variantCount: number,
  variationStyles: string[]
): string {
  const platformGuidelines =
    platform === "linkedin"
      ? `LINKEDIN GUIDELINES:
- First line is crucial - must stop the scroll
- Optimal length: 150-300 words
- Use short paragraphs (1-2 sentences each)
- Include 3-5 relevant hashtags at the end
- End with a question or CTA`
      : `TWITTER/X GUIDELINES:
- Keep under 280 characters for single tweets
- Threads should be clearly connected
- Use 1-2 hashtags maximum
- Clear CTA for engagement`

  const styleInstructions = variationStyles
    .map((style) => {
      switch (style) {
        case "hook":
          return "- Create a completely different opening hook/first line that grabs attention in a new way"
        case "tone":
          return "- Adjust the tone (more conversational, more authoritative, more empathetic, etc.)"
        case "structure":
          return "- Change the structure (listicle vs narrative, short vs detailed, question-led vs statement-led)"
        default:
          return ""
      }
    })
    .filter(Boolean)
    .join("\n")

  return `You are an expert social media content strategist specializing in A/B testing.

TASK: Generate ${variantCount} distinct variants of the following ${platform} content for A/B testing.

ORIGINAL CONTENT:
"""
${content}
"""

${platformGuidelines}

VARIATION REQUIREMENTS:
${styleInstructions}

IMPORTANT:
- Each variant must convey the SAME core message/value
- Variants should be clearly different enough to test meaningfully
- Maintain the author's voice while varying the approach
- Keep the platform best practices in mind

Generate exactly ${variantCount} variants.

Return ONLY valid JSON in this exact format:
{
  "variants": [
    {
      "content": "Full variant content here",
      "hook": "The opening line/hook",
      "variationType": "hook" | "tone" | "structure",
      "description": "Brief explanation of what makes this variant different (e.g., 'Question-led hook targeting curiosity')",
      "hashtags": ["#hashtag1", "#hashtag2"]
    }
  ]
}`
}

/**
 * Extract JSON from response that might be wrapped in markdown
 */
function extractJSON(text: string): string {
  // Try to find JSON in markdown code block
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim()
  }

  // Try to find raw JSON object
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    return jsonMatch[0]
  }

  return text.trim()
}
