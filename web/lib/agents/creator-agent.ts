/**
 * Creator Agent
 *
 * Generates high-quality content optimized for specific platforms:
 * 1. Uses algorithm-optimized templates
 * 2. Applies user's voice signature
 * 3. Creates platform-specific variations
 * 4. Follows content pillar strategy
 *
 * Uses direct Anthropic SDK for full feature access.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 6
 */

import Anthropic from "@anthropic-ai/sdk"
import {
  ContentState,
  PartialContentState,
  GeneratedContent,
  Platform,
  PlatformStrategy,
  calculateCost,
} from "./state"

// Initialize Anthropic client
const anthropic = new Anthropic()

// LinkedIn-optimized templates based on algorithm research
const LINKEDIN_TEMPLATES = {
  "hook-story-cta": {
    name: "Hook-Story-CTA",
    structure: `[HOOK - 1-2 lines, pattern interrupt, curiosity gap]

[STORY - 3-4 paragraphs, personal experience, specific details]

[LESSON - Key takeaway, actionable insight]

[CTA - Question or engagement prompt]`,
    tips: [
      "First line must stop scrolling",
      "Use short paragraphs (1-2 sentences)",
      "Include 1 personal story or data point",
      "End with a question for comments",
    ],
  },
  "listicle": {
    name: "Listicle",
    structure: `[HOOK - Promise value, mention number]

1. [Point with context]
2. [Point with context]
3. [Point with context]
4. [Point with context]
5. [Point with context]

[TAKEAWAY - Summary insight]
[CTA - Save/Share prompt]`,
    tips: [
      "5-7 points is optimal",
      "Each point should be 1-2 sentences",
      "Use emojis as bullet points",
      "Odd numbers perform better",
    ],
  },
  "contrarian": {
    name: "Contrarian Take",
    structure: `[BOLD CLAIM - Unpopular opinion, challenges status quo]

[EVIDENCE - Why most people are wrong]

[NEW PERSPECTIVE - Your insight or experience]

[NUANCE - Acknowledge when the old way works]

[CTA - Ask for agreement/disagreement]`,
    tips: [
      "Don't be contrarian just for clicks",
      "Back up with real experience",
      "Acknowledge nuance",
      "Invite healthy debate",
    ],
  },
  "how-to": {
    name: "How-To Guide",
    structure: `[PROBLEM - Relatable pain point]

Here's how I [solved it/do X]:

Step 1: [Action + brief why]
Step 2: [Action + brief why]
Step 3: [Action + brief why]

[RESULT - What this achieves]
[CTA - Ask what their method is]`,
    tips: [
      "Be specific, not generic",
      "Include your actual results",
      "3-5 steps is optimal",
      "Show, don't tell",
    ],
  },
  "personal-story": {
    name: "Personal Story",
    structure: `[VULNERABILITY - Honest admission or struggle]

[CONTEXT - When/where this happened]

[THE MOMENT - Turning point or insight]

[TRANSFORMATION - What changed]

[LESSON - What others can learn]`,
    tips: [
      "Be authentic, not manufactured",
      "Specific details add credibility",
      "Don't just brag - share struggle",
      "Connect to universal truth",
    ],
  },
}

// Twitter/X-optimized templates based on algorithm research
const TWITTER_TEMPLATES = {
  "hook-thread": {
    name: "Hook Thread",
    structure: `Tweet 1: [HOOK - Bold claim or curiosity gap]

Tweet 2: [CONTEXT - Why this matters]

Tweet 3-6: [MAIN POINTS - One per tweet, specific examples]

Tweet 7: [SUMMARY - Key takeaway]

Tweet 8: [CTA - Follow for more, retweet request]`,
    tips: [
      "First tweet must be self-contained",
      "Each tweet should provide value",
      "Use line breaks for readability",
      "Quote tweet yourself for visibility",
    ],
  },
  "single-insight": {
    name: "Single Insight",
    structure: `[OBSERVATION - Something you noticed]

[WHY IT MATTERS - The implication]

(Optional: [WHAT TO DO - Actionable step])`,
    tips: [
      "One idea per tweet",
      "280 chars max, but 100-150 performs best",
      "End with period, not question",
      "Schedule for peak hours",
    ],
  },
  "build-in-public": {
    name: "Build in Public",
    structure: `[METRIC/MILESTONE - Specific number]

[CONTEXT - What this means]

[LEARNING - What we discovered]

[NEXT - What we're trying next]`,
    tips: [
      "Share real numbers",
      "Be honest about failures",
      "Tag relevant people",
      "Use #buildinpublic",
    ],
  },
  "hot-take": {
    name: "Hot Take",
    structure: `[STRONG OPINION - Controversial but defensible]

(Optional: [ONE LINE WHY])`,
    tips: [
      "Be ready to defend it",
      "Don't be offensive, be interesting",
      "Time with relevant events",
      "Follow up with nuance if needed",
    ],
  },
  "value-list": {
    name: "Value List",
    structure: `[PROMISE - What reader will learn]

• [Point 1]
• [Point 2]
• [Point 3]
• [Point 4]
• [Point 5]

[CTA - Save or retweet]`,
    tips: [
      "Use bullet points or numbers",
      "Each point is standalone value",
      "5-10 points optimal",
      "First point should be strongest",
    ],
  },
}

