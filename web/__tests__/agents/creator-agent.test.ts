/**
 * Creator Agent Unit Tests
 *
 * Tests for content creation with platform-optimized templates.
 */

import {
  ContentState,
  createInitialState,
  Profile,
  PersonaResult,
  Pillar,
  Topic,
} from "@/lib/agents/state"

// Create mock function that will be used in the mock
const mockCreate = jest.fn()

// Mock Anthropic SDK
jest.mock("@anthropic-ai/sdk", () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    messages: {
      create: (...args: unknown[]) => mockCreate(...args),
    },
  })),
}))

// Mock uuid
jest.mock("uuid", () => ({
  v4: jest.fn(() => "test-uuid-" + Math.random().toString(36).substr(2, 9)),
}))

// Import after mock
import { creatorAgent, LINKEDIN_TEMPLATES, TWITTER_TEMPLATES } from "@/lib/agents/creator-agent"

describe("Creator Agent", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockReset()
  })

  // Test profile
  const dataScientistProfile: Profile = {
    profession: "Senior Data Scientist",
    industry: "AI/ML",
    experience: 8,
    goals: "Build thought leadership",
    bio: "ML engineer turned data leader",
    company: "TechCorp",
  }

  const testPersona: PersonaResult = {
    type: "personal-brand",
    confidence: 89,
    reasoning: "Focus on thought leadership",
  }

  const testPillar: Pillar = {
    id: "pillar-uuid-123",
    name: "ML in Production",
    description: "Share lessons from deploying ML models at scale",
    exampleTopics: ["Model monitoring", "MLOps"],
    hashtags: ["#MLOps", "#MachineLearning"],
    aiGenerated: true,
    platform: "both",
  }

  const linkedInTopic: Topic = {
    title: "How we reduced model latency by 50%",
    pillarId: "pillar-uuid-123",
    platform: "linkedin",
    outline: "Discuss our journey optimizing inference time",
    keyPoints: ["Baseline measurement", "Optimization techniques", "Results"],
  }

  const twitterTopic: Topic = {
    title: "5 MLOps mistakes I made (and how to avoid them)",
    pillarId: "pillar-uuid-123",
    platform: "twitter",
    keyPoints: ["Mistake 1", "Mistake 2", "Mistake 3", "Mistake 4", "Mistake 5"],
  }

  // Helper to create state with persona and pillars
  function createReadyState(topic: Topic): ContentState {
    const state = createInitialState("test-user-123", dataScientistProfile)
    return {
      ...state,
      persona: testPersona,
      pillars: [testPillar],
      topic,
      currentStep: "generate_pillars",
    }
  }

  describe("LinkedIn content generation", () => {
    it("should generate LinkedIn content with template", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              content:
                "Last month, we cut our model latency by 50%.\n\nHere's what we learned:\n\nThe journey started when users complained...\n\nWhat's your experience with ML optimization?",
              hook: "Last month, we cut our model latency by 50%.",
              templateUsed: "hook-story-cta",
              hashtags: ["#MLOps", "#MachineLearning", "#AI"],
              estimatedReadTime: "2 min",
              reasoning: "Hook-Story-CTA works well for sharing experience",
            }),
          },
        ],
        usage: { input_tokens: 1200, output_tokens: 400 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createReadyState(linkedInTopic)
      const result = await creatorAgent(state)

      expect(result.content).toBeDefined()
      expect(result.content?.linkedin).toBeDefined()
      expect(result.content?.linkedin?.content).toContain("latency")
      expect(result.content?.linkedin?.hook).toBeDefined()
      expect(result.content?.linkedin?.templateUsed).toBe("hook-story-cta")
      expect(result.currentStep).toBe("generate_content")
    })

    it("should include hashtags in LinkedIn content", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              content: "Test content",
              hook: "Test hook",
              templateUsed: "listicle",
              hashtags: ["#MLOps", "#AI", "#DataScience"],
              estimatedReadTime: "1 min",
            }),
          },
        ],
        usage: { input_tokens: 1000, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createReadyState(linkedInTopic)
      const result = await creatorAgent(state)

      expect(result.content?.linkedin?.hashtags).toContain("#MLOps")
      expect(result.content?.linkedin?.hashtags?.length).toBeGreaterThanOrEqual(3)
    })
  })

  describe("Twitter content generation", () => {
    it("should generate Twitter thread", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              content: "Full thread content",
              thread: [
                "5 MLOps mistakes I made (and how to avoid them) 🧵",
                "1/ Not monitoring model drift early enough",
                "2/ Skipping proper versioning",
                "3/ Underestimating data pipeline complexity",
                "4/ Not setting up proper alerts",
                "5/ Forgetting about retraining schedules",
                "Hope this helps! RT if you found this useful 🙏",
              ],
              hook: "5 MLOps mistakes I made",
              templateUsed: "hook-thread",
              hashtags: ["#MLOps", "#buildinpublic"],
            }),
          },
        ],
        usage: { input_tokens: 1100, output_tokens: 350 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createReadyState(twitterTopic)
      const result = await creatorAgent(state)

      expect(result.content?.twitter).toBeDefined()
      expect(result.content?.twitter?.thread).toBeDefined()
      expect(result.content?.twitter?.thread?.length).toBeGreaterThan(1)
      expect(result.content?.twitter?.templateUsed).toBe("hook-thread")
    })

    it("should limit hashtags for Twitter", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              content: "Tweet content",
              thread: ["Tweet 1", "Tweet 2"],
              templateUsed: "single-insight",
              hashtags: ["#MLOps", "#AI"],
            }),
          },
        ],
        usage: { input_tokens: 800, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createReadyState(twitterTopic)
      const result = await creatorAgent(state)

      // Twitter should have max 2 hashtags per best practices
      expect(result.content?.twitter?.hashtags?.length).toBeLessThanOrEqual(2)
    })
  })

  describe("Error handling", () => {
    it("should require topic", async () => {
      const state = createInitialState("test-user", dataScientistProfile)
      state.persona = testPersona
      // No topic set

      const result = await creatorAgent(state)

      expect(result.currentStep).toBe("error")
      expect(result.metadata?.errors?.some((e) => e.includes("requires a topic"))).toBe(
        true
      )
    })

    it("should use fallback content when AI fails", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createReadyState(linkedInTopic)
      const result = await creatorAgent(state)

      // Should still return content (fallback)
      expect(result.content).toBeDefined()
      expect(result.content?.linkedin?.templateUsed).toBe("fallback")

      // Should record error
      expect(result.metadata?.errors?.some((e) => e.includes("using fallback"))).toBe(
        true
      )
    })
  })

  describe("Token tracking", () => {
    it("should accumulate tokens from previous agents", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              content: "Test content",
              hook: "Test hook",
              templateUsed: "hook-story-cta",
              hashtags: ["#test"],
              estimatedReadTime: "1 min",
            }),
          },
        ],
        usage: { input_tokens: 1000, output_tokens: 500 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createReadyState(linkedInTopic)
      // Simulate previous agents having used tokens
      state.metadata = {
        ...state.metadata,
        tokensUsed: 1500,
        estimatedCost: 0.01,
        agentsInvoked: ["profile-agent", "strategy-agent"],
      }

      const result = await creatorAgent(state)

      expect(result.metadata?.tokensUsed).toBe(3000) // 1500 + 1500 new
      expect(result.metadata?.agentsInvoked).toContain("profile-agent")
      expect(result.metadata?.agentsInvoked).toContain("strategy-agent")
      expect(result.metadata?.agentsInvoked).toContain("creator-agent")
    })
  })

  describe("Template exports", () => {
    it("should export LinkedIn templates", () => {
      expect(LINKEDIN_TEMPLATES).toBeDefined()
      expect(Object.keys(LINKEDIN_TEMPLATES).length).toBeGreaterThanOrEqual(5)
      expect(LINKEDIN_TEMPLATES["hook-story-cta"]).toBeDefined()
      expect(LINKEDIN_TEMPLATES["listicle"]).toBeDefined()
    })

    it("should export Twitter templates", () => {
      expect(TWITTER_TEMPLATES).toBeDefined()
      expect(Object.keys(TWITTER_TEMPLATES).length).toBeGreaterThanOrEqual(5)
      expect(TWITTER_TEMPLATES["hook-thread"]).toBeDefined()
      expect(TWITTER_TEMPLATES["build-in-public"]).toBeDefined()
    })

    it("should have structure in each template", () => {
      Object.values(LINKEDIN_TEMPLATES).forEach((template) => {
        expect(template.name).toBeDefined()
        expect(template.structure).toBeDefined()
        expect(template.tips).toBeDefined()
        expect(template.tips.length).toBeGreaterThan(0)
      })
    })
  })

  describe("Content metadata", () => {
    it("should include generation metadata", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              content: "This is a longer test content with multiple words.",
              hook: "Test hook",
              templateUsed: "hook-story-cta",
              hashtags: ["#test"],
              estimatedReadTime: "1 min",
            }),
          },
        ],
        usage: { input_tokens: 1000, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createReadyState(linkedInTopic)
      const result = await creatorAgent(state)

      expect(result.content?.metadata).toBeDefined()
      expect(result.content?.metadata?.generatedAt).toBeDefined()
      expect(result.content?.metadata?.model).toBe("claude-sonnet-4-20250514")
      expect(result.content?.metadata?.wordCount).toBeGreaterThan(0)
    })
  })
})
