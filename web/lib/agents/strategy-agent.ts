/**
 * Strategy Agent
 *
 * Generates personalized content strategy:
 * 1. Creates profession-specific content pillars
 * 2. Recommends posting cadence based on goals
 * 3. Suggests topics aligned with algorithm best practices
 *
 * Uses direct Anthropic SDK (not LangChain) for full feature access.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 5
 */

import Anthropic from "@anthropic-ai/sdk"
import { v4 as uuidv4 } from "uuid"
import {
  ContentState,
  PartialContentState,
  Pillar,
  PersonaType,
  PostingCadence,
  ContentMix,
  calculateCost,
} from "./state"

// Initialize Anthropic client
const anthropic = new Anthropic()

// Platform recommendations by persona
const PLATFORM_RECOMMENDATIONS: Record<
  PersonaType,
  { primary: "linkedin" | "twitter"; secondary: "linkedin" | "twitter" }
> = {
  builder: { primary: "twitter", secondary: "linkedin" },
  "thought-leader": { primary: "linkedin", secondary: "twitter" },
  career: { primary: "linkedin", secondary: "twitter" },
  "personal-brand": { primary: "linkedin", secondary: "twitter" },
}

// Pillar count recommendations
const PILLAR_COUNT = {
  minimum: 3,
  optimal: 4,
  maximum: 5,
}

/**
 * Strategy Agent - Generates personalized content pillars
 */
export async function strategyAgent(
  state: ContentState
): Promise<PartialContentState> {
  const { profile, persona, userId } = state

  if (!persona) {
    return {
      currentStep: "error",
      metadata: {
        ...state.metadata,
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "strategy-agent"],
        errors: [
          ...(state.metadata?.errors || []),
          "Strategy agent requires persona detection first",
        ],
      },
    }
  }

  try {
    // Build context for AI
    const strategyContext = buildStrategyContext(profile, persona.type)

    // Call Claude to generate pillars
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2500,
      messages: [
        {
          role: "user",
          content: `You are an expert content strategist specializing in LinkedIn and Twitter personal branding.

USER CONTEXT:
${strategyContext}

PERSONA: ${persona.type} (${persona.confidence}% confidence)
Reasoning: ${persona.reasoning}

TASK: Generate ${PILLAR_COUNT.optimal} content pillars SPECIFICALLY tailored to this person's profession and goals.

CRITICAL REQUIREMENTS:
1. Pillars must be SPECIFIC to their profession (e.g., "ML Model Deployment" for a Data Scientist, NOT generic "Technical Skills")
2. Each pillar should help them achieve their stated goals
3. Pillars should work well on ${PLATFORM_RECOMMENDATIONS[persona.type].primary} (primary) and ${PLATFORM_RECOMMENDATIONS[persona.type].secondary} (secondary)
4. Include example topics that are immediately actionable
5. Suggest relevant hashtags for each pillar (max 3 per pillar)

AVOID:
- Generic pillars like "Industry Insights" or "Professional Development"
- Pillars that don't leverage their specific expertise
- Topics that require external research (they should draw from their experience)

Return ONLY valid JSON in this exact format:
{
  "pillars": [
    {
      "name": "Specific Pillar Name",
      "description": "2-3 sentences on what content fits here and why it matters for their goals",
      "exampleTopics": [
        "Specific topic 1 they could write about today",
        "Specific topic 2 based on their experience",
        "Specific topic 3 aligned with their goals"
      ],
      "hashtags": ["#relevantHashtag1", "#relevantHashtag2"],
      "platform": "both"
    }
  ],
  "postingCadence": {
    "linkedin": 3,
    "twitter": 5,
    "recommendation": "Brief recommendation on posting frequency"
  },
  "contentMix": {
    "educational": 40,
    "personal": 30,
    "promotional": 15,
    "engagement": 15
  }
}`,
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

    // Transform to Pillar schema with UUIDs
    const pillars: Pillar[] = result.pillars.map(
      (p: {
        name: string
        description: string
        exampleTopics: string[]
        hashtags?: string[]
        platform?: "linkedin" | "twitter" | "both"
      }) => ({
        id: uuidv4(),
        name: p.name,
        description: p.description,
        exampleTopics: p.exampleTopics,
        hashtags: p.hashtags || [],
        aiGenerated: true,
        platform: p.platform || "both",
      })
    )

    // Calculate tokens and cost
    const totalTokens =
      (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0)

    // Extract posting cadence and content mix
    const postingCadence: PostingCadence | undefined = result.postingCadence
      ? {
          linkedin: result.postingCadence.linkedin || 3,
          twitter: result.postingCadence.twitter || 5,
          recommendation: result.postingCadence.recommendation,
        }
      : undefined

    const contentMix: ContentMix | undefined = result.contentMix
      ? {
          educational: result.contentMix.educational || 40,
          personal: result.contentMix.personal || 30,
          promotional: result.contentMix.promotional || 15,
          engagement: result.contentMix.engagement || 15,
        }
      : undefined

    return {
      pillars,
      postingCadence,
      contentMix,
      currentStep: "generate_pillars",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "strategy-agent"],
        tokensUsed: (state.metadata?.tokensUsed || 0) + totalTokens,
        estimatedCost:
          (state.metadata?.estimatedCost || 0) + calculateCost(totalTokens),
        errors: state.metadata?.errors || [],
      },
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error in strategy agent"

    // Return fallback pillars based on persona
    const fallbackPillars = generateFallbackPillars(profile, persona.type)

    return {
      pillars: fallbackPillars,
      currentStep: "generate_pillars",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "strategy-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: [
          ...(state.metadata?.errors || []),
          `Strategy agent error (using fallback): ${errorMessage}`,
        ],
      },
    }
  }
}

