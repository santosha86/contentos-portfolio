/**
 * Hook Scorer
 *
 * Predicts hook effectiveness for content first lines:
 * 1. Scores hooks 0-100 based on engagement potential
 * 2. Provides specific improvement suggestions
 * 3. Uses both AI and rule-based analysis
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 6
 */

import Anthropic from "@anthropic-ai/sdk"
import { Platform, calculateCost } from "./state"

// Initialize Anthropic client
const anthropic = new Anthropic()

// Hook patterns that typically perform well
const STRONG_HOOK_PATTERNS = [
  // Curiosity gaps
  /^(?:the|why|how|what)\s+(?:most|everyone|nobody|few|real|actual|true)\b/i,
  // Numbers and lists
  /^\d+\s+(?:ways|things|tips|reasons|secrets|mistakes|lessons)/i,
  // Bold claims
  /^(?:stop|never|always|forget|unpopular|controversial)/i,
  // Personal stories
  /^(?:i\s+(?:just|finally|almost|never|always)|last\s+(?:week|month|year))/i,
  // Pattern interrupts
  /^(?:hear\s+me\s+out|hot\s+take|truth\s+bomb|unpopular\s+opinion)/i,
  // Results/outcomes
  /^(?:we|i)\s+(?:increased|decreased|reduced|doubled|tripled|grew|hit)/i,
]

// Hook patterns to avoid
const WEAK_HOOK_PATTERNS = [
  // Generic openers
  /^(?:i\s+(?:think|believe|feel|want)|in\s+(?:today|this|my))/i,
  // Boring starts
  /^(?:hello|hi|hey|good\s+morning|happy\s+monday|excited\s+to)/i,
  // Link previews
  /^(?:check\s+out|read\s+more|click\s+here|new\s+blog\s+post)/i,
  // Self-promotional
  /^(?:we're\s+hiring|we're\s+excited|announcing|please\s+(?:like|share|follow))/i,
]

export interface HookScore {
  score: number
  category: "weak" | "average" | "strong" | "excellent"
  strengths: string[]
  improvements: string[]
  alternativeHooks?: string[]
  platform: Platform
  analysisDetails?: {
    lengthScore: number
    patternScore: number
    emotionalScore: number
    curiosityScore: number
  }
}

/**
 * Score a hook using AI analysis
 */
export async function scoreHookWithAI(
  hook: string,
  platform: Platform,
  context?: {
    topic?: string
    persona?: string
  }
): Promise<HookScore & { tokensUsed: number }> {
  try {
    const prompt = buildHookScoringPrompt(hook, platform, context)

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })

    const content = response.content[0]
    if (content.type !== "text") {
      throw new Error("Unexpected response type")
    }

    const jsonText = extractJSON(content.text)
    const result = JSON.parse(jsonText)

    const totalTokens =
      (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0)

    return {
      score: Math.min(100, Math.max(0, result.score)),
      category: categorizeScore(result.score),
      strengths: result.strengths || [],
      improvements: result.improvements || [],
      alternativeHooks: result.alternativeHooks || [],
      platform,
      analysisDetails: result.analysisDetails,
      tokensUsed: totalTokens,
    }
  } catch (error) {
    // Fall back to rule-based scoring
    const fallbackResult = scoreHookWithRules(hook, platform)
    return {
      ...fallbackResult,
      tokensUsed: 0,
    }
  }
}

/**
 * Score a hook using rule-based analysis (fast, no API call)
 */