/**
 * Creator Agent - Generates platform-optimized content
 *
 * Supports platform strategy:
 * - "same": Content can be generated for any platform, adapted at generation time
 * - "different": Content is generated only for the specific platform matching the pillar
 *
 * The platform is determined by:
 * 1. topic.platform (explicitly set)
 * 2. topic.platform (specified in topic)
 * 3. Default to "linkedin" if not specified
 */
export async function creatorAgent(
  state: ContentState
): Promise<PartialContentState> {
  const { profile, persona, voiceSignature, pillars, topic } = state

  // Validate required fields
  if (!topic) {
    return {
      currentStep: "error",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "creator-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: ["Creator agent requires a topic"],
      },
    }
  }

  try {
    // Get the pillar for this topic
    const pillar = pillars?.find((p) => p.id === topic.pillarId)

    // Determine the target platform from the topic
    // Pillars are shared across platforms - platform is determined at content generation time
    const targetPlatform = topic.platform || "linkedin"

    // Select templates based on platform (use targetPlatform determined above)
    const platform = targetPlatform
    const templates =
      platform === "twitter" || platform === "x"
        ? TWITTER_TEMPLATES
        : LINKEDIN_TEMPLATES

    // Build the content generation prompt
    const prompt = buildContentPrompt(
      profile,
      persona?.type,
      voiceSignature,
      pillar,
      topic,
      templates,
      platform
    )

    // Call Claude to generate content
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

    const generatedContent: GeneratedContent = {
      linkedin:
        platform === "linkedin"
          ? {
              content: result.content,
              hook: result.hook,
              hashtags: result.hashtags || [],
              estimatedReadTime: result.estimatedReadTime || "1 min",
              templateUsed: result.templateUsed,
            }
          : undefined,
      twitter:
        platform === "twitter" || platform === "x"
          ? {
              thread: result.thread || [result.content],
              hashtags: result.hashtags || [],
              templateUsed: result.templateUsed,
            }
          : undefined,
      metadata: {
        generatedAt: new Date().toISOString(),
        model: "claude-sonnet-4-20250514",
        tokensUsed: totalTokens,
        templateUsed: result.templateUsed,
        wordCount: countWords(result.content || result.thread?.join(" ") || ""),
      },
    }

    return {
      content: generatedContent,
      currentStep: "generate_content",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "creator-agent"],
        tokensUsed: previousTokens + totalTokens,
        estimatedCost: previousCost + calculateCost(totalTokens),
        errors: [],
      },
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error in creator agent"

    // Return fallback content
    const fallbackContent = generateFallbackContent(topic, profile)

    return {
      content: fallbackContent,
      currentStep: "generate_content",
      metadata: {
        startedAt: state.metadata?.startedAt || new Date().toISOString(),
        agentsInvoked: [...(state.metadata?.agentsInvoked || []), "creator-agent"],
        tokensUsed: state.metadata?.tokensUsed || 0,
        estimatedCost: state.metadata?.estimatedCost || 0,
        errors: [`Creator agent error (using fallback): ${errorMessage}`],
      },
    }
  }
}

/**
 * Build the content generation prompt
 */