/**
 * Build context for strategy generation
 */
function buildStrategyContext(
  profile: ContentState["profile"],
  personaType: PersonaType
): string {
  return `
Profession: ${profile.profession}
Industry: ${profile.industry}
Experience: ${profile.experience} years
Goals: ${profile.goals}
${profile.bio ? `Bio: ${profile.bio}` : ""}
${profile.company ? `Company: ${profile.company}` : ""}
${profile.product ? `Product/Project: ${profile.product}` : ""}
Platform Focus: ${PLATFORM_RECOMMENDATIONS[personaType].primary} (primary), ${PLATFORM_RECOMMENDATIONS[personaType].secondary} (secondary)
`.trim()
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
 * Generate fallback pillars based on persona (rule-based)
 */
function generateFallbackPillars(
  profile: ContentState["profile"],
  personaType: PersonaType
): Pillar[] {
  const basePillars: Record<PersonaType, Omit<Pillar, "id" | "aiGenerated">[]> = {
    builder: [
      {
        name: "Building Journey",
        description: `Share your experience building in ${profile.industry}. Document wins, failures, and lessons.`,
        exampleTopics: [
          "What I learned from my first 100 users",
          "The feature that changed everything",
          "Why I almost quit (and what kept me going)",
        ],
        hashtags: ["#buildinpublic", "#startup"],
        platform: "both",
      },
      {
        name: "Technical Insights",
        description: `Share technical knowledge from your ${profile.profession} expertise.`,
        exampleTopics: [
          "Tools I use daily and why",
          "How I solved a tricky problem",
          "Tech stack decisions explained",
        ],
        hashtags: ["#tech", "#coding"],
        platform: "twitter",
      },
      {
        name: "Founder Lessons",
        description: "Business and entrepreneurship lessons from your journey.",
        exampleTopics: [
          "What I'd do differently if starting again",
          "The advice I ignored (and regret)",
          "Metrics that actually matter",
        ],
        hashtags: ["#founder", "#entrepreneurship"],
        platform: "linkedin",
      },
      {
        name: "Industry Perspectives",
        description: `Your unique view on ${profile.industry} trends and future.`,
        exampleTopics: [
          "Where I see the industry heading",
          "Underrated opportunities in our space",
          "Hot takes on recent announcements",
        ],
        hashtags: ["#insights"],
        platform: "both",
      },
    ],
    "thought-leader": [
      {
        name: "Leadership Insights",
        description: `Share leadership wisdom from ${profile.experience} years of experience.`,
        exampleTopics: [
          "The leadership mistake I made (and fixed)",
          "How I build high-performing teams",
          "Lessons from my best mentors",
        ],
        hashtags: ["#leadership", "#management"],
        platform: "linkedin",
      },
      {
        name: "Industry Analysis",
        description: `Deep analysis of ${profile.industry} trends and implications.`,
        exampleTopics: [
          "What the latest industry report really means",
          "Trends that will shape the next decade",
          "Why conventional wisdom is wrong about...",
        ],
        hashtags: ["#industryinsights"],
        platform: "linkedin",
      },
      {
        name: "Career Wisdom",
        description: "Advice for professionals navigating their careers.",
        exampleTopics: [
          "What I wish I knew at 25",
          "The skill that accelerated my career",
          "How to get promoted (really)",
        ],
        hashtags: ["#careeradvice"],
        platform: "linkedin",
      },
      {
        name: "Contrarian Views",
        description: "Challenge conventional thinking with evidence-based takes.",
        exampleTopics: [
          "Unpopular opinion: [topic]",
          "Why everyone is wrong about...",
          "The uncomfortable truth about...",
        ],
        hashtags: ["#thoughtleadership"],
        platform: "both",
      },
    ],
    career: [
      {
        name: "Skills Showcase",
        description: `Demonstrate your ${profile.profession} expertise through insights.`,
        exampleTopics: [
          "How I approach [specific task]",
          "The framework I use for [challenge]",
          "Tools that made me more effective",
        ],
        hashtags: ["#skills"],
        platform: "linkedin",
      },
      {
        name: "Learning Journey",
        description: "Share your professional development and growth.",
        exampleTopics: [
          "What I learned this month",
          "The course that changed my approach",
          "How I stay current in my field",
        ],
        hashtags: ["#learning", "#growth"],
        platform: "linkedin",
      },
      {
        name: "Industry Insights",
        description: `Your perspective on ${profile.industry} as a practitioner.`,
        exampleTopics: [
          "What hiring managers really look for",
          "Skills that are undervalued (but shouldn't be)",
          "Day in the life of a [role]",
        ],
        hashtags: ["#careertips"],
        platform: "linkedin",
      },
      {
        name: "Personal Stories",
        description: "Authentic career stories that connect with others.",
        exampleTopics: [
          "The rejection that led to my best opportunity",
          "Why I pivoted to [current role]",
          "What I'd tell my younger self",
        ],
        hashtags: ["#careerjourney"],
        platform: "linkedin",
      },
    ],
    "personal-brand": [
      {
        name: "Expertise Showcase",
        description: `Demonstrate your ${profile.profession} expertise through insights.`,
        exampleTopics: [
          "How I approach [common challenge]",
          "The method behind my success in [area]",
          "Lessons from [specific project/experience]",
        ],
        hashtags: ["#expertise"],
        platform: "linkedin",
      },
      {
        name: "Industry Perspectives",
        description: `Your unique view on ${profile.industry} trends and developments.`,
        exampleTopics: [
          "What everyone misses about [trend]",
          "Where I see opportunities in [space]",
          "My take on [recent development]",
        ],
        hashtags: ["#industryinsights"],
        platform: "both",
      },
      {
        name: "Personal Stories",
        description: "Authentic stories that build connection and trust.",
        exampleTopics: [
          "The failure that taught me the most",
          "Why I'm passionate about [topic]",
          "The moment that defined my career",
        ],
        hashtags: ["#authenticity"],
        platform: "linkedin",
      },
      {
        name: "Practical Tips",
        description: "Actionable advice others can implement immediately.",
        exampleTopics: [
          "5 things I do every week to [outcome]",
          "The simple habit that changed my [area]",
          "How to [achieve specific result]",
        ],
        hashtags: ["#tips", "#howto"],
        platform: "both",
      },
    ],
  }

  return basePillars[personaType].map((pillar) => ({
    ...pillar,
    id: uuidv4(),
    aiGenerated: false, // Mark as fallback/template
  }))
}

export default strategyAgent
