import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import {
  withAIGuardrails,
  rateLimitResponse,
  aiErrorResponse,
  extractTextContent,
} from "@/lib/ai-guardrails"

export interface VoiceSample {
  id: string
  content: string
  platform: "linkedin" | "twitter"
  addedAt: string
}

export interface VoiceAnalysis {
  sentenceLength: "short" | "medium" | "long"
  vocabularyLevel: "simple" | "moderate" | "complex"
  tonePatterns: string[]
  structuralPatterns: string[]
  emojiUsage: "none" | "minimal" | "moderate" | "heavy"
  hashtagStyle: string
  uniquePhrases: string[]
  writingGuidelines: string
  analyzedAt: string
}

const VOICE_SAMPLES_KEY = "voice_samples"
const VOICE_ANALYSIS_KEY = "voice_analysis"

export async function POST(_request: NextRequest) {
  try {
    const claudeApiKey = process.env.CLAUDE_API_KEY
    if (!claudeApiKey) {
      return NextResponse.json(
        { error: "Claude API key not configured" },
        { status: 500 }
      )
    }

    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId
    const voice = await supabaseDb.getVoice(userId)

    // Get existing samples
    const samplesJson = voice[VOICE_SAMPLES_KEY]
    const samples: VoiceSample[] = samplesJson ? JSON.parse(samplesJson) : []

    if (samples.length < 2) {
      return NextResponse.json(
        { error: "At least 2 voice samples are required for analysis" },
        { status: 400 }
      )
    }

    const anthropic = new Anthropic({ apiKey: claudeApiKey })
    const model = "claude-sonnet-4-20250514"

    const prompt = buildVoiceAnalysisPrompt(samples)

    const result = await withAIGuardrails(
      userId,
      "voice/analyze",
      async () => anthropic.messages.create({
        model,
        max_tokens: 1500,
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

    let analysis: VoiceAnalysis | null = null

    const text = extractTextContent(result.data!)
    if (text) {
      try {
        // Try to parse JSON from response
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])
          analysis = {
            ...parsed,
            analyzedAt: new Date().toISOString(),
          }
        }
      } catch (parseError) {
        console.error("Error parsing voice analysis:", parseError)
        return NextResponse.json(
          { error: "Failed to parse voice analysis results" },
          { status: 500 }
        )
      }
    }

    if (!analysis) {
      return NextResponse.json(
        { error: "Failed to analyze voice samples" },
        { status: 500 }
      )
    }

    // Save the analysis - update the voice record
    const updatedVoice = { ...voice, [VOICE_ANALYSIS_KEY]: JSON.stringify(analysis) }
    await supabaseDb.updateVoice(updatedVoice, userId)

    return NextResponse.json({
      success: true,
      analysis,
    })
  } catch (error) {
    console.error("Error analyzing voice:", error)
    return NextResponse.json(
      { error: "Failed to analyze voice samples" },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId
    const voice = await supabaseDb.getVoice(userId)

    const analysisJson = voice[VOICE_ANALYSIS_KEY]
    const analysis: VoiceAnalysis | null = analysisJson ? JSON.parse(analysisJson) : null

    return NextResponse.json({
      success: true,
      analysis,
      hasAnalysis: !!analysis,
    })
  } catch (error) {
    console.error("Error getting voice analysis:", error)
    return NextResponse.json(
      { error: "Failed to get voice analysis" },
      { status: 500 }
    )
  }
}

function buildVoiceAnalysisPrompt(samples: VoiceSample[]): string {
  const sampleText = samples
    .map((s, i) => `Sample ${i + 1} (${s.platform}):\n${s.content}`)
    .join("\n\n---\n\n")

  return `Analyze these writing samples to extract the author's unique voice and style.

WRITING SAMPLES:
${sampleText}

ANALYZE AND EXTRACT:
1. Sentence Length: Do they write short, punchy sentences or longer, complex ones?
2. Vocabulary Level: Simple, moderate, or complex vocabulary?
3. Tone Patterns: What emotions/attitudes come through? (e.g., optimistic, analytical, witty, humble, confident)
4. Structural Patterns: How do they structure content? (e.g., lists, stories, questions, hooks, numbered points)
5. Emoji Usage: None, minimal, moderate, or heavy?
6. Hashtag Style: Do they use hashtags? How many? At end or inline?
7. Unique Phrases: Any recurring phrases, expressions, or signature elements?
8. Writing Guidelines: A 2-3 sentence summary of how to write like this person

Return as JSON:
{
  "sentenceLength": "short" | "medium" | "long",
  "vocabularyLevel": "simple" | "moderate" | "complex",
  "tonePatterns": ["pattern1", "pattern2", "pattern3"],
  "structuralPatterns": ["pattern1", "pattern2"],
  "emojiUsage": "none" | "minimal" | "moderate" | "heavy",
  "hashtagStyle": "description of their hashtag usage",
  "uniquePhrases": ["phrase1", "phrase2"],
  "writingGuidelines": "A 2-3 sentence summary of how to write like this person"
}

Only return the JSON, no other text.`
}
