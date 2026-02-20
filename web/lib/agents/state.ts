/**
 * Agent State Schema
 *
 * Defines the shared state structure for all ContentOS agents.
 * Uses Zod for validation and type safety.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md for architecture details
 */

import { z } from "zod"

// Persona types supported by ContentOS
export const PersonaTypeSchema = z.enum([
  "builder",
  "thought-leader",
  "career",
  "personal-brand",
])
export type PersonaType = z.infer<typeof PersonaTypeSchema>

// Workflow steps in the agent pipeline
export const WorkflowStepSchema = z.enum([
  "init",
  "analyze_profile",
  "detect_persona",
  "learn_voice",
  "generate_pillars",
  "plan_strategy",
  "generate_topic",
  "generate_content",
  "create_content",
  "optimize_content",
  "complete",
  "error",
])
export type WorkflowStep = z.infer<typeof WorkflowStepSchema>

// User profile schema
export const ProfileSchema = z.object({
  profession: z.string().min(1, "Profession is required"),
  industry: z.string().min(1, "Industry is required"),
  experience: z.number().min(0).max(50),
  goals: z.string().min(1, "Goals are required"),
  bio: z.string().optional(),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  twitterHandle: z.string().optional(),
  company: z.string().optional(),
  product: z.string().optional(),
})
export type Profile = z.infer<typeof ProfileSchema>

// AI-detected persona with confidence
export const PersonaResultSchema = z.object({
  type: PersonaTypeSchema,
  confidence: z.number().min(0).max(100),
  reasoning: z.string(),
  alternativePersonas: z
    .array(
      z.object({
        type: PersonaTypeSchema,
        confidence: z.number(),
      })
    )
    .optional(),
})
export type PersonaResult = z.infer<typeof PersonaResultSchema>

// Voice signature learned from user's writing
export const VoiceSignatureSchema = z.object({
  tone: z.string(), // e.g., "professional", "conversational", "bold"
  style: z.string(), // e.g., "storytelling", "data-driven", "inspirational"
  patterns: z.array(z.string()).optional(), // Common phrases, sentence structures
  vocabulary: z.array(z.string()).optional(), // Frequently used words
  avoidWords: z.array(z.string()).optional(), // Words to avoid
  emojiUsage: z.enum(["none", "minimal", "moderate", "frequent"]),
  sentenceLength: z.enum(["short", "medium", "long", "varied"]).optional(),
  vocabularyLevel: z.enum(["simple", "moderate", "technical", "academic"]).optional(),
  sentenceStructure: z.enum(["simple", "compound", "complex", "varied"]).optional(),
  signaturePhrases: z.array(z.string()).optional(), // User's unique phrases
})
export type VoiceSignature = z.infer<typeof VoiceSignatureSchema>

// AI-generated content pillar
// Note: Pillars are ALWAYS shared across platforms - they define WHAT you talk about
// Platform-specific differences (tone, format, schedule) are handled separately
export const PillarSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string(),
  exampleTopics: z.array(z.string()),
  hashtags: z.array(z.string()).optional(),
  aiGenerated: z.boolean(),
})
export type Pillar = z.infer<typeof PillarSchema>

// Platform type
export const PlatformSchema = z.enum(["linkedin", "twitter", "x", "both"])
export type Platform = z.infer<typeof PlatformSchema>

// Topic for content generation
export const TopicSchema = z.object({
  title: z.string().min(1),
  hook: z.string().optional(),
  pillarId: z.string().uuid().optional(),
  outline: z.string().optional(),
  keyPoints: z.array(z.string()).optional(),
  whyThisWorks: z.string().optional(),
  platform: PlatformSchema.default("linkedin"),
})
export type Topic = z.infer<typeof TopicSchema>

// LinkedIn content schema
export const LinkedInContentSchema = z.object({
  content: z.string(),
  hook: z.string(),
  hashtags: z.array(z.string()),
  estimatedReadTime: z.string(),
  templateUsed: z.string(),
})
export type LinkedInContent = z.infer<typeof LinkedInContentSchema>

// Twitter content schema
export const TwitterContentSchema = z.object({
  thread: z.array(z.string()),
  hashtags: z.array(z.string()),
  templateUsed: z.string(),
})
export type TwitterContent = z.infer<typeof TwitterContentSchema>

// Content metadata schema
export const ContentMetadataSchema = z.object({
  generatedAt: z.string(),
  model: z.string(),
  tokensUsed: z.number(),
  templateUsed: z.string(),
  wordCount: z.number(),
})
export type ContentMetadata = z.infer<typeof ContentMetadataSchema>

