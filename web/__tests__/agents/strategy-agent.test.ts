/**
 * Strategy Agent Unit Tests
 *
 * Tests for content pillar generation and strategy planning.
 */

import {
  ContentState,
  createInitialState,
  Profile,
  PersonaResult,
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
import { strategyAgent } from "@/lib/agents/strategy-agent"

describe("Strategy Agent", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockReset()
  })

  // Test profiles
  const dataScientistProfile: Profile = {
    profession: "Senior Data Scientist",
    industry: "AI/ML",
    experience: 8,
    goals: "Build thought leadership and get speaking opportunities",
    bio: "ML engineer turned data leader",
    company: "TechCorp",
  }

  const dataScientistPersona: PersonaResult = {
    type: "personal-brand",
    confidence: 89,
    reasoning: "Focus on thought leadership in ML community",
  }

  const founderProfile: Profile = {
    profession: "Founder & CEO",
    industry: "SaaS",
    experience: 5,
    goals: "Build in public and grow startup audience",
    product: "TaskFlow",
  }

  const founderPersona: PersonaResult = {
    type: "builder",
    confidence: 92,
    reasoning: "Actively building SaaS product",
  }

  // Helper to create state with persona
  function createStateWithPersona(
    profile: Profile,
    persona: PersonaResult
  ): ContentState {
    const state = createInitialState("test-user-123", profile)
    return {
      ...state,
      persona,
      currentStep: "detect_persona",
    }
  }

  describe("AI-powered pillar generation", () => {
    it("should generate profession-specific pillars for data scientist", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "ML in Production",
                  description:
                    "Share lessons from deploying ML models at scale. Cover MLOps, monitoring, and real-world challenges.",
                  exampleTopics: [
                    "How we reduced model latency by 50%",
                    "The monitoring dashboard every ML team needs",
                    "Why feature stores changed our workflow",
                  ],
                  hashtags: ["#MLOps", "#MachineLearning"],
                  platform: "both",
                },
                {
                  name: "Data Leadership",
                  description:
                    "Leadership insights for growing data teams and building data culture.",
                  exampleTopics: [
                    "Hiring your first ML engineer",
                    "Building a data-driven culture",
                    "When to build vs buy ML solutions",
                  ],
                  hashtags: ["#DataLeadership", "#TeamBuilding"],
                  platform: "linkedin",
                },
                {
                  name: "Technical Deep Dives",
                  description:
                    "Technical breakdowns of ML concepts for practitioners.",
                  exampleTopics: [
                    "How transformers really work (simplified)",
                    "The case for/against AutoML",
                    "Debugging production ML pipelines",
                  ],
                  hashtags: ["#ML", "#AI"],
                  platform: "both",
                },
                {
                  name: "Career Insights",
                  description:
                    "Guidance for data scientists navigating their careers.",
                  exampleTopics: [
                    "From IC to manager: what changes",
                    "Skills that got me promoted",
                    "The ML interview process decoded",
                  ],
                  hashtags: ["#DataScience", "#CareerAdvice"],
                  platform: "linkedin",
                },
              ],
              postingCadence: {
                linkedin: 3,
                twitter: 5,
                recommendation: "Focus on LinkedIn for thought leadership",
              },
              contentMix: {
                educational: 45,
                personal: 25,
                promotional: 15,
                engagement: 15,
              },
            }),
          },
        ],
        usage: { input_tokens: 800, output_tokens: 600 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      const result = await strategyAgent(state)

      expect(result.pillars).toBeDefined()
      expect(result.pillars?.length).toBe(4)
      expect(result.currentStep).toBe("generate_pillars")

      // Check pillar specificity
      const pillarNames = result.pillars?.map((p) => p.name)
      expect(pillarNames).toContain("ML in Production")
      expect(pillarNames).toContain("Data Leadership")

      // Check all pillars have required fields
      result.pillars?.forEach((pillar) => {
        expect(pillar.id).toBeDefined()
        expect(pillar.name).toBeDefined()
        expect(pillar.description).toBeDefined()
        expect(pillar.exampleTopics.length).toBeGreaterThan(0)
        expect(pillar.aiGenerated).toBe(true)
      })
    })

    it("should generate builder-focused pillars for founder", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "Building TaskFlow",
                  description: "Behind-the-scenes of building the product.",
                  exampleTopics: [
                    "This week's feature release",
                    "User feedback that shaped v2",
                    "The bug that taught me patience",
                  ],
                  hashtags: ["#buildinpublic"],
                  platform: "twitter",
                },
                {
                  name: "Startup Metrics",
                  description: "Transparent sharing of startup numbers.",
                  exampleTopics: [
                    "Month 3 revenue update",
                    "Churn analysis and what we learned",
                    "CAC vs LTV: our numbers",
                  ],
                  hashtags: ["#startup", "#metrics"],
                  platform: "twitter",
                },
                {
                  name: "Founder Lessons",
                  description: "Hard-won lessons from the founder journey.",
                  exampleTopics: [
                    "Why I almost gave up (and didn't)",
                    "The pivot that saved us",
                    "Hiring mistake #1",
                  ],
                  hashtags: ["#founderlife"],
                  platform: "both",
                },
                {
                  name: "Productivity Insights",
                  description:
                    "Expert insights on productivity (our product domain).",
                  exampleTopics: [
                    "The system behind my daily routine",
                    "Tools I can't live without",
                    "Why most todo apps fail",
                  ],
                  hashtags: ["#productivity"],
                  platform: "both",
                },
              ],
              postingCadence: {
                linkedin: 2,
                twitter: 7,
                recommendation: "Twitter for build in public, LinkedIn for credibility",
              },
            }),
          },
        ],
        usage: { input_tokens: 750, output_tokens: 550 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createStateWithPersona(founderProfile, founderPersona)
      const result = await strategyAgent(state)

      expect(result.pillars?.length).toBe(4)

      // Builder pillars should include build-in-public elements
      const pillarNames = result.pillars?.map((p) => p.name)
      expect(pillarNames).toContain("Building TaskFlow")
      expect(pillarNames).toContain("Startup Metrics")
    })
  })

  describe("Error handling", () => {
    it("should require persona before generating pillars", async () => {
      const state = createInitialState("test-user", dataScientistProfile)
      // No persona set

      const result = await strategyAgent(state)

      expect(result.currentStep).toBe("error")
      expect(result.metadata?.errors?.some(e => e.includes("requires persona"))).toBe(true)
    })

    it("should use fallback pillars when AI fails", async () => {
      mockCreate.mockRejectedValue(
        new Error("API error")
      )

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      const result = await strategyAgent(state)

      // Should still return pillars (fallback)
      expect(result.pillars).toBeDefined()
      expect(result.pillars?.length).toBeGreaterThan(0)

      // Fallback pillars should be marked as not AI-generated
      expect(result.pillars?.[0].aiGenerated).toBe(false)

      // Should record error
      expect(result.metadata?.errors?.some(e => e.includes("using fallback"))).toBe(true)
    })
  })

  describe("Token tracking", () => {
    it("should accumulate tokens from previous agents", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "Test Pillar",
                  description: "Test description",
                  exampleTopics: ["Topic 1"],
                  platform: "both",
                },
              ],
            }),
          },
        ],
        usage: { input_tokens: 500, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      // Simulate previous agent having used tokens
      state.metadata = {
        ...state.metadata!,
        tokensUsed: 700,
        estimatedCost: 0.005,
        agentsInvoked: ["profile-agent"],
      }

      const result = await strategyAgent(state)

      expect(result.metadata?.tokensUsed).toBe(1500) // 700 + 800 new
      expect(result.metadata?.agentsInvoked).toContain("profile-agent")
      expect(result.metadata?.agentsInvoked).toContain("strategy-agent")
    })
  })

  describe("Fallback pillar quality", () => {
    it("should generate appropriate fallback pillars for personal-brand", async () => {
      mockCreate.mockRejectedValue(
        new Error("API error")
      )

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      const result = await strategyAgent(state)

      expect(result.pillars?.length).toBeGreaterThanOrEqual(3)

      // Personal brand fallback should include expertise showcase
      const pillarNames = result.pillars?.map((p) => p.name)
      expect(pillarNames).toContain("Expertise Showcase")
    })

    it("should generate appropriate fallback pillars for builder", async () => {
      mockCreate.mockRejectedValue(
        new Error("API error")
      )

      const state = createStateWithPersona(founderProfile, founderPersona)
      const result = await strategyAgent(state)

      // Builder fallback should include building journey
      const pillarNames = result.pillars?.map((p) => p.name)
      expect(pillarNames).toContain("Building Journey")
    })
  })

  describe("Platform Strategy Support", () => {
    it("should generate platform-specific pillars for 'different' strategy", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "LinkedIn Leadership",
                  description: "Professional insights for LinkedIn",
                  exampleTopics: ["Career advice", "Industry analysis"],
                  hashtags: ["#leadership"],
                  platform: "linkedin",
                },
                {
                  name: "Twitter Tech Talk",
                  description: "Quick tech insights for Twitter",
                  exampleTopics: ["Code tips", "Tool reviews"],
                  hashtags: ["#tech"],
                  platform: "twitter",
                },
              ],
              postingCadence: {
                linkedin: 5,
                twitter: 10,
                recommendation: "Platform-optimized cadence",
              },
            }),
          },
        ],
        usage: { input_tokens: 500, output_tokens: 400 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      // Set platform strategy to "different"
      state.platformStrategy = "different"

      const result = await strategyAgent(state)

      expect(result.pillars).toBeDefined()

      // Check that pillars have specific platforms
      const linkedinPillars = result.pillars?.filter(p => p.platform === "linkedin")
      const twitterPillars = result.pillars?.filter(p => p.platform === "twitter")

      expect(linkedinPillars?.length).toBeGreaterThan(0)
      expect(twitterPillars?.length).toBeGreaterThan(0)
    })

    it("should generate 'both' platform pillars for 'same' strategy", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "Unified Pillar",
                  description: "Works on both platforms",
                  exampleTopics: ["Topic 1", "Topic 2"],
                  hashtags: ["#content"],
                  platform: "both",
                },
              ],
              postingCadence: {
                linkedin: 3,
                twitter: 5,
                recommendation: "Standard cadence",
              },
            }),
          },
        ],
        usage: { input_tokens: 400, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      // Set platform strategy to "same" (default)
      state.platformStrategy = "same"

      const result = await strategyAgent(state)

      expect(result.pillars).toBeDefined()
      expect(result.pillars?.[0].platform).toBe("both")
    })

    it("should use fallback pillars with 'both' platform for 'same' strategy", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      state.platformStrategy = "same"

      const result = await strategyAgent(state)

      expect(result.pillars).toBeDefined()

      // All fallback pillars should have "both" platform
      result.pillars?.forEach(pillar => {
        expect(pillar.platform).toBe("both")
      })
    })

    it("should use fallback pillars with specific platforms for 'different' strategy", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      state.platformStrategy = "different"

      const result = await strategyAgent(state)

      expect(result.pillars).toBeDefined()

      // Fallback pillars should have alternating platforms
      const linkedinPillars = result.pillars?.filter(p => p.platform === "linkedin")
      const twitterPillars = result.pillars?.filter(p => p.platform === "twitter")

      // Should have a mix of both platforms
      expect(linkedinPillars?.length).toBeGreaterThan(0)
      expect(twitterPillars?.length).toBeGreaterThan(0)
    })

    it("should default to 'same' strategy when platformStrategy is undefined", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "Default Pillar",
                  description: "Test pillar",
                  exampleTopics: ["Topic"],
                  platform: "both",
                },
              ],
            }),
          },
        ],
        usage: { input_tokens: 300, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      // Don't set platformStrategy - should default to "same"

      const result = await strategyAgent(state)

      expect(result.pillars).toBeDefined()
      expect(result.currentStep).toBe("generate_pillars")
    })
  })

  describe("Pillar structure validation", () => {
    it("should generate valid pillar IDs (UUIDs)", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "Test",
                  description: "Test",
                  exampleTopics: ["Topic"],
                  platform: "both",
                },
              ],
            }),
          },
        ],
        usage: { input_tokens: 400, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      const result = await strategyAgent(state)

      expect(result.pillars?.[0].id).toMatch(/^test-uuid-/)
    })

    it("should set aiGenerated to true for AI-created pillars", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pillars: [
                {
                  name: "AI Generated Pillar",
                  description: "Created by AI",
                  exampleTopics: ["Topic 1", "Topic 2"],
                  hashtags: ["#test"],
                  platform: "linkedin",
                },
              ],
            }),
          },
        ],
        usage: { input_tokens: 400, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createStateWithPersona(
        dataScientistProfile,
        dataScientistPersona
      )
      const result = await strategyAgent(state)

      expect(result.pillars?.[0].aiGenerated).toBe(true)
    })
  })
})
