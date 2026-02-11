/**
 * Optimizer Agent
 *
 * Analyzes and optimizes content for platform algorithms:
 * 1. Scores content against algorithm best practices (0-100)
 * 2. Provides specific improvement suggestions
 * 3. Predicts engagement potential
 * 4. Generates A/B variants if requested
 *
 * Uses direct Anthropic SDK for full feature access.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 6
 */

import Anthropic from "@anthropic-ai/sdk"
import {
  ContentState,
  PartialContentState,
  AlgorithmScores,
  Platform,
  calculateCost,
} from "./state"

// Initialize Anthropic client
const anthropic = new Anthropic()

// Algorithm rules by platform - based on 2025-2026 research
const LINKEDIN_ALGORITHM_RULES = {
  hookStrength: {
    name: "Hook Strength",
    weight: 25,
    description: "First line must stop scrolling - curiosity gap, bold claim, or pattern interrupt",
    checks: [
      "Starts with compelling hook (not 'I' or generic opener)",
      "Creates curiosity or emotional response",
      "Under 150 characters for first line",
    ],
  },
  contentStructure: {
    name: "Content Structure",
    weight: 20,
    description: "Short paragraphs, whitespace, readable format",
    checks: [
      "Paragraphs are 1-3 sentences",
      "Includes line breaks between sections",
      "Uses bullets or numbers for lists",
      "Total length 150-300 words",
    ],
  },
  engagementPotential: {
    name: "Engagement Potential",
    weight: 25,
    description: "Comments are weighted 8x more than likes",
    checks: [
      "Ends with question or discussion prompt",
      "Content is relatable/shareable",
      "Includes personal experience or data",
      "Invites specific responses",
    ],
  },
  dwellTime: {
    name: "Dwell Time",
    weight: 15,
    description: "Algorithm favors content people read fully",
    checks: [
      "Compelling enough to read to end",
      "Story arc or valuable progression",
      "Not too long (under 3000 chars)",
      "Each section adds new value",
    ],
  },
  hashtagUsage: {
    name: "Hashtag Usage",
    weight: 10,
    description: "3-5 relevant hashtags at the end",
    checks: [
      "Has 3-5 hashtags",
      "Hashtags are industry-relevant",
      "Placed at end of post",
      "Mix of broad and niche tags",
    ],
  },
  authenticity: {
    name: "Authenticity",
    weight: 5,
    description: "Personal voice and genuine insights",
    checks: [
      "Sounds like a real person",
      "Includes personal perspective",
      "Not overly promotional",
      "Shows vulnerability or learning",
    ],
  },
}

const TWITTER_ALGORITHM_RULES = {
  hookStrength: {
    name: "Hook Strength",
    weight: 30,
    description: "First tweet must be self-contained and compelling",
    checks: [
      "First line creates curiosity",
      "Can stand alone as a tweet",
      "Under 280 characters",
      "No @mentions at start",
    ],
  },
  retweetability: {
    name: "Retweetability",
    weight: 25,
    description: "Retweets count 20x more than likes",
    checks: [
      "Provides shareable value",
      "Makes reader look smart for sharing",
      "Has clear takeaway",
      "Not too personal/niche",
    ],
  },
  replyPotential: {
    name: "Reply Potential",
    weight: 20,
    description: "Replies count 13.5x more than likes",
    checks: [
      "Invites response or opinion",
      "Asks question or makes claim",
      "Topic is debatable/discussable",
      "Not complete/closed statement",
    ],
  },
  threadStructure: {
    name: "Thread Structure",
    weight: 15,
    description: "Well-structured threads for longer content",
    checks: [
      "Each tweet provides standalone value",
      "Logical flow between tweets",
      "Thread not too long (5-10 optimal)",
      "Clear numbering or progression",
    ],
  },
  hashtagUsage: {
    name: "Hashtag Usage",
    weight: 5,
    description: "1-2 relevant hashtags only",
    checks: [
      "Has 1-2 hashtags max",
      "Hashtags are relevant",
      "Not hashtag spam",
    ],
  },
  timing: {
    name: "Early Engagement",
    weight: 5,
    description: "First 60 minutes are critical",
    checks: [
      "Content designed for immediate engagement",
      "Clear CTA for quick action",
      "Not requiring deep context",
    ],
  },
}

