/**
 * Optimizer Agent Unit Tests
 *
 * Tests for content optimization and algorithm scoring.
 */

import {
  ContentState,
  createInitialState,
  Profile,
  GeneratedContent,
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

// Import after mock
import {
  optimizerAgent,
  LINKEDIN_ALGORITHM_RULES,
  TWITTER_ALGORITHM_RULES,
} from "@/lib/agents/optimizer-agent"

describe("Optimizer Agent", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockReset()
  })

  // Test profile
  const testProfile: Profile = {
    profession: "Marketing Manager",
    industry: "Tech",
    experience: 5,
    goals: "Build personal brand",
  }

  const linkedInTopic: Topic = {
    title: "Marketing Tips",
    platform: "linkedin",
  }

  const twitterTopic: Topic = {
    title: "Marketing Tips",
    platform: "twitter",
  }

  const highQualityLinkedInContent: GeneratedContent = {
    linkedin: {
      content: `Last week, I doubled our campaign ROI.

Here's exactly how I did it:

1. We analyzed our top-performing content
2. We doubled down on what worked
3. We cut what didn't

The result? 2x ROI in 30 days.

What's your biggest marketing win this month?

#Marketing #Growth #ROI`,
      hook: "Last week, I doubled our campaign ROI.",
      hashtags: ["#Marketing", "#Growth", "#ROI"],
      estimatedReadTime: "1 min",
      templateUsed: "hook-story-cta",
    },
  }

  const lowQualityLinkedInContent: GeneratedContent = {
    linkedin: {
      content: `I wanted to share some thoughts about marketing. Marketing is really important for business growth. There are many ways to do marketing. You should try different approaches. Marketing can help you reach more customers.`,
      hook: "I wanted to share some thoughts about marketing.",
      hashtags: [],
      estimatedReadTime: "30 sec",
      templateUsed: "personal-story",
    },
  }

  const twitterContent: GeneratedContent = {
    twitter: {
      thread: [
        "5 marketing lessons I learned the hard way 🧵",
        "1/ Always test your assumptions",
        "2/ Data beats opinions",
        "3/ Consistency > perfection",
        "4/ Listen to your customers",
        "5/ Double down on what works",
        "RT if this resonates! 🙏",
      ],
      hashtags: ["#marketing"],
      templateUsed: "hook-thread",
    },
  }

  // Helper to create state with content
  function createStateWithContent(
    content: GeneratedContent,
    topic: Topic
  ): ContentState {
    const state = createInitialState("test-user-123", testProfile)
    return {
      ...state,
      content,
      topic,
      currentStep: "generate_content",
    }
  }

  describe("LinkedIn content scoring", () => {
    it("should score high-quality LinkedIn content above 70", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 85,
              breakdown: {
                hookStrength: 90,
                contentStructure: 85,
                engagementPotential: 80,
                dwellTime: 85,
                hashtagUsage: 90,
                authenticity: 80,
              },
              suggestions: ["Consider adding more specific numbers"],
              predictedEngagement: "high",
              strengthsSummary: "Strong hook and clear structure",
              weaknessesSummary: "Could use more personal story elements",
            }),
          },
        ],
        usage: { input_tokens: 1500, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(highQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      expect(result.scores).toBeDefined()
      expect(result.scores?.overall).toBeGreaterThanOrEqual(70)
      expect(result.scores?.predictedEngagement).toBe("high")
      expect(result.currentStep).toBe("optimize_content")
    })

    it("should provide suggestions for low-quality content", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 45,
              breakdown: {
                hookStrength: 30,
                contentStructure: 40,
                engagementPotential: 35,
                dwellTime: 50,
                hashtagUsage: 0,
                authenticity: 60,
              },
              suggestions: [
                "Add a stronger opening hook",
                "Include 3-5 relevant hashtags",
                "End with a question to encourage comments",
                "Use shorter paragraphs for readability",
              ],
              predictedEngagement: "low",
            }),
          },
        ],
        usage: { input_tokens: 1400, output_tokens: 350 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(lowQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      expect(result.scores?.overall).toBeLessThan(70)
      expect(result.scores?.suggestions?.length).toBeGreaterThan(0)
      expect(result.scores?.predictedEngagement).toBe("low")
    })

    it("should check for hashtag usage", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 60,
              breakdown: {
                hookStrength: 70,
                hashtagUsage: 20,
              },
              suggestions: ["Add 3-5 relevant hashtags"],
              predictedEngagement: "medium",
            }),
          },
        ],
        usage: { input_tokens: 1300, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(lowQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      expect(result.scores?.breakdown?.hashtagUsage).toBeLessThan(50)
    })
  })

  describe("Twitter content scoring", () => {
    it("should score Twitter thread content", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 82,
              breakdown: {
                hookStrength: 85,
                retweetability: 80,
                replyPotential: 75,
                threadStructure: 90,
                hashtagUsage: 80,
                timing: 75,
              },
              suggestions: ["Consider adding a specific example in tweet 3"],
              predictedEngagement: "high",
            }),
          },
        ],
        usage: { input_tokens: 1200, output_tokens: 250 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(twitterContent, twitterTopic)
      const result = await optimizerAgent(state)

      expect(result.scores).toBeDefined()
      expect(result.scores?.overall).toBeGreaterThanOrEqual(70)
      expect(result.scores?.breakdown?.threadStructure).toBeDefined()
    })

    it("should evaluate retweetability for Twitter", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 78,
              breakdown: {
                hookStrength: 80,
                retweetability: 85,
                replyPotential: 70,
              },
              suggestions: [],
              predictedEngagement: "high",
            }),
          },
        ],
        usage: { input_tokens: 1100, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(twitterContent, twitterTopic)
      const result = await optimizerAgent(state)

      expect(result.scores?.breakdown?.retweetability).toBeDefined()
    })
  })

  describe("Error handling", () => {
    it("should require content to analyze", async () => {
      const state = createInitialState("test-user", testProfile)
      state.topic = linkedInTopic
      // No content set

      const result = await optimizerAgent(state)

      expect(result.currentStep).toBe("error")
      expect(result.metadata?.errors?.some((e) => e.includes("requires content"))).toBe(
        true
      )
    })

    it("should use fallback scoring when AI fails", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createStateWithContent(highQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      // Should still return scores (fallback)
      expect(result.scores).toBeDefined()
      expect(result.scores?.overall).toBeGreaterThan(0)

      // Should record error
      expect(result.metadata?.errors?.some((e) => e.includes("using fallback"))).toBe(
        true
      )
    })

    it("should handle missing platform content gracefully", async () => {
      const state = createStateWithContent(
        { linkedin: undefined, twitter: undefined },
        linkedInTopic
      )

      const result = await optimizerAgent(state)

      expect(result.currentStep).toBe("error")
    })
  })

  describe("Fallback scoring accuracy", () => {
    it("should detect good hooks in fallback mode", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createStateWithContent(highQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      // Fallback should recognize short, compelling hook
      expect(result.scores?.breakdown?.hookStrength).toBeGreaterThan(50)
    })

    it("should detect missing hashtags in fallback mode", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createStateWithContent(lowQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      // Fallback should detect lack of hashtags
      expect(result.scores?.breakdown?.hashtagUsage).toBeLessThanOrEqual(50)
    })

    it("should detect question in content for engagement", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createStateWithContent(highQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      // Content has a question, should have higher engagement score
      expect(result.scores?.breakdown?.engagementPotential).toBeGreaterThan(50)
    })
  })

  describe("Algorithm rules exports", () => {
    it("should export LinkedIn algorithm rules", () => {
      expect(LINKEDIN_ALGORITHM_RULES).toBeDefined()
      expect(LINKEDIN_ALGORITHM_RULES.hookStrength).toBeDefined()
      expect(LINKEDIN_ALGORITHM_RULES.engagementPotential).toBeDefined()
      expect(LINKEDIN_ALGORITHM_RULES.hashtagUsage).toBeDefined()
    })

    it("should export Twitter algorithm rules", () => {
      expect(TWITTER_ALGORITHM_RULES).toBeDefined()
      expect(TWITTER_ALGORITHM_RULES.hookStrength).toBeDefined()
      expect(TWITTER_ALGORITHM_RULES.retweetability).toBeDefined()
      expect(TWITTER_ALGORITHM_RULES.replyPotential).toBeDefined()
    })

    it("should have weights that sum to 100 for LinkedIn", () => {
      const totalWeight = Object.values(LINKEDIN_ALGORITHM_RULES).reduce(
        (sum, rule) => sum + rule.weight,
        0
      )
      expect(totalWeight).toBe(100)
    })

    it("should have weights that sum to 100 for Twitter", () => {
      const totalWeight = Object.values(TWITTER_ALGORITHM_RULES).reduce(
        (sum, rule) => sum + rule.weight,
        0
      )
      expect(totalWeight).toBe(100)
    })
  })

  describe("Token tracking", () => {
    it("should track token usage", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 75,
              breakdown: {},
              suggestions: [],
              predictedEngagement: "medium",
            }),
          },
        ],
        usage: { input_tokens: 1500, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(highQualityLinkedInContent, linkedInTopic)
      state.metadata = {
        ...state.metadata,
        tokensUsed: 2000,
        agentsInvoked: ["creator-agent"],
      }

      const result = await optimizerAgent(state)

      expect(result.metadata?.tokensUsed).toBe(3800) // 2000 + 1800 new
      expect(result.metadata?.agentsInvoked).toContain("creator-agent")
      expect(result.metadata?.agentsInvoked).toContain("optimizer-agent")
    })
  })

  describe("Platform-specific scores", () => {
    it("should include LinkedIn-specific metrics", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 80,
              breakdown: {
                hookStrength: 85,
                contentStructure: 80,
                engagementPotential: 75,
                hashtagUsage: 90,
              },
              suggestions: [],
              predictedEngagement: "high",
            }),
          },
        ],
        usage: { input_tokens: 1400, output_tokens: 250 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(highQualityLinkedInContent, linkedInTopic)
      const result = await optimizerAgent(state)

      expect(result.scores?.platformSpecific?.hookScore).toBeDefined()
      expect(result.scores?.platformSpecific?.readabilityScore).toBeDefined()
      expect(result.scores?.platformSpecific?.engagementPotential).toBeDefined()
    })

    it("should include Twitter-specific metrics", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              overallScore: 78,
              breakdown: {
                hookStrength: 80,
                retweetability: 85,
                threadStructure: 90,
                hashtagUsage: 80,
              },
              suggestions: [],
              predictedEngagement: "high",
            }),
          },
        ],
        usage: { input_tokens: 1300, output_tokens: 220 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithContent(twitterContent, twitterTopic)
      const result = await optimizerAgent(state)

      expect(result.scores?.platformSpecific?.hookScore).toBeDefined()
      expect(result.scores?.platformSpecific?.viralPotential).toBeDefined()
      expect(result.scores?.platformSpecific?.threadQuality).toBeDefined()
    })
  })
})
