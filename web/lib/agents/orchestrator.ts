/**
 * Multi-Agent Orchestrator
 *
 * Coordinates the content generation pipeline:
 * 1. Profile Agent -> Analyzes user and detects persona
 * 2. Strategy Agent -> Generates content pillars
 * 3. Creator Agent -> Creates platform-optimized content
 * 4. Optimizer Agent -> Scores and improves content
 *
 * Simplified orchestration without complex LangGraph setup.
 *
 * @see STRATEGIC_DECISIONS_2026-02-09.md Section 6
 */

import {
  ContentState,
  createInitialState,
  Profile,
  Topic,
} from "./state"
import { profileAgent } from "./profile-agent"
import { strategyAgent } from "./strategy-agent"
import { creatorAgent } from "./creator-agent"
import { optimizerAgent } from "./optimizer-agent"
import { voiceAgent } from "./voice-agent"

/**
 * Options for content generation pipeline
 */
export interface PipelineOptions {
  /** Writing samples for voice learning */
  writingSamples?: string[]
  /** Skip strategy generation if pillars already exist */
  skipStrategy?: boolean
  /** Include voice analysis step */
  includeVoice?: boolean
}

/**
 * Merge partial state into full state
 */
function mergeState(
  current: ContentState,
  partial: Partial<ContentState>
): ContentState {
  return {
    ...current,
    ...partial,
    metadata: {
      startedAt: partial.metadata?.startedAt || current.metadata?.startedAt || new Date().toISOString(),
      completedAt: partial.metadata?.completedAt,
      agentsInvoked: [
        ...(current.metadata?.agentsInvoked || []),
        ...(partial.metadata?.agentsInvoked || []).filter(
          (a) => !current.metadata?.agentsInvoked?.includes(a)
        ),
      ],
      tokensUsed: (partial.metadata?.tokensUsed ?? current.metadata?.tokensUsed) || 0,
      estimatedCost: (partial.metadata?.estimatedCost ?? current.metadata?.estimatedCost) || 0,
      errors: [...(current.metadata?.errors || []), ...(partial.metadata?.errors || [])],
    },
  }
}

/**
 * Orchestrator - Runs the full content generation pipeline
 * Pipeline: Profile -> Voice (optional) -> Strategy -> Creator -> Optimizer
 */