/**
 * Optimizer Agent - Scores and optimizes content
 */
export async function optimizerAgent(
  state: ContentState
): Promise<PartialContentState> {
  const { content, topic } = state

  // Validate required fields
  if (!content) {
    return {
      currentStep: "error",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "optimizer-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: ["Optimizer agent requires content to analyze"],
      },
    }
  }

  const platform: Platform = topic?.platform || "linkedin"
  const contentText =
    platform === "linkedin"
      ? content.linkedin?.content || ""
      : content.twitter?.thread?.join("\n\n") || ""

  if (!contentText) {
    return {
      currentStep: "error",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "optimizer-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: ["No content text found for the specified platform"],
      },
    }
  }

  try {
    const rules =
      platform === "linkedin" ? LINKEDIN_ALGORITHM_RULES : TWITTER_ALGORITHM_RULES

    // Build the optimization prompt
    const prompt = buildOptimizerPrompt(contentText, platform, rules)

    // Call Claude to analyze content
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    })

    // Parse response
    const responseContent = response.content[0]
    if (responseContent.type !== "text") {
      throw new Error("Unexpected response type from Claude")
    }

    // Extract JSON from response
    const jsonText = extractJSON(responseContent.text)
    const result = JSON.parse(jsonText)

    // Calculate tokens
    const totalTokens =
      (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0)

    // Accumulate tokens from previous agents
    const previousTokens = state.metadata?.tokensUsed || 0
    const previousCost = state.metadata?.estimatedCost || 0

    const scores: AlgorithmScores = {
      overall: Math.min(100, Math.max(0, result.overallScore || 0)),
      breakdown: result.breakdown || {},
      suggestions: result.suggestions || [],
      platformSpecific:
        platform === "linkedin"
          ? {
              hookScore: result.breakdown?.hookStrength || 0,
              readabilityScore: result.breakdown?.contentStructure || 0,
              engagementPotential: result.breakdown?.engagementPotential || 0,
              hashtagScore: result.breakdown?.hashtagUsage || 0,
            }
          : {
              hookScore: result.breakdown?.hookStrength || 0,
              viralPotential: result.breakdown?.retweetability || 0,
              threadQuality: result.breakdown?.threadStructure || 0,
              hashtagScore: result.breakdown?.hashtagUsage || 0,
            },
      predictedEngagement: result.predictedEngagement,
    }

    return {
      scores,
      currentStep: "optimize_content",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "optimizer-agent"],
        tokensUsed: previousTokens + totalTokens,
        estimatedCost: previousCost + calculateCost(totalTokens),
        errors: [],
      },
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error in optimizer agent"

    // Return fallback scores using rule-based analysis
    const fallbackScores = calculateFallbackScores(contentText, platform)

    return {
      scores: fallbackScores,
      currentStep: "optimize_content",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "optimizer-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: [`Optimizer agent error (using fallback): ${errorMessage}`],
      },
    }
  }
}

/**
 * Build the optimizer prompt
 */
