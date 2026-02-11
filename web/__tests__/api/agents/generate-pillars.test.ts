/**
 * AI Pillar Generation API Tests
 *
 * Tests for POST /api/agents/generate-pillars
 */

import { MockNextRequest, MockNextResponse } from "../../helpers/next-server-mock"

// Mock next/server before importing route handlers
jest.mock("next/server", () => ({
  NextRequest: jest.fn().mockImplementation((url: string, init?: unknown) => {
    return new MockNextRequest(url, init as { method?: string; body?: string })
  }),
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => MockNextResponse.json(data, init),
  },
}))

// Mock session
const mockGetCurrentUser = jest.fn()
jest.mock("@/lib/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}))

// Mock strategy agent
const mockStrategyAgent = jest.fn()
jest.mock("@/lib/agents/strategy-agent", () => ({
  strategyAgent: (...args: unknown[]) => mockStrategyAgent(...args),
}))

// Mock state
jest.mock("@/lib/agents/state", () => ({
  createInitialState: jest.fn((userId, profile) => ({
    userId,
    profile,
    currentStep: "analyze_profile",
    metadata: {
      startedAt: new Date().toISOString(),
      agentsInvoked: [],
      tokensUsed: 0,
      estimatedCost: 0,
      errors: [],
    },
  })),
}))

// Import after mocks
import { POST } from "@/app/api/agents/generate-pillars/route"

describe("POST /api/agents/generate-pillars", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  const validProfile = {
    profession: "Data Scientist",
    industry: "AI/ML",
    experience: 8,
    goals: "Build thought leadership",
  }

  const validPersona = {
    type: "personal-brand",
    confidence: 85,
    reasoning: "Focus on personal branding",
  }

  const mockSession = {
    user: {
      userId: "user-123",
      email: "test@example.com",
      name: "Test User",
      role: "user",
      persona: null,
      onboardingStep: "profile",
      onboardingCompleted: false,
      emailVerified: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    },
    profile: null,
  }

  function createRequest(body: object): MockNextRequest {
    return new MockNextRequest("http://localhost:3000/api/agents/generate-pillars", {
      method: "POST",
      body: JSON.stringify(body),
    })
  }

  describe("Authentication", () => {
    it("should return 401 if not authenticated", async () => {
      mockGetCurrentUser.mockResolvedValue(null)

      const request = createRequest({ profile: validProfile, persona: validPersona })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(401)
      const data = await response.json()
      expect(data.error).toBe("Unauthorized")
    })
  })

  describe("Validation", () => {
    it("should return 400 if profile is incomplete", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)

      const request = createRequest({
        profile: { profession: "Test" }, // Missing industry and goals
        persona: validPersona,
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain("profile")
    })

    it("should return 400 if persona type is missing", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)

      const request = createRequest({
        profile: validProfile,
        persona: { confidence: 85, reasoning: "test" }, // Missing type
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain("persona")
    })

    it("should return 400 if persona confidence is missing", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)

      const request = createRequest({
        profile: validProfile,
        persona: { type: "builder", reasoning: "test" }, // Missing confidence
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain("persona")
    })
  })

  describe("Successful generation", () => {
    it("should return generated pillars on success", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockResolvedValue({
        pillars: [
          {
            id: "pillar-1",
            name: "ML in Production",
            description: "Share ML deployment insights",
            exampleTopics: ["Model monitoring", "MLOps"],
            aiGenerated: true,
            platform: "both" as const,
          },
          {
            id: "pillar-2",
            name: "Data Leadership",
            description: "Leadership insights for data teams",
            exampleTopics: ["Team building", "Hiring"],
            aiGenerated: true,
            platform: "linkedin" as const,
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
        currentStep: "generate_pillars",
        metadata: {
          tokensUsed: 1200,
          estimatedCost: 0.008,
          agentsInvoked: ["strategy-agent"],
          errors: [],
        },
      })

      const request = createRequest({ profile: validProfile, persona: validPersona })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.pillars).toBeDefined()
      expect(data.pillars.length).toBe(2)
      expect(data.pillars[0].name).toBe("ML in Production")
      expect(data.postingCadence).toBeDefined()
      expect(data.postingCadence.linkedin).toBe(3)
      expect(data.contentMix).toBeDefined()
      expect(data.metadata.tokensUsed).toBe(1200)
    })

    it("should set persona and currentStep on state", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockResolvedValue({
        pillars: [],
        currentStep: "generate_pillars",
        metadata: {},
      })

      const request = createRequest({ profile: validProfile, persona: validPersona })
      await POST(request as unknown as Parameters<typeof POST>[0])

      expect(mockStrategyAgent).toHaveBeenCalledTimes(1)
      const callArg = mockStrategyAgent.mock.calls[0][0]
      expect(callArg.persona).toEqual(validPersona)
      expect(callArg.currentStep).toBe("detect_persona")
    })
  })

  describe("Error handling", () => {
    it("should return 500 if agent returns error step", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockResolvedValue({
        currentStep: "error",
        metadata: {
          errors: ["Pillar generation failed"],
        },
      })

      const request = createRequest({ profile: validProfile, persona: validPersona })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(500)
      const data = await response.json()
      expect(data.error).toBe("Pillar generation failed")
      expect(data.details).toContain("Pillar generation failed")
    })

    it("should return 500 on unexpected error", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockRejectedValue(new Error("Unexpected error"))

      const request = createRequest({ profile: validProfile, persona: validPersona })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(500)
      const data = await response.json()
      expect(data.error).toBe("Internal server error")
    })
  })

  describe("Different personas", () => {
    it("should work with builder persona", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockResolvedValue({
        pillars: [{ id: "1", name: "Building Journey", aiGenerated: true }],
        currentStep: "generate_pillars",
        metadata: {},
      })

      const request = createRequest({
        profile: validProfile,
        persona: { type: "builder", confidence: 90, reasoning: "Founder" },
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(200)
    })

    it("should work with thought-leader persona", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockResolvedValue({
        pillars: [{ id: "1", name: "Industry Insights", aiGenerated: true }],
        currentStep: "generate_pillars",
        metadata: {},
      })

      const request = createRequest({
        profile: validProfile,
        persona: { type: "thought-leader", confidence: 88, reasoning: "Expert" },
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(200)
    })

    it("should work with career persona", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockStrategyAgent.mockResolvedValue({
        pillars: [{ id: "1", name: "Career Growth", aiGenerated: true }],
        currentStep: "generate_pillars",
        metadata: {},
      })

      const request = createRequest({
        profile: validProfile,
        persona: { type: "career", confidence: 85, reasoning: "Job seeker" },
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(200)
    })
  })
})
