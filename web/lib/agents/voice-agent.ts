/**
 * Voice Agent
 *
 * Analyzes user writing samples to extract voice signature:
 * 1. Analyzes tone and style patterns
 * 2. Extracts vocabulary preferences
 * 3. Identifies sentence structure patterns
 * 4. Creates a reusable voice signature for content generation
 *
 * Uses direct Anthropic SDK for full feature access.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 6
 */

import Anthropic from "@anthropic-ai/sdk"
import {
  ContentState,
  PartialContentState,
  VoiceSignature,
  PlatformStrategy,
  calculateCost,
} from "./state"

// Initialize Anthropic client
const anthropic = new Anthropic()

// Tone options for classification
const TONE_OPTIONS = [
  "professional",
  "conversational",
  "authoritative",
  "friendly",
  "bold",
  "humble",
  "inspirational",
  "educational",
] as const

// Style options for classification
const STYLE_OPTIONS = [
  "storytelling",
  "data-driven",
  "opinion-based",
  "tutorial",
  "thought-provoking",
  "entertaining",
  "analytical",
  "personal",
] as const

/**
 * Voice Agent - Analyzes writing to extract voice signature
 *
 * Supports platform strategy:
 * - "same": Single voice signature adapted for both platforms
 * - "different": Can analyze platform-specific samples for platform-optimized voice
 *
 * @param state - Current content state
 * @param writingSamples - Writing samples to analyze (can include platform-tagged samples)
 * @param targetPlatform - Optional target platform for platform-specific voice generation
 */
export async function voiceAgent(
  state: ContentState,
  writingSamples?: string[],
  targetPlatform?: "linkedin" | "twitter"
): Promise<PartialContentState> {
  const { profile, userId, platformStrategy = "same" } = state

  // Check if we have samples to analyze
  const samples = writingSamples || []

  if (samples.length === 0) {
    // Return default voice based on profile if no samples
    // When "different" strategy is used, adjust default voice for the target platform
    const defaultVoice = generateDefaultVoice(profile, state.persona?.type, targetPlatform)

    return {
      voiceSignature: defaultVoice,
      currentStep: "learn_voice",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "voice-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: ["No writing samples provided, using default voice profile"],
      },
    }
  }

  try {
    // Build the analysis prompt with optional platform context
    const prompt = buildVoiceAnalysisPrompt(profile, samples, targetPlatform)

    // Call Claude to analyze voice
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })

    // Parse response
    const content = response.content[0]
    if (content.type !== "text") {
      throw new Error("Unexpected response type from Claude")
    }

    // Extract JSON from response
    const jsonText = extractJSON(content.text)
    const result = JSON.parse(jsonText)

    // Calculate tokens
    const totalTokens =
      (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0)

    // Accumulate tokens from previous agents
    const previousTokens = state.metadata?.tokensUsed || 0
    const previousCost = state.metadata?.estimatedCost || 0

    // Validate and normalize the voice signature
    const voiceSignature: VoiceSignature = {
      tone: validateTone(result.tone),
      style: validateStyle(result.style),
      patterns: result.patterns || [],
      vocabulary: result.vocabulary || [],
      avoidWords: result.avoidWords || [],
      emojiUsage: validateEmojiUsage(result.emojiUsage),
      sentenceLength: validateSentenceLength(result.sentenceLength),
      vocabularyLevel: validateVocabularyLevel(result.vocabularyLevel),
      sentenceStructure: validateSentenceStructure(result.sentenceStructure),
      signaturePhrases: result.signaturePhrases || [],
    }

    return {
      voiceSignature,
      currentStep: "learn_voice",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "voice-agent"],
        tokensUsed: previousTokens + totalTokens,
        estimatedCost: previousCost + calculateCost(totalTokens),
        errors: [],
      },
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error in voice agent"

    // Return default voice as fallback (with platform-specific adjustments if specified)
    const fallbackVoice = generateDefaultVoice(profile, state.persona?.type, targetPlatform)

    return {
      voiceSignature: fallbackVoice,
      currentStep: "learn_voice",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "voice-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: [`Voice agent error (using fallback): ${errorMessage}`],
      },
    }
  }
}

/**
 * Build the voice analysis prompt with optional platform context
 */