function buildContentPrompt(
  profile: ContentState["profile"],
  personaType: string | undefined,
  voiceSignature: ContentState["voiceSignature"],
  pillar: { name: string; description: string } | undefined,
  topic: NonNullable<ContentState["topic"]>,
  templates: typeof LINKEDIN_TEMPLATES | typeof TWITTER_TEMPLATES,
  platform: Platform
): string {
  const templateList = Object.entries(templates)
    .map(([key, t]) => `- ${t.name}: ${t.structure.split("\n")[0]}`)
    .join("\n")

  const voiceGuide = voiceSignature
    ? `
VOICE SIGNATURE:
- Tone: ${voiceSignature.tone}
- Style: ${voiceSignature.style}
- Vocabulary Level: ${voiceSignature.vocabularyLevel}
- Sentence Structure: ${voiceSignature.sentenceStructure}
- Signature Phrases: ${voiceSignature.signaturePhrases?.join(", ") || "None"}
- Emoji Usage: ${voiceSignature.emojiUsage}
`
    : ""

  const platformGuidelines =
    platform === "linkedin"
      ? `
LINKEDIN ALGORITHM BEST PRACTICES:
- First line is crucial - must stop the scroll
- Optimal length: 150-300 words (1,500-2,000 characters)
- Use short paragraphs (1-2 sentences each)
- Include 3-5 relevant hashtags at the end
- End with a question or CTA to encourage comments
- Comments are weighted 8x more than likes
- Dwell time matters - make it engaging enough to read fully
`
      : `
TWITTER/X ALGORITHM BEST PRACTICES:
- Retweets count 20x more than likes
- Replies count 13.5x more than likes
- Optimal engagement window: first 60 minutes
- Premium accounts get 4x visibility boost
- Threads perform better than single tweets
- Use 1-2 relevant hashtags only
- End with clear CTA for retweets/replies
`

  return `You are an expert social media content creator specializing in ${platform}.

AUTHOR PROFILE:
- Profession: ${profile.profession}
- Industry: ${profile.industry}
- Experience: ${profile.experience} years
${profile.company ? `- Company: ${profile.company}` : ""}
${profile.product ? `- Product: ${profile.product}` : ""}
${profile.bio ? `- Bio: ${profile.bio}` : ""}

PERSONA TYPE: ${personaType || "personal-brand"}
${voiceGuide}
${pillar ? `\nCONTENT PILLAR: ${pillar.name}\n${pillar.description}` : ""}

TOPIC TO WRITE ABOUT:
${topic.title}
${topic.outline ? `\nOutline: ${topic.outline}` : ""}
${topic.keyPoints ? `\nKey Points: ${topic.keyPoints.join(", ")}` : ""}

AVAILABLE TEMPLATES:
${templateList}

${platformGuidelines}

INSTRUCTIONS:
1. Choose the most appropriate template for this topic
2. Write content following the template structure
3. Apply the voice signature consistently
4. Optimize for the ${platform} algorithm
5. Include relevant hashtags
6. Create an attention-grabbing first line (hook)

Return ONLY valid JSON in this exact format:
{
  "content": "The full post content",
  "hook": "The first line/hook of the post",
  "templateUsed": "template-name",
  "hashtags": ["#hashtag1", "#hashtag2"],
  ${platform === "twitter" ? '"thread": ["Tweet 1", "Tweet 2", "Tweet 3"],' : ""}
  "estimatedReadTime": "2 min",
  "reasoning": "Brief explanation of why this template and approach was chosen"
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

/**
 * Count words in text
 */
function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length
}

/**
 * Generate fallback content when AI fails
 */
function generateFallbackContent(
  topic: NonNullable<ContentState["topic"]>,
  profile: ContentState["profile"]
): GeneratedContent {
  const isLinkedIn = topic.platform === "linkedin"

  if (isLinkedIn) {
    return {
      linkedin: {
        content: `${topic.title}

As a ${profile.profession} in ${profile.industry}, I've been thinking about this topic.

Here are my thoughts:

${topic.outline || "Key insights coming from my experience in this field."}

${topic.keyPoints?.map((p) => `• ${p}`).join("\n") || ""}

What's your experience with this? I'd love to hear your thoughts in the comments.`,
        hook: topic.title,
        hashtags: ["#" + profile.industry.replace(/\s+/g, ""), "#ProfessionalDevelopment"],
        estimatedReadTime: "1 min",
        templateUsed: "fallback",
      },
      metadata: {
        generatedAt: new Date().toISOString(),
        model: "fallback",
        tokensUsed: 0,
        templateUsed: "fallback",
        wordCount: 50,
      },
    }
  } else {
    return {
      twitter: {
        thread: [
          topic.title,
          `As a ${profile.profession}, here's what I've learned:`,
          topic.outline || "Key insight from my experience.",
          "What do you think? RT if this resonates.",
        ],
        hashtags: ["#" + profile.industry.replace(/\s+/g, "")],
        templateUsed: "fallback",
      },
      metadata: {
        generatedAt: new Date().toISOString(),
        model: "fallback",
        tokensUsed: 0,
        templateUsed: "fallback",
        wordCount: 30,
      },
    }
  }
}

export default creatorAgent

// Export templates for testing
export { LINKEDIN_TEMPLATES, TWITTER_TEMPLATES }
