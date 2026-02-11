/**
 * Orchestrator Integration Tests
 *
 * Tests for the multi-agent pipeline orchestration.
 */

import { Profile, Topic, PersonaType } from "@/lib/agents/state"

// Create mock functions
const mockProfileAgent = jest.fn()
const mockStrategyAgent = jest.fn()
const mockCreatorAgent = jest.fn()
const mockOptimizerAgent = jest.fn()

// Mock the individual agents
jest.mock("@/lib/agents/profile-agent", () => ({
  profileAgent: (...args: unknown[]) => mockProfileAgent(...args),
}))

jest.mock("@/lib/agents/strategy-agent", () => ({
  strategyAgent: (...args: unknown[]) => mockStrategyAgent(...args),
}))

jest.mock("@/lib/agents/creator-agent", () => ({
  creatorAgent: (...args: unknown[]) => mockCreatorAgent(...args),
}))

jest.mock("@/lib/agents/optimizer-agent", () => ({
  optimizerAgent: (...args: unknown[]) => mockOptimizerAgent(...args),
}))

// Mock voice agent
const mockVoiceAgent = jest.fn()
jest.mock("@/lib/agents/voice-agent", () => ({
  voiceAgent: (...args: unknown[]) => mockVoiceAgent(...args),
}))

// Import after mocks
import {
  runContentPipeline,
  runProfileAnalysis,
  runOnboardingPipeline,
  runContentCreation,
  scoreContent,
} from "@/lib/agents/orchestrator"