function buildVoiceAnalysisPrompt(
  profile: ContentState["profile"],
  samples: string[],
  targetPlatform?: "linkedin" | "twitter"
): string {
  const sampleText = samples
    .map((s, i) => `Sample ${i + 1}:\n${s}`)
    .join("\n\n---\n\n")

  const platformContext = targetPlatform
    ? `\nTARGET PLATFORM: ${targetPlatform === "linkedin" ? "LinkedIn" : "Twitter/X"}
${targetPlatform === "linkedin"
  ? "LinkedIn voice should be more professional, thoughtful, and detailed. Focus on industry expertise."
  : "Twitter voice should be more conversational, punchy, and direct. Focus on quick insights and engagement."}`
    : ""

  return `You are an expert writing analyst specializing in voice and style analysis for social media content.

AUTHOR CONTEXT:
- Profession: ${profile.profession}
- Industry: ${profile.industry}
- Experience: ${profile.experience} years
${profile.bio ? `- Bio: ${profile.bio}` : ""}
${platformContext}

WRITING SAMPLES TO ANALYZE:
${sampleText}

ANALYSIS INSTRUCTIONS:
1. Analyze the overall tone of the writing
2. Identify the predominant style
3. Extract recurring patterns and phrases
4. Note vocabulary preferences and complexity
5. Identify words or phrases to avoid
6. Assess emoji usage patterns
7. Analyze sentence structure and length
${targetPlatform ? `8. Optimize the voice signature for ${targetPlatform === "linkedin" ? "LinkedIn" : "Twitter/X"} best practices` : ""}

AVAILABLE OPTIONS:
- Tones: ${TONE_OPTIONS.join(", ")}
- Styles: ${STYLE_OPTIONS.join(", ")}
- Emoji Usage: none, minimal, moderate, frequent
- Sentence Length: short, medium, long, varied
- Vocabulary Level: simple, moderate, technical, academic
- Sentence Structure: simple, compound, complex, varied

Return ONLY valid JSON in this exact format:
{
  "tone": "the primary tone",
  "style": "the primary style",
  "patterns": ["recurring pattern 1", "recurring pattern 2"],
  "vocabulary": ["frequently used word 1", "frequently used word 2"],
  "avoidWords": ["word to avoid 1", "word to avoid 2"],
  "emojiUsage": "usage level",
  "sentenceLength": "predominant length",
  "vocabularyLevel": "complexity level",
  "sentenceStructure": "predominant structure",
  "signaturePhrases": ["unique phrase 1", "unique phrase 2"],
  "analysisNotes": "Brief explanation of the voice analysis"
}`
}

/**
 * Generate default voice based on profile, persona, and target platform
 */
function generateDefaultVoice(
  profile: ContentState["profile"],
  personaType?: string,
  targetPlatform?: "linkedin" | "twitter"
): VoiceSignature {
  // Default voice configurations by persona
  const voiceDefaults: Record<string, Partial<VoiceSignature>> = {
    builder: {
      tone: "conversational",
      style: "storytelling",
      emojiUsage: "moderate",
      sentenceLength: "short",
      vocabularyLevel: "simple",
      sentenceStructure: "simple",
    },
    "thought-leader": {
      tone: "authoritative",
      style: "thought-provoking",
      emojiUsage: "minimal",
      sentenceLength: "varied",
      vocabularyLevel: "technical",
      sentenceStructure: "complex",
    },
    career: {
      tone: "professional",
      style: "educational",
      emojiUsage: "minimal",
      sentenceLength: "medium",
      vocabularyLevel: "moderate",
      sentenceStructure: "compound",
    },
    "personal-brand": {
      tone: "friendly",
      style: "personal",
      emojiUsage: "minimal",
      sentenceLength: "varied",
      vocabularyLevel: "moderate",
      sentenceStructure: "varied",
    },
  }

  const defaults = voiceDefaults[personaType || "personal-brand"] || voiceDefaults["personal-brand"]

  // Adjust based on experience level
  const isExperienced = profile.experience >= 10
  let vocabularyLevel = isExperienced ? "technical" : (defaults.vocabularyLevel || "moderate")

  // Platform-specific adjustments
  let tone = defaults.tone || "professional"
  let style = defaults.style || "personal"
  let emojiUsage = defaults.emojiUsage || "minimal"
  let sentenceLength = defaults.sentenceLength

  if (targetPlatform === "twitter") {
    // Twitter voice adjustments: more casual, shorter, emoji-friendly
    tone = tone === "authoritative" ? "bold" : tone === "professional" ? "conversational" : tone
    sentenceLength = "short"
    emojiUsage = emojiUsage === "none" ? "minimal" : emojiUsage
    vocabularyLevel = vocabularyLevel === "academic" ? "technical" : vocabularyLevel === "technical" ? "moderate" : vocabularyLevel
  } else if (targetPlatform === "linkedin") {
    // LinkedIn voice adjustments: more professional, detailed
    tone = tone === "conversational" ? "friendly" : tone
    emojiUsage = emojiUsage === "frequent" ? "moderate" : emojiUsage
    sentenceLength = sentenceLength === "short" ? "medium" : sentenceLength
  }

  return {
    tone,
    style,
    patterns: [],
    vocabulary: [],
    avoidWords: [],
    emojiUsage: emojiUsage as VoiceSignature["emojiUsage"],
    sentenceLength: sentenceLength as VoiceSignature["sentenceLength"],
    vocabularyLevel: vocabularyLevel as VoiceSignature["vocabularyLevel"],
    sentenceStructure: defaults.sentenceStructure,
    signaturePhrases: [],
  }
}

