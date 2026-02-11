/**
 * Agent Exports
 *
 * Central export file for all ContentOS agents.
 */

// State and types
export * from "./state"

// Agents
export { profileAgent, default as ProfileAgent } from "./profile-agent"
export { strategyAgent, default as StrategyAgent } from "./strategy-agent"
export {
  creatorAgent,
  default as CreatorAgent,
  LINKEDIN_TEMPLATES,
  TWITTER_TEMPLATES,
} from "./creator-agent"
export {
  optimizerAgent,
  default as OptimizerAgent,
  LINKEDIN_ALGORITHM_RULES,
  TWITTER_ALGORITHM_RULES,
} from "./optimizer-agent"
export {
  voiceAgent,
  quickVoiceAnalysis,
  default as VoiceAgent,
  TONE_OPTIONS,
  STYLE_OPTIONS,
} from "./voice-agent"
export {
  scoreHookWithAI,
  scoreHookWithRules,
  generateAlternativeHooks,
  default as HookScorer,
} from "./hook-scorer"
export type { HookScore } from "./hook-scorer"

// Orchestrator
export {
  runContentPipeline,
  runProfileAnalysis,
  runOnboardingPipeline,
  runContentCreation,
  runOneClickGeneration,
  scoreContent,
  default as Orchestrator,
} from "./orchestrator"
export type { PipelineOptions } from "./orchestrator"
