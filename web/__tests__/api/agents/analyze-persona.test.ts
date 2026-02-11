/**
 * AI Persona Analysis API Tests
 *
 * Tests for POST /api/agents/analyze-persona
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

// Mock profile agent
const mockProfileAgent = jest.fn()
jest.mock("@/lib/agents/profile-agent", () => ({
  profileAgent: (...args: unknown[]) => mockProfileAgent(...args),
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
import { POST } from "@/app/api/agents/analyze-persona/route"

describe("POST /api/agents/analyze-persona", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  const validProfile = {
    profession: "Data Scientist",
    industry: "AI/ML",
    experience: 8,
    goals: "Build thought leadership",
    bio: "ML engineer turned data leader",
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
    return new MockNextRequest("http://localhost:3000/api/agents/analyze-persona", {
      method: "POST",
      body: JSON.stringify(body),
    })
  }

  describe("Authentication", () => {
    it("should return 401 if not authenticated", async () => {
      mockGetCurrentUser.mockResolvedValue(null)

      const request = createRequest({ profile: validProfile })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(401)
      const data = await response.json()
      expect(data.error).toBe("Unauthorized")
    })
  })

  describe("Validation", () => {
    it("should return 400 if profession is missing", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)

      const request = createRequest({
        profile: { ...validProfile, profession: undefined },
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain("profession")
    })

    it("should return 400 if industry is missing", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)

      const request = createRequest({
        profile: { ...validProfile, industry: undefined },
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain("industry")
    })

    it("should return 400 if goals is missing", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)

      const request = createRequest({
        profile: { ...validProfile, goals: undefined },
      })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(400)
      const data = await response.json()
      expect(data.error).toContain("goals")
    })
  })

  describe("Successful analysis", () => {
    it("should return persona analysis on success", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockProfileAgent.mockResolvedValue({
        persona: {
          type: "personal-brand",
          confidence: 85,
          reasoning: "Focus on thought leadership in ML",
        },
        currentStep: "detect_persona",
        metadata: {
          tokensUsed: 700,
          estimatedCost: 0.005,
          agentsInvoked: ["profile-agent"],
          errors: [],
        },
      })

      const request = createRequest({ profile: validProfile })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.persona).toBeDefined()
      expect(data.persona.type).toBe("personal-brand")
      expect(data.persona.confidence).toBe(85)
      expect(data.metadata.tokensUsed).toBe(700)
    })

    it("should pass profile to profile agent", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockProfileAgent.mockResolvedValue({
        persona: { type: "builder", confidence: 90, reasoning: "test" },
        currentStep: "detect_persona",
        metadata: {},
      })

      const request = createRequest({ profile: validProfile })
      await POST(request as unknown as Parameters<typeof POST>[0])

      expect(mockProfileAgent).toHaveBeenCalledTimes(1)
      const callArg = mockProfileAgent.mock.calls[0][0]
      expect(callArg.profile.profession).toBe("Data Scientist")
      expect(callArg.userId).toBe("user-123")
    })
  })

  describe("Error handling", () => {
    it("should return 500 if agent returns error step", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockProfileAgent.mockResolvedValue({
        currentStep: "error",
        metadata: {
          errors: ["Analysis failed due to API error"],
        },
      })

      const request = createRequest({ profile: validProfile })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(500)
      const data = await response.json()
      expect(data.error).toBe("Persona analysis failed")
      expect(data.details).toContain("Analysis failed due to API error")
    })

    it("should return 500 on unexpected error", async () => {
      mockGetCurrentUser.mockResolvedValue(mockSession)
      mockProfileAgent.mockRejectedValue(new Error("Unexpected error"))

      const request = createRequest({ profile: validProfile })
      const response = await POST(request as unknown as Parameters<typeof POST>[0])

      expect(response.status).toBe(500)
      const data = await response.json()
      expect(data.error).toBe("Internal server error")
    })
  })
})