export function scoreHookWithRules(hook: string, platform: Platform): HookScore {
  let score = 50 // Base score
  const strengths: string[] = []
  const improvements: string[] = []

  // Length analysis
  const hookLength = hook.length
  let lengthScore = 50

  if (platform === "linkedin") {
    // LinkedIn: 100-150 chars is optimal
    if (hookLength >= 80 && hookLength <= 150) {
      lengthScore = 100
      strengths.push("Optimal hook length for LinkedIn")
    } else if (hookLength < 50) {
      lengthScore = 60
      improvements.push("Consider adding more context to your hook")
    } else if (hookLength > 200) {
      lengthScore = 40
      improvements.push("Hook is too long - keep under 150 characters")
    }
  } else {
    // Twitter: Under 100 chars preferred
    if (hookLength <= 100) {
      lengthScore = 100
      strengths.push("Good hook length for Twitter")
    } else if (hookLength > 150) {
      lengthScore = 40
      improvements.push("Hook is too long for Twitter - trim to under 100 chars")
    }
  }

  // Pattern analysis
  let patternScore = 50

  // Check for strong patterns
  for (const pattern of STRONG_HOOK_PATTERNS) {
    if (pattern.test(hook)) {
      patternScore = Math.min(100, patternScore + 20)
      if (patternScore >= 70) {
        strengths.push("Uses an attention-grabbing pattern")
      }
      break
    }
  }

  // Check for weak patterns
  for (const pattern of WEAK_HOOK_PATTERNS) {
    if (pattern.test(hook)) {
      patternScore = Math.max(0, patternScore - 30)
      improvements.push("Avoid generic opening phrases")
      break
    }
  }

  // Starts with "I" penalty
  if (/^i\s/i.test(hook) && !STRONG_HOOK_PATTERNS.some((p) => p.test(hook))) {
    patternScore = Math.max(0, patternScore - 15)
    improvements.push("Consider not starting with 'I' - focus on the reader")
  }

  // Emotional/curiosity score
  let emotionalScore = 50

  // Contains question mark
  if (hook.includes("?")) {
    emotionalScore += 15
    strengths.push("Question creates curiosity")
  }

  // Contains numbers
  if (/\d+/.test(hook)) {
    emotionalScore += 10
    strengths.push("Numbers add specificity")
  }

  // Power words
  const powerWords = [
    "secret",
    "truth",
    "mistake",
    "never",
    "always",
    "surprising",
    "unexpected",
    "shocking",
    "revealed",
    "proven",
    "guaranteed",
    "finally",
    "discover",
    "breakthrough",
  ]
  if (powerWords.some((word) => hook.toLowerCase().includes(word))) {
    emotionalScore += 15
    strengths.push("Uses compelling power words")
  }

  // Calculate final score
  score = Math.round(lengthScore * 0.2 + patternScore * 0.4 + emotionalScore * 0.4)

  // Ensure at least one improvement if score is low
  if (score < 60 && improvements.length === 0) {
    improvements.push("Add a curiosity gap, number, or bold claim to grab attention")
  }

  // Ensure at least one strength if score is high
  if (score >= 70 && strengths.length === 0) {
    strengths.push("Good overall hook structure")
  }

  return {
    score,
    category: categorizeScore(score),
    strengths,
    improvements,
    platform,
    analysisDetails: {
      lengthScore,
      patternScore,
      emotionalScore,
      curiosityScore: emotionalScore, // Combined
    },
  }
}

/**
 * Generate alternative hooks using AI
 */
export async function generateAlternativeHooks(
  originalHook: string,
  platform: Platform,
  count: number = 3
): Promise<{ hooks: string[]; tokensUsed: number }> {
  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 800,
      messages: [
        {
          role: "user",
          content: `Generate ${count} alternative, more engaging hooks for ${platform} based on this original:

Original: "${originalHook}"

Requirements:
1. Each hook should be more attention-grabbing
2. Use different patterns: curiosity gap, bold claim, number, question
3. Keep under 150 characters
4. Don't change the core message

Return JSON: {"hooks": ["hook 1", "hook 2", "hook 3"]}`,
        },
      ],
    })

    const content = response.content[0]
    if (content.type !== "text") {
      throw new Error("Unexpected response")
    }

    const jsonText = extractJSON(content.text)
    const result = JSON.parse(jsonText)

    const totalTokens =
      (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0)

    return {
      hooks: result.hooks || [],
      tokensUsed: totalTokens,
    }
  } catch {
    return {
      hooks: [],
      tokensUsed: 0,
    }
  }
}

/**
 * Build the hook scoring prompt
 */
function buildHookScoringPrompt(
  hook: string,
  platform: Platform,
  context?: { topic?: string; persona?: string }
): string {
  const platformGuidelines =
    platform === "linkedin"
      ? "LinkedIn favors hooks that create curiosity, share insights, or tell a story. Optimal length: 100-150 characters."
      : "Twitter/X rewards bold claims, hot takes, and pattern interrupts. Optimal length: under 100 characters."

  return `You are an expert at analyzing social media content hooks for engagement.

HOOK TO ANALYZE:
"${hook}"

PLATFORM: ${platform}
${context?.topic ? `TOPIC: ${context.topic}` : ""}
${context?.persona ? `AUTHOR PERSONA: ${context.persona}` : ""}

PLATFORM GUIDELINES:
${platformGuidelines}

SCORING CRITERIA:
1. Scroll-stopping power (does it make you pause?)
2. Curiosity creation (does it make you want to read more?)
3. Emotional resonance (does it trigger an emotion?)
4. Clarity (is the value proposition clear?)
5. Uniqueness (does it stand out from typical posts?)

Analyze the hook and return ONLY valid JSON:
{
  "score": 75,
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"],
  "alternativeHooks": ["better version 1", "better version 2"],
  "analysisDetails": {
    "lengthScore": 80,
    "patternScore": 70,
    "emotionalScore": 75,
    "curiosityScore": 80
  },
  "reasoning": "Brief explanation of the score"
}`
}

/**
 * Categorize score into quality tier
 */
function categorizeScore(score: number): HookScore["category"] {
  if (score >= 85) return "excellent"
  if (score >= 70) return "strong"
  if (score >= 50) return "average"
  return "weak"
}

/**
 * Extract JSON from response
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

export default scoreHookWithRules