export async function runContentPipeline(
  userId: string,
  profile: Profile,
  topic?: Topic,
  options?: PipelineOptions
): Promise<ContentState> {
  // Create initial state
  let state = createInitialState(userId, profile)
  if (topic) {
    state.topic = topic
  }

  try {
    // Step 1: Profile Analysis
    const profileResult = await profileAgent(state)
    state = mergeState(state, profileResult)

    if (state.currentStep === "error" || !state.persona) {
      return {
        ...state,
        metadata: {
          ...state.metadata,
          completedAt: new Date().toISOString(),
        },
      }
    }

    // Step 2: Voice Learning (optional, if samples provided)
    if (options?.includeVoice || options?.writingSamples?.length) {
      const voiceResult = await voiceAgent(state, options.writingSamples)
      state = mergeState(state, voiceResult)
    }

    // Step 3: Strategy Generation (skip if pillars already exist)
    if (!options?.skipStrategy) {
      const strategyResult = await strategyAgent(state)
      state = mergeState(state, strategyResult)

      if (state.currentStep === "error" || !state.pillars || state.pillars.length === 0) {
        return {
          ...state,
          metadata: {
            ...state.metadata,
            completedAt: new Date().toISOString(),
          },
        }
      }
    }

    // If no topic provided, stop here (just strategy generation)
    if (!state.topic) {
      return {
        ...state,
        currentStep: "complete",
        metadata: {
          ...state.metadata,
          completedAt: new Date().toISOString(),
        },
      }
    }

    // Step 4: Content Creation
    const creatorResult = await creatorAgent(state)
    state = mergeState(state, creatorResult)

    if (state.currentStep === "error" || !state.content) {
      return {
        ...state,
        metadata: {
          ...state.metadata,
          completedAt: new Date().toISOString(),
        },
      }
    }

    // Step 5: Content Optimization
    const optimizerResult = await optimizerAgent(state)
    state = mergeState(state, optimizerResult)

    return {
      ...state,
      currentStep: "complete",
      metadata: {
        ...state.metadata,
        completedAt: new Date().toISOString(),
      },
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return {
      ...state,
      currentStep: "error",
      metadata: {
        ...state.metadata,
        completedAt: new Date().toISOString(),
        errors: [...(state.metadata?.errors || []), `Pipeline error: ${errorMessage}`],
      },
    }
  }
}

/**
 * Run only the profile analysis step
 */
export async function runProfileAnalysis(
  userId: string,
  profile: Profile
): Promise<ContentState> {
  const initialState = createInitialState(userId, profile)
  const result = await profileAgent(initialState)

  return {
    ...initialState,
    ...result,
    metadata: {
      ...result.metadata,
      completedAt: new Date().toISOString(),
    },
  }
}

/**
 * Run profile + strategy steps only (for onboarding)
 */
export async function runOnboardingPipeline(
  userId: string,
  profile: Profile
): Promise<ContentState> {
  let state = createInitialState(userId, profile)

  try {
    // Step 1: Profile Analysis
    const profileResult = await profileAgent(state)
    state = mergeState(state, profileResult)

    if (state.currentStep === "error" || !state.persona) {
      return {
        ...state,
        metadata: {
          ...state.metadata,
          completedAt: new Date().toISOString(),
        },
      }
    }

    // Step 2: Strategy Generation
    const strategyResult = await strategyAgent(state)
    state = mergeState(state, strategyResult)

    return {
      ...state,
      currentStep: "complete",
      metadata: {
        ...state.metadata,
        completedAt: new Date().toISOString(),
      },
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return {
      ...state,
      currentStep: "error",
      metadata: {
        ...state.metadata,
        completedAt: new Date().toISOString(),
        errors: [...(state.metadata?.errors || []), `Onboarding error: ${errorMessage}`],
      },
    }
  }
}

/**
 * Run content creation for an existing user with pillars
 * Pipeline: Voice (optional) -> Creator -> Optimizer
 */
export async function runContentCreation(
  state: ContentState,
  topic: Topic,
  options?: PipelineOptions
): Promise<ContentState> {
  // Add topic to state
  let currentState: ContentState = {
    ...state,
    topic,
    currentStep: "generate_content",
  }

  try {
    // Optional: Run voice agent if samples provided
    if (options?.writingSamples?.length) {
      const voiceResult = await voiceAgent(currentState, options.writingSamples)
      currentState = mergeState(currentState, voiceResult)
    }

    // Run creator
    const creatorResult = await creatorAgent(currentState)
    currentState = mergeState(currentState, creatorResult)

    if (currentState.currentStep === "error" || !currentState.content) {
      return {
        ...currentState,
        metadata: {
          ...currentState.metadata,
          completedAt: new Date().toISOString(),
        },
      }
    }

    // Run optimizer
    const optimizerResult = await optimizerAgent(currentState)
    currentState = mergeState(currentState, optimizerResult)

    return {
      ...currentState,
      currentStep: "complete",
      metadata: {
        ...currentState.metadata,
        completedAt: new Date().toISOString(),
      },
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return {
      ...currentState,
      currentStep: "error",
      metadata: {
        ...currentState.metadata,
        completedAt: new Date().toISOString(),
        errors: [...(currentState.metadata?.errors || []), `Content creation error: ${errorMessage}`],
      },
    }
  }
}

/**
 * Run full pipeline for one-click content generation
 * Loads user data and generates content in one call
 */
export async function runOneClickGeneration(
  userId: string,
  profile: Profile,
  topic: Topic,
  options?: PipelineOptions & {
    /** Pre-loaded pillars to skip strategy generation */
    existingPillars?: ContentState["pillars"]
    /** Pre-loaded voice signature */
    existingVoice?: ContentState["voiceSignature"]
    /** Pre-detected persona */
    existingPersona?: ContentState["persona"]
  }
): Promise<ContentState> {
  // Create initial state with any pre-loaded data
  let state = createInitialState(userId, profile)
  state.topic = topic

  // Apply pre-loaded data
  if (options?.existingPillars?.length) {
    state.pillars = options.existingPillars
  }
  if (options?.existingVoice) {
    state.voiceSignature = options.existingVoice
  }
  if (options?.existingPersona) {
    state.persona = options.existingPersona
  }

  try {
    // Step 1: Profile Analysis (skip if persona already exists)
    if (!state.persona) {
      const profileResult = await profileAgent(state)
      state = mergeState(state, profileResult)

      if (state.currentStep === "error" || !state.persona) {
        return {
          ...state,
          metadata: {
            ...state.metadata,
            completedAt: new Date().toISOString(),
          },
        }
      }
    }

    // Step 2: Voice Learning (if samples provided and no existing voice)
    if (!state.voiceSignature && options?.writingSamples?.length) {
      const voiceResult = await voiceAgent(state, options.writingSamples)
      state = mergeState(state, voiceResult)
    }

    // Step 3: Strategy Generation (skip if pillars exist)
    if (!state.pillars?.length) {
      const strategyResult = await strategyAgent(state)
      state = mergeState(state, strategyResult)

      if (state.currentStep === "error" || !state.pillars?.length) {
        return {
          ...state,
          metadata: {
            ...state.metadata,
            completedAt: new Date().toISOString(),
          },
        }
      }
    }

    // Step 4: Content Creation
    const creatorResult = await creatorAgent(state)
    state = mergeState(state, creatorResult)

    if (state.currentStep === "error" || !state.content) {
      return {
        ...state,
        metadata: {
          ...state.metadata,
          completedAt: new Date().toISOString(),
        },
      }
    }

    // Step 5: Content Optimization
    const optimizerResult = await optimizerAgent(state)
    state = mergeState(state, optimizerResult)

    return {
      ...state,
      currentStep: "complete",
      metadata: {
        ...state.metadata,
        completedAt: new Date().toISOString(),
      },
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return {
      ...state,
      currentStep: "error",
      metadata: {
        ...state.metadata,
        completedAt: new Date().toISOString(),
        errors: [...(state.metadata?.errors || []), `One-click generation error: ${errorMessage}`],
      },
    }
  }
}

/**
 * Score existing content without generating new content
 */
export async function scoreContent(
  content: string,
  platform: "linkedin" | "twitter"
): Promise<ContentState["scores"]> {
  const mockState: ContentState = {
    userId: "scorer",
    profile: {
      profession: "Professional",
      industry: "General",
      experience: 5,
      goals: "Score content",
    },
    topic: {
      title: "Content to score",
      platform,
    },
    content:
      platform === "linkedin"
        ? {
            linkedin: {
              content,
              hook: content.split("\n")[0] || "",
              hashtags: [],
              estimatedReadTime: "1 min",
              templateUsed: "custom",
            },
          }
        : {
            twitter: {
              thread: [content],
              hashtags: [],
              templateUsed: "custom",
            },
          },
    currentStep: "generate_content",
    metadata: {
      startedAt: new Date().toISOString(),
      agentsInvoked: [],
      tokensUsed: 0,
      estimatedCost: 0,
      errors: [],
    },
  }

  const result = await optimizerAgent(mockState)
  return result.scores
}

export default runContentPipeline