describe("Orchestrator", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockProfileAgent.mockReset()
    mockStrategyAgent.mockReset()
    mockCreatorAgent.mockReset()
    mockOptimizerAgent.mockReset()
    mockVoiceAgent.mockReset()
  })

  const testProfile: Profile = {
    profession: "Software Engineer",
    industry: "Technology",
    experience: 5,
    goals: "Build personal brand",
  }

  const testTopic: Topic = {
    title: "Clean Code Tips",
    platform: "linkedin",
  }

  // Mock responses for each agent
  const profileAgentResponse = {
    persona: {
      type: "personal-brand" as PersonaType,
      confidence: 85,
      reasoning: "Focus on professional development",
    },
    currentStep: "detect_persona",
    metadata: {
      startedAt: new Date().toISOString(),
      agentsInvoked: ["profile-agent"],
      tokensUsed: 500,
      estimatedCost: 0.003,
      errors: [],
    },
  }

  const strategyAgentResponse = {
    pillars: [
      {
        id: "pillar-1",
        name: "Clean Code",
        description: "Best practices for writing maintainable code",
        exampleTopics: ["SOLID principles", "Refactoring patterns"],
        aiGenerated: true,
        platform: "both" as const,
      },
      {
        id: "pillar-2",
        name: "Career Growth",
        description: "Insights on career progression",
        exampleTopics: ["Promotion tips", "Interview prep"],
        aiGenerated: true,
        platform: "linkedin" as const,
      },
    ],
    currentStep: "generate_pillars" as const,
    metadata: {
      startedAt: new Date().toISOString(),
      agentsInvoked: ["strategy-agent"],
      tokensUsed: 800,
      estimatedCost: 0.005,
      errors: [],
    },
  }

  const creatorAgentResponse = {
    content: {
      linkedin: {
        content: "Here are 5 clean code tips...",
        hook: "Stop writing messy code.",
        hashtags: ["#CleanCode", "#SoftwareEngineering"],
        estimatedReadTime: "2 min",
        templateUsed: "listicle",
      },
    },
    currentStep: "generate_content",
    metadata: {
      startedAt: new Date().toISOString(),
      agentsInvoked: ["creator-agent"],
      tokensUsed: 1200,
      estimatedCost: 0.008,
      errors: [],
    },
  }

  const optimizerAgentResponse = {
    scores: {
      overall: 82,
      breakdown: {
        hookStrength: 85,
        contentStructure: 80,
        engagementPotential: 78,
      },
      suggestions: ["Add a question at the end"],
      predictedEngagement: "high",
    },
    currentStep: "optimize_content",
    metadata: {
      startedAt: new Date().toISOString(),
      agentsInvoked: ["optimizer-agent"],
      tokensUsed: 600,
      estimatedCost: 0.004,
      errors: [],
    },
  }

  describe("runContentPipeline", () => {
    it("should run full pipeline with topic", async () => {
      mockProfileAgent.mockResolvedValue(profileAgentResponse)
      mockStrategyAgent.mockResolvedValue(strategyAgentResponse)
      mockCreatorAgent.mockResolvedValue(creatorAgentResponse)
      mockOptimizerAgent.mockResolvedValue(optimizerAgentResponse)

      const result = await runContentPipeline("user-123", testProfile, testTopic)

      expect(mockProfileAgent).toHaveBeenCalledTimes(1)
      expect(mockStrategyAgent).toHaveBeenCalledTimes(1)
      expect(mockCreatorAgent).toHaveBeenCalledTimes(1)
      expect(mockOptimizerAgent).toHaveBeenCalledTimes(1)

      expect(result.persona).toBeDefined()
      expect(result.pillars).toBeDefined()
      expect(result.content).toBeDefined()
      expect(result.scores).toBeDefined()
      expect(result.currentStep).toBe("complete")
      expect(result.metadata?.completedAt).toBeDefined()
    })

    it("should stop after strategy if no topic provided", async () => {
      mockProfileAgent.mockResolvedValue(profileAgentResponse)
      mockStrategyAgent.mockResolvedValue(strategyAgentResponse)

      const result = await runContentPipeline("user-123", testProfile)

      expect(mockProfileAgent).toHaveBeenCalledTimes(1)
      expect(mockStrategyAgent).toHaveBeenCalledTimes(1)
      expect(mockCreatorAgent).not.toHaveBeenCalled()
      expect(mockOptimizerAgent).not.toHaveBeenCalled()

      expect(result.persona).toBeDefined()
      expect(result.pillars).toBeDefined()
      expect(result.content).toBeUndefined()
      expect(result.currentStep).toBe("complete")
    })

    it("should stop on profile agent error", async () => {
      mockProfileAgent.mockResolvedValue({
        currentStep: "error",
        metadata: {
          errors: ["Profile analysis failed"],
          agentsInvoked: ["profile-agent"],
        },
      })

      const result = await runContentPipeline("user-123", testProfile, testTopic)

      expect(mockProfileAgent).toHaveBeenCalledTimes(1)
      expect(mockStrategyAgent).not.toHaveBeenCalled()
      expect(result.currentStep).toBe("error")
    })

    it("should stop on strategy agent error", async () => {
      mockProfileAgent.mockResolvedValue(profileAgentResponse)
      mockStrategyAgent.mockResolvedValue({
        currentStep: "error",
        metadata: {
          errors: ["Strategy generation failed"],
          agentsInvoked: ["strategy-agent"],
        },
      })

      const result = await runContentPipeline("user-123", testProfile, testTopic)

      expect(mockCreatorAgent).not.toHaveBeenCalled()
      expect(result.currentStep).toBe("error")
    })

    it("should handle thrown exceptions", async () => {
      mockProfileAgent.mockRejectedValue(new Error("Network error"))

      const result = await runContentPipeline("user-123", testProfile, testTopic)

      expect(result.currentStep).toBe("error")
      expect(result.metadata?.errors?.some((e) => e.includes("Pipeline error"))).toBe(
        true
      )
    })
  })

  describe("runProfileAnalysis", () => {
    it("should run only profile agent", async () => {
      mockProfileAgent.mockResolvedValue(profileAgentResponse)

      const result = await runProfileAnalysis("user-123", testProfile)

      expect(mockProfileAgent).toHaveBeenCalledTimes(1)
      expect(mockStrategyAgent).not.toHaveBeenCalled()

      expect(result.persona).toBeDefined()
      expect(result.metadata?.completedAt).toBeDefined()
    })
  })

  describe("runOnboardingPipeline", () => {
    it("should run profile and strategy agents only", async () => {
      mockProfileAgent.mockResolvedValue(profileAgentResponse)
      mockStrategyAgent.mockResolvedValue(strategyAgentResponse)

      const result = await runOnboardingPipeline("user-123", testProfile)

      expect(mockProfileAgent).toHaveBeenCalledTimes(1)
      expect(mockStrategyAgent).toHaveBeenCalledTimes(1)
      expect(mockCreatorAgent).not.toHaveBeenCalled()
      expect(mockOptimizerAgent).not.toHaveBeenCalled()

      expect(result.persona).toBeDefined()
      expect(result.pillars).toBeDefined()
      expect(result.currentStep).toBe("complete")
    })

    it("should stop on profile agent error", async () => {
      mockProfileAgent.mockResolvedValue({
        currentStep: "error",
        metadata: {
          errors: ["Failed"],
          agentsInvoked: ["profile-agent"],
        },
      })

      const result = await runOnboardingPipeline("user-123", testProfile)

      expect(mockStrategyAgent).not.toHaveBeenCalled()
      expect(result.currentStep).toBe("error")
    })

    it("should handle thrown exceptions", async () => {
      mockProfileAgent.mockRejectedValue(new Error("API down"))

      const result = await runOnboardingPipeline("user-123", testProfile)

      expect(result.currentStep).toBe("error")
      expect(result.metadata?.errors?.some((e) => e.includes("Onboarding error"))).toBe(
        true
      )
    })
  })

  describe("runContentCreation", () => {
    it("should run creator and optimizer agents", async () => {
      mockCreatorAgent.mockResolvedValue(creatorAgentResponse)
      mockOptimizerAgent.mockResolvedValue(optimizerAgentResponse)

      const existingState = {
        userId: "user-123",
        profile: testProfile,
        persona: profileAgentResponse.persona,
        pillars: strategyAgentResponse.pillars,
        currentStep: "generate_pillars" as const,
        metadata: {
          startedAt: new Date().toISOString(),
          agentsInvoked: ["profile-agent", "strategy-agent"],
          tokensUsed: 1300,
          estimatedCost: 0.008,
          errors: [],
        },
      }

      const result = await runContentCreation(existingState, testTopic)

      expect(mockCreatorAgent).toHaveBeenCalledTimes(1)
      expect(mockOptimizerAgent).toHaveBeenCalledTimes(1)
      expect(mockProfileAgent).not.toHaveBeenCalled()
      expect(mockStrategyAgent).not.toHaveBeenCalled()

      expect(result.content).toBeDefined()
      expect(result.scores).toBeDefined()
      expect(result.currentStep).toBe("complete")
    })

    it("should stop on creator agent error", async () => {
      mockCreatorAgent.mockResolvedValue({
        currentStep: "error",
        metadata: {
          errors: ["Creation failed"],
          agentsInvoked: ["creator-agent"],
        },
      })

      const existingState = {
        userId: "user-123",
        profile: testProfile,
        persona: profileAgentResponse.persona,
        pillars: strategyAgentResponse.pillars,
        currentStep: "generate_pillars" as const,
        metadata: {},
      }

      const result = await runContentCreation(existingState, testTopic)

      expect(mockOptimizerAgent).not.toHaveBeenCalled()
      expect(result.currentStep).toBe("error")
    })
  })

  describe("scoreContent", () => {
    it("should score LinkedIn content", async () => {
      mockOptimizerAgent.mockResolvedValue(optimizerAgentResponse)

      const scores = await scoreContent("Test LinkedIn content", "linkedin")

      expect(mockOptimizerAgent).toHaveBeenCalledTimes(1)
      expect(scores).toBeDefined()
      expect(scores?.overall).toBe(82)
    })

    it("should score Twitter content", async () => {
      mockOptimizerAgent.mockResolvedValue({
        ...optimizerAgentResponse,
        scores: {
          ...optimizerAgentResponse.scores,
          overall: 75,
        },
      })

      const scores = await scoreContent("Test Twitter content", "twitter")

      expect(mockOptimizerAgent).toHaveBeenCalledTimes(1)
      expect(scores?.overall).toBe(75)
    })
  })

  describe("Token accumulation", () => {
    it("should accumulate tokens across all agents", async () => {
      mockProfileAgent.mockResolvedValue(profileAgentResponse)
      mockStrategyAgent.mockResolvedValue(strategyAgentResponse)
      mockCreatorAgent.mockResolvedValue(creatorAgentResponse)
      mockOptimizerAgent.mockResolvedValue(optimizerAgentResponse)

      const result = await runContentPipeline("user-123", testProfile, testTopic)

      // All agents were invoked
      expect(result.metadata?.agentsInvoked).toContain("profile-agent")
      expect(result.metadata?.agentsInvoked).toContain("strategy-agent")
      expect(result.metadata?.agentsInvoked).toContain("creator-agent")
      expect(result.metadata?.agentsInvoked).toContain("optimizer-agent")
    })
  })

  describe("Error aggregation", () => {
    it("should aggregate errors from all agents", async () => {
      mockProfileAgent.mockResolvedValue({
        ...profileAgentResponse,
        metadata: {
          ...profileAgentResponse.metadata,
          errors: ["Warning from profile agent"],
        },
      })
      mockStrategyAgent.mockResolvedValue({
        ...strategyAgentResponse,
        metadata: {
          ...strategyAgentResponse.metadata,
          errors: ["Warning from strategy agent"],
        },
      })
      mockCreatorAgent.mockResolvedValue(creatorAgentResponse)
      mockOptimizerAgent.mockResolvedValue(optimizerAgentResponse)

      const result = await runContentPipeline("user-123", testProfile, testTopic)

      expect(result.metadata?.errors?.length).toBeGreaterThanOrEqual(2)
    })
  })
})