function buildOptimizerPrompt(
  content: string,
  platform: Platform,
  rules: typeof LINKEDIN_ALGORITHM_RULES | typeof TWITTER_ALGORITHM_RULES
): string {
  const ruleDescriptions = Object.entries(rules)
    .map(
      ([key, rule]) =>
        `${rule.name} (${rule.weight}% weight):\n  - ${rule.description}\n  - Checks: ${rule.checks.join("; ")}`
    )
    .join("\n\n")

  return `You are an expert ${platform} algorithm analyst. Analyze this content and score it against platform best practices.

CONTENT TO ANALYZE:
---
${content}
---

SCORING RULES FOR ${platform.toUpperCase()}:
${ruleDescriptions}

ANALYSIS INSTRUCTIONS:
1. Score each category 0-100 based on how well the content meets the criteria
2. Calculate weighted overall score
3. Provide specific, actionable suggestions for improvement
4. Predict engagement level (low/medium/high/viral)

Return ONLY valid JSON in this exact format:
{
  "overallScore": 75,
  "breakdown": {
    "hookStrength": 80,
    "contentStructure": 70,
    "engagementPotential": 75,
    "dwellTime": 70,
    "hashtagUsage": 60,
    "authenticity": 85
  },
  "suggestions": [
    "Specific improvement suggestion 1",
    "Specific improvement suggestion 2",
    "Specific improvement suggestion 3"
  ],
  "predictedEngagement": "medium",
  "strengthsSummary": "What this content does well",
  "weaknessesSummary": "Main areas for improvement"
}`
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
 * Calculate fallback scores using rule-based analysis
 */
function calculateFallbackScores(
  content: string,
  platform: Platform
): AlgorithmScores {
  const lines = content.split("\n").filter((l) => l.trim())
  const words = content.split(/\s+/).filter((w) => w.length > 0)
  const hashtags = content.match(/#\w+/g) || []
  const hasQuestion = content.includes("?")
  const firstLine = lines[0] || ""

  // Basic rule-based scoring
  let hookScore = 50
  if (firstLine.length < 150) hookScore += 20
  if (!firstLine.toLowerCase().startsWith("i ")) hookScore += 15
  if (firstLine.includes("?") || firstLine.includes("!")) hookScore += 15

  let structureScore = 50
  if (lines.length > 3) structureScore += 20
  if (words.length >= 150 && words.length <= 300) structureScore += 20
  if (content.includes("•") || content.includes("-") || /\d+\./.test(content))
    structureScore += 10

  let engagementScore = 50
  if (hasQuestion) engagementScore += 25
  if (content.toLowerCase().includes("you")) engagementScore += 10
  if (
    content.toLowerCase().includes("share") ||
    content.toLowerCase().includes("comment")
  )
    engagementScore += 15

  let hashtagScore = 50
  if (platform === "linkedin") {
    if (hashtags.length >= 3 && hashtags.length <= 5) hashtagScore = 100
    else if (hashtags.length > 0) hashtagScore = 70
  } else {
    if (hashtags.length >= 1 && hashtags.length <= 2) hashtagScore = 100
    else if (hashtags.length > 0) hashtagScore = 60
  }

  const overall = Math.round(
    hookScore * 0.25 + structureScore * 0.25 + engagementScore * 0.3 + hashtagScore * 0.2
  )

  const suggestions = []
  if (hookScore < 70) suggestions.push("Strengthen your opening line to grab attention")
  if (structureScore < 70) suggestions.push("Use shorter paragraphs and more whitespace")
  if (engagementScore < 70) suggestions.push("Add a question to encourage comments")
  if (hashtagScore < 70)
    suggestions.push(
      platform === "linkedin"
        ? "Add 3-5 relevant hashtags"
        : "Use 1-2 relevant hashtags"
    )

  return {
    overall,
    breakdown: {
      hookStrength: hookScore,
      contentStructure: structureScore,
      engagementPotential: engagementScore,
      hashtagUsage: hashtagScore,
    },
    suggestions,
    platformSpecific:
      platform === "linkedin"
        ? {
            hookScore,
            readabilityScore: structureScore,
            engagementPotential: engagementScore,
            hashtagScore,
          }
        : {
            hookScore,
            viralPotential: engagementScore,
            threadQuality: structureScore,
            hashtagScore,
          },
    predictedEngagement: overall >= 80 ? "high" : overall >= 60 ? "medium" : "low",
  }
}

export default optimizerAgent

// Export rules for testing
export { LINKEDIN_ALGORITHM_RULES, TWITTER_ALGORITHM_RULES }