/**
 * Extract JSON from response that might be wrapped in markdown
 */
function extractJSON(text: string): string {
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim()
  }

  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    return jsonMatch[0]
  }

  return text.trim()
}

/**
 * Validate tone value
 */
function validateTone(tone: string): string {
  const validTones = TONE_OPTIONS as readonly string[]
  return validTones.includes(tone?.toLowerCase()) ? tone.toLowerCase() : "professional"
}

/**
 * Validate style value
 */
function validateStyle(style: string): string {
  const validStyles = STYLE_OPTIONS as readonly string[]
  return validStyles.includes(style?.toLowerCase()) ? style.toLowerCase() : "personal"
}

/**
 * Validate emoji usage value
 */
function validateEmojiUsage(usage: string): VoiceSignature["emojiUsage"] {
  const valid = ["none", "minimal", "moderate", "frequent"]
  return valid.includes(usage?.toLowerCase())
    ? (usage.toLowerCase() as VoiceSignature["emojiUsage"])
    : "minimal"
}

/**
 * Validate sentence length value
 */
function validateSentenceLength(length: string): VoiceSignature["sentenceLength"] {
  const valid = ["short", "medium", "long", "varied"]
  return valid.includes(length?.toLowerCase())
    ? (length.toLowerCase() as VoiceSignature["sentenceLength"])
    : undefined
}

/**
 * Validate vocabulary level value
 */
function validateVocabularyLevel(level: string): VoiceSignature["vocabularyLevel"] {
  const valid = ["simple", "moderate", "technical", "academic"]
  return valid.includes(level?.toLowerCase())
    ? (level.toLowerCase() as VoiceSignature["vocabularyLevel"])
    : undefined
}

/**
 * Validate sentence structure value
 */
function validateSentenceStructure(structure: string): VoiceSignature["sentenceStructure"] {
  const valid = ["simple", "compound", "complex", "varied"]
  return valid.includes(structure?.toLowerCase())
    ? (structure.toLowerCase() as VoiceSignature["sentenceStructure"])
    : undefined
}

/**
 * Analyze a single writing sample quickly (for real-time feedback)
 */
export async function quickVoiceAnalysis(
  sample: string
): Promise<{
  tone: string
  style: string
  suggestions: string[]
}> {
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: `Quickly analyze this writing sample and provide:
1. The primary tone
2. The primary style
3. 2-3 suggestions for improvement

Sample:
${sample}

Return JSON: {"tone": "...", "style": "...", "suggestions": ["...", "..."]}`,
        },
      ],
    })

    const content = response.content[0]
    if (content.type !== "text") {
      throw new Error("Unexpected response")
    }

    const jsonText = extractJSON(content.text)
    return JSON.parse(jsonText)
  } catch {
    return {
      tone: "professional",
      style: "personal",
      suggestions: ["Unable to analyze - try adding more content"],
    }
  }
}

export default voiceAgent
export { TONE_OPTIONS, STYLE_OPTIONS }
