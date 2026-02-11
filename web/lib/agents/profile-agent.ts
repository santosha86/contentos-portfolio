/**
 * Profile Agent
 *
 * Analyzes user profile to:
 * 1. Detect the best persona type with confidence score
 * 2. Identify expertise areas and unique positioning
 * 3. Extract key themes for content strategy
 *
 * Uses direct Anthropic SDK (not LangChain) for full feature access.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 5
 */

import Anthropic from "@anthropic-ai/sdk"
import {
  ContentState,
  PartialContentState,
  PersonaResult,
  PersonaType,
  calculateCost,
} from "./state"

// Initialize Anthropic client
const anthropic = new Anthropic()

// Persona descriptions for AI context
const PERSONA_DESCRIPTIONS = {
  builder:
    "Indie hackers, startup founders, building products in public. Focus: product updates, learnings, metrics, build journey.",
  "thought-leader":
    "Executives, industry experts, established authorities. Focus: insights, trends, predictions, mentorship.",
  career:
    "Job seekers, career changers, skill developers. Focus: skills, job search, professional development, career transitions.",
  "personal-brand":
    "Professionals building reputation for opportunities. Focus: expertise showcase, networking, visibility, personal stories.",
}

// Keywords that indicate each persona
const PERSONA_INDICATORS: Record<PersonaType, string[]> = {
  builder: [
    "startup",
    "founder",
    "building",
    "saas",
    "indie",
    "product",
    "launch",
    "mvp",
    "bootstrap",
    "maker",
  ],
  "thought-leader": [
    "executive",
    "cxo",
    "director",
    "vp",
    "thought leader",
    "speaker",
    "author",
    "expert",
    "advisor",
    "board",
  ],
  career: [
    "job",
    "career",
    "transition",
    "seeking",
    "opportunity",
    "hire",
    "role",
    "position",
    "interview",
    "resume",
  ],
  "personal-brand": [
    "brand",
    "visibility",
    "network",
    "reputation",
    "personal brand",
    "presence",
    "influence",
    "recognition",
    "credibility",
  ],
}

/**
 * Profile Agent - Analyzes user profile and detects persona
 */
export async function profileAgent(
  state: ContentState
): Promise<PartialContentState> {
  const { profile, userId } = state
  const startTime = Date.now()

  try {
    // Build comprehensive profile context
    const profileContext = buildProfileContext(profile)

    // Call Claude to analyze profile
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      messages: [
        {
          role: "user",
          content: `You are an expert at analyzing professional profiles to determine the best content strategy persona.

PROFILE TO ANALYZE:
${profileContext}

AVAILABLE PERSONAS:
1. "builder" - ${PERSONA_DESCRIPTIONS.builder}
2. "thought-leader" - ${PERSONA_DESCRIPTIONS["thought-leader"]}
3. "career" - ${PERSONA_DESCRIPTIONS.career}
4. "personal-brand" - ${PERSONA_DESCRIPTIONS["personal-brand"]}

ANALYSIS INSTRUCTIONS:
1. Carefully analyze the profession, industry, experience level, and stated goals
2. Identify which persona best matches their needs and current situation
3. Consider their goals as the PRIMARY factor - what are they trying to achieve?
4. Assign confidence score 0-100 based on how clearly they fit the persona
5. Provide alternative personas with their confidence scores

Return ONLY valid JSON in this exact format:
{
  "type": "persona-type",
  "confidence": 85,
  "reasoning": "1-2 sentences explaining why this persona fits best",
  "alternativePersonas": [
    {"type": "second-best-persona", "confidence": 60},
    {"type": "third-best-persona", "confidence": 30}
  ],
  "expertiseAreas": ["area1", "area2", "area3"],
  "uniquePositioning": "One sentence about what makes this person unique"
}`,
        },
      ],
    })

    // Parse response
    const content = response.content[0]
    if (content.type !== "text") {
      throw new Error("Unexpected response type from Claude")
    }

    // Extract JSON from response (handle potential markdown wrapping)
    const jsonText = extractJSON(content.text)
    const result = JSON.parse(jsonText)

    // Validate persona type
    if (!isValidPersonaType(result.type)) {
      throw new Error(`Invalid persona type: ${result.type}`)
    }

    // Calculate tokens and cost
    const totalTokens =
      (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0)

    const persona: PersonaResult = {
      type: result.type as PersonaType,
      confidence: Math.min(100, Math.max(0, result.confidence)),
      reasoning: result.reasoning,
      alternativePersonas: result.alternativePersonas?.map(
        (alt: { type: string; confidence: number }) => ({
          type: alt.type as PersonaType,
          confidence: alt.confidence,
        })
      ),
    }

    return {
      persona,
      currentStep: "detect_persona",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: ["profile-agent"],
        tokensUsed: totalTokens,
        estimatedCost: calculateCost(totalTokens),
        errors: [],
      },
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error in profile agent"

    // Return fallback persona based on keyword matching
    const fallbackPersona = detectPersonaFromKeywords(profile)

    return {
      persona: fallbackPersona,
      currentStep: "detect_persona",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: ["profile-agent"],
        tokensUsed: 0,
        estimatedCost: 0,
        errors: [`Profile agent error (using fallback): ${errorMessage}`],
      },
    }
  }
}

/**
 * Build comprehensive profile context for AI analysis
 */
function buildProfileContext(
  profile: ContentState["profile"]
): string {
  const parts = [
    `Profession: ${profile.profession}`,
    `Industry: ${profile.industry}`,
    `Years of Experience: ${profile.experience}`,
    `Goals: ${profile.goals}`,
  ]

  if (profile.bio) {
    parts.push(`Bio: ${profile.bio}`)
  }
  if (profile.company) {
    parts.push(`Company: ${profile.company}`)
  }
  if (profile.product) {
    parts.push(`Product/Project: ${profile.product}`)
  }
  if (profile.linkedinUrl) {
    parts.push(`LinkedIn: ${profile.linkedinUrl}`)
  }
  if (profile.twitterHandle) {
    parts.push(`Twitter: @${profile.twitterHandle}`)
  }

  return parts.join("\n")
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

/**
 * Validate persona type
 */
function isValidPersonaType(type: string): type is PersonaType {
  return ["builder", "thought-leader", "career", "personal-brand"].includes(
    type
  )
}

/**
 * Fallback: Detect persona from keywords (rule-based)
 */
function detectPersonaFromKeywords(
  profile: ContentState["profile"]
): PersonaResult {
  const textToSearch = [
    profile.profession,
    profile.industry,
    profile.goals,
    profile.bio || "",
  ]
    .join(" ")
    .toLowerCase()

  const scores: Record<PersonaType, number> = {
    builder: 0,
    "thought-leader": 0,
    career: 0,
    "personal-brand": 0,
  }

  // Count keyword matches for each persona
  for (const [persona, keywords] of Object.entries(PERSONA_INDICATORS)) {
    for (const keyword of keywords) {
      if (textToSearch.includes(keyword.toLowerCase())) {
        scores[persona as PersonaType] += 10
      }
    }
  }

  // Find best match
  let bestPersona: PersonaType = "personal-brand" // Default
  let bestScore = 0

  for (const [persona, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score
      bestPersona = persona as PersonaType
    }
  }

  // Calculate confidence based on score difference
  const confidence = Math.min(70, 30 + bestScore) // Max 70% for keyword matching

  return {
    type: bestPersona,
    confidence,
    reasoning: `Matched based on keywords in profile (fallback method). Primary indicators: ${PERSONA_INDICATORS[bestPersona].slice(0, 3).join(", ")}.`,
  }
}

export default profileAgent
