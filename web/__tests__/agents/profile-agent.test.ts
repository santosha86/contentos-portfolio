/**
 * Profile Agent Unit Tests
 *
 * Tests for profile analysis and persona detection.
 */

import { ContentState, createInitialState, Profile } from "@/lib/agents/state"

// Create mock function that will be used in the mock
const mockCreate = jest.fn()

// Mock Anthropic SDK before importing profile agent
jest.mock("@anthropic-ai/sdk", () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    messages: {
      create: (...args: unknown[]) => mockCreate(...args),
    },
  })),
}))

// Import after mock is set up
import { profileAgent } from "@/lib/agents/profile-agent"

describe("Profile Agent", () => {

  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockReset()
  })

  // Test profiles for different personas
  const testProfiles: Record<string, Profile> = {
    dataScientist: {
      profession: "Senior Data Scientist",
      industry: "AI/ML",
      experience: 8,
      goals: "Build thought leadership and get speaking opportunities at ML conferences",
      bio: "ML engineer turned data leader. Building production ML systems.",
      company: "TechCorp",
    },
    founder: {
      profession: "Founder & CEO",
      industry: "SaaS",
      experience: 5,
      goals: "Build in public and grow my startup's audience",
      bio: "Building the future of productivity tools",
      product: "TaskFlow - AI task management",
    },
    careerChanger: {
      profession: "Marketing Manager",
      industry: "Digital Marketing",
      experience: 3,
      goals: "Transition to product management and find new role",
      bio: "Looking to pivot from marketing to product",
    },
    consultant: {
      profession: "Strategy Consultant",
      industry: "Management Consulting",
      experience: 12,
      goals: "Build personal brand to attract high-value clients",
      bio: "Helping Fortune 500 companies with digital transformation",
    },
  }

  describe("AI-powered persona detection", () => {
    it("should detect personal-brand persona for data scientist wanting visibility", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "personal-brand",
              confidence: 89,
              reasoning:
                "Goals focus on thought leadership and speaking opportunities, indicating a desire to build personal reputation in the ML community.",
              alternativePersonas: [
                { type: "thought-leader", confidence: 75 },
                { type: "builder", confidence: 40 },
              ],
              expertiseAreas: ["ML Systems", "Data Engineering", "Technical Leadership"],
              uniquePositioning: "Production ML expertise with leadership experience",
            }),
          },
        ],
        usage: { input_tokens: 500, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user-123", testProfiles.dataScientist)
      const result = await profileAgent(state)

      expect(result.persona).toBeDefined()
      expect(result.persona?.type).toBe("personal-brand")
      expect(result.persona?.confidence).toBe(89)
      expect(result.currentStep).toBe("detect_persona")
    })

    it("should detect builder persona for startup founder", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "builder",
              confidence: 92,
              reasoning:
                "Founder actively building a SaaS product and wants to share the journey publicly.",
              alternativePersonas: [
                { type: "personal-brand", confidence: 65 },
              ],
            }),
          },
        ],
        usage: { input_tokens: 450, output_tokens: 180 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user-456", testProfiles.founder)
      const result = await profileAgent(state)

      expect(result.persona?.type).toBe("builder")
      expect(result.persona?.confidence).toBe(92)
    })

    it("should detect career persona for career changer", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "career",
              confidence: 85,
              reasoning:
                "Explicitly seeking to transition roles and find a new position.",
              alternativePersonas: [
                { type: "personal-brand", confidence: 50 },
              ],
            }),
          },
        ],
        usage: { input_tokens: 400, output_tokens: 150 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user-789", testProfiles.careerChanger)
      const result = await profileAgent(state)

      expect(result.persona?.type).toBe("career")
      expect(result.persona?.confidence).toBe(85)
    })

    it("should detect thought-leader persona for senior consultant", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "thought-leader",
              confidence: 88,
              reasoning:
                "Senior experience consulting Fortune 500, positioned as industry authority.",
              alternativePersonas: [
                { type: "personal-brand", confidence: 70 },
              ],
            }),
          },
        ],
        usage: { input_tokens: 480, output_tokens: 190 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user-abc", testProfiles.consultant)
      const result = await profileAgent(state)

      expect(result.persona?.type).toBe("thought-leader")
    })
  })

  describe("Token tracking", () => {
    it("should track token usage in metadata", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "personal-brand",
              confidence: 80,
              reasoning: "Test reasoning",
            }),
          },
        ],
        usage: { input_tokens: 600, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user", testProfiles.dataScientist)
      const result = await profileAgent(state)

      expect(result.metadata?.tokensUsed).toBe(900)
      expect(result.metadata?.estimatedCost).toBeGreaterThan(0)
      expect(result.metadata?.agentsInvoked).toContain("profile-agent")
    })
  })

  describe("Fallback behavior", () => {
    it("should use keyword-based fallback when AI fails", async () => {
      mockCreate.mockRejectedValue(
        new Error("API rate limit exceeded")
      )

      const state = createInitialState("test-user", testProfiles.founder)
      const result = await profileAgent(state)

      // Should still return a persona (fallback)
      expect(result.persona).toBeDefined()
      expect(result.persona?.type).toBeDefined()
      // Fallback confidence should be lower
      expect(result.persona?.confidence).toBeLessThanOrEqual(70)
      // Should record the error
      expect(result.metadata?.errors?.some(e => e.includes("using fallback"))).toBe(true)
    })

    it("should detect builder from keywords in fallback mode", async () => {
      mockCreate.mockRejectedValue(
        new Error("API error")
      )

      const builderProfile: Profile = {
        profession: "Indie Hacker",
        industry: "SaaS Startup",
        experience: 2,
        goals: "Launch my MVP and build in public",
        bio: "Building a bootstrap product",
      }

      const state = createInitialState("test-user", builderProfile)
      const result = await profileAgent(state)

      expect(result.persona?.type).toBe("builder")
    })
  })

  describe("JSON extraction", () => {
    it("should handle JSON wrapped in markdown code blocks", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: `Here's my analysis:

\`\`\`json
{
  "type": "personal-brand",
  "confidence": 85,
  "reasoning": "Clear personal branding goals"
}
\`\`\`

Let me know if you need more details.`,
          },
        ],
        usage: { input_tokens: 500, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user", testProfiles.dataScientist)
      const result = await profileAgent(state)

      expect(result.persona?.type).toBe("personal-brand")
      expect(result.persona?.confidence).toBe(85)
    })

    it("should handle raw JSON without code blocks", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: `{"type": "builder", "confidence": 90, "reasoning": "Founder building product"}`,
          },
        ],
        usage: { input_tokens: 400, output_tokens: 100 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user", testProfiles.founder)
      const result = await profileAgent(state)

      expect(result.persona?.type).toBe("builder")
    })
  })

  describe("Confidence scoring", () => {
    it("should clamp confidence between 0 and 100", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              type: "personal-brand",
              confidence: 150, // Invalid: over 100
              reasoning: "Very confident",
            }),
          },
        ],
        usage: { input_tokens: 400, output_tokens: 100 },
      }

      mockCreate.mockResolvedValue(
        mockResponse
      )

      const state = createInitialState("test-user", testProfiles.dataScientist)
      const result = await profileAgent(state)

      expect(result.persona?.confidence).toBe(100)
    })
  })
})