// Generated content
export const GeneratedContentSchema = z.object({
  linkedin: LinkedInContentSchema.optional(),
  twitter: TwitterContentSchema.optional(),
  metadata: ContentMetadataSchema.optional(),
})
export type GeneratedContent = z.infer<typeof GeneratedContentSchema>

// Algorithm compliance scores
export const AlgorithmScoresSchema = z.object({
  overall: z.number().min(0).max(100),
  breakdown: z.record(z.string(), z.number()).optional(),
  suggestions: z.array(z.string()),
  platformSpecific: z.record(z.string(), z.number()).optional(),
  predictedEngagement: z.enum(["low", "medium", "high", "viral"]).optional(),
})
export type AlgorithmScores = z.infer<typeof AlgorithmScoresSchema>

// Platform strategy type
export const PlatformStrategySchema = z.enum(["same", "different"])
export type PlatformStrategy = z.infer<typeof PlatformStrategySchema>

// Posting cadence recommendation
export const PostingCadenceSchema = z.object({
  linkedin: z.number().min(0).max(14),
  twitter: z.number().min(0).max(21),
  recommendation: z.string().optional(),
})
export type PostingCadence = z.infer<typeof PostingCadenceSchema>

// Content mix percentages
export const ContentMixSchema = z.object({
  educational: z.number().min(0).max(100),
  personal: z.number().min(0).max(100),
  promotional: z.number().min(0).max(100),
  engagement: z.number().min(0).max(100),
})
export type ContentMix = z.infer<typeof ContentMixSchema>

// Agent execution metadata
export const AgentMetadataSchema = z.object({
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  tokensUsed: z.number().optional(),
  estimatedCost: z.number().optional(), // USD
  agentsInvoked: z.array(z.string()).optional(),
  errors: z.array(z.string()).optional(),
})
export type AgentMetadata = z.infer<typeof AgentMetadataSchema>

// Complete agent state
export const ContentStateSchema = z.object({
  // Identity
  userId: z.string().uuid(),

  // User context
  profile: ProfileSchema,

  // Platform strategy
  platformStrategy: PlatformStrategySchema.optional(),

  // Agent outputs
  persona: PersonaResultSchema.optional(),
  voiceSignature: VoiceSignatureSchema.optional(),
  pillars: z.array(PillarSchema).optional(),
  postingCadence: PostingCadenceSchema.optional(),
  contentMix: ContentMixSchema.optional(),
  topic: TopicSchema.optional(),
  content: GeneratedContentSchema.optional(),
  scores: AlgorithmScoresSchema.optional(),

  // Workflow control
  currentStep: WorkflowStepSchema,

  // Execution metadata
  metadata: AgentMetadataSchema.optional(),
})

export type ContentState = z.infer<typeof ContentStateSchema>

// Partial state for agent returns
export type PartialContentState = Partial<ContentState>

// Agent function type
export type AgentFunction = (
  state: ContentState
) => Promise<PartialContentState>

/**
 * Create initial state for agent pipeline
 */
export function createInitialState(
  userId: string,
  profile: Profile
): ContentState {
  return {
    userId,
    profile,
    currentStep: "analyze_profile",
    metadata: {
      startedAt: new Date().toISOString(),
      tokensUsed: 0,
      estimatedCost: 0,
      agentsInvoked: [],
      errors: [],
    },
  }
}

/**
 * Merge partial state into full state
 */
export function mergeState(
  current: ContentState,
  partial: PartialContentState
): ContentState {
  return {
    ...current,
    ...partial,
    metadata: {
      ...current.metadata,
      ...partial.metadata,
      agentsInvoked: [
        ...(current.metadata?.agentsInvoked || []),
        ...(partial.metadata?.agentsInvoked || []),
      ],
      errors: [
        ...(current.metadata?.errors || []),
        ...(partial.metadata?.errors || []),
      ],
      tokensUsed:
        (current.metadata?.tokensUsed || 0) +
        (partial.metadata?.tokensUsed || 0),
      estimatedCost:
        (current.metadata?.estimatedCost || 0) +
        (partial.metadata?.estimatedCost || 0),
    },
  }
}

/**
 * Calculate cost from token usage
 * Based on Claude Sonnet pricing: $3/1M input, $15/1M output
 * We estimate 70% input, 30% output for our use case
 */
export function calculateCost(tokens: number): number {
  const inputTokens = tokens * 0.7
  const outputTokens = tokens * 0.3
  const inputCost = (inputTokens / 1_000_000) * 3
  const outputCost = (outputTokens / 1_000_000) * 15
  return inputCost + outputCost
}
