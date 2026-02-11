/**
 * A/B Variant Generator API Tests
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

// Mock Anthropic SDK
jest.mock("@anthropic-ai/sdk", () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn().mockResolvedValue({
        content: [
          {
            type: "text",
            text: JSON.stringify({
              variants: [
                {
                  content: "Variant 1 content here. A different hook that catches attention.",
                  hook: "Did you know that 80% of founders miss this?",
                  variationType: "hook",
                  description: "Question-led hook targeting curiosity",
                  hashtags: ["#Startup", "#Founder"],
                },
                {
                  content: "Variant 2 content here. A more conversational tone.",
                  hook: "Let me share something I learned the hard way...",
                  variationType: "tone",
                  description: "More personal and conversational approach",
                  hashtags: ["#Lessons", "#Growth"],
                },
              ],
            }),
          },
        ],
        usage: {
          input_tokens: 500,
          output_tokens: 300,
        },
      }),
    },
  })),
}))

// Mock rate limiting
const mockCheckRateLimit = jest.fn().mockReturnValue({ allowed: true })
const mockRecordAICall = jest.fn()
const mockEstimateCost = jest.fn().mockReturnValue(0.01)

jest.mock("@/lib/ai-rate-limit", () => ({
  checkRateLimit: () => mockCheckRateLimit(),
  recordAICall: (...args: unknown[]) => mockRecordAICall(...args),
  estimateCost: (...args: unknown[]) => mockEstimateCost(...args),
}))

// Import after mocks
import { POST } from "@/app/api/agents/generate-variants/route"

describe("Generate Variants API", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCheckRateLimit.mockReturnValue({ allowed: true })
  })

  function createRequest(body: object): MockNextRequest {
    return new MockNextRequest("http://localhost:3000/api/agents/generate-variants", {
      method: "POST",
      body: JSON.stringify(body),
    })
  }

  describe("POST /api/agents/generate-variants", () => {
    it("returns 400 for missing content", async () => {
      const request = createRequest({ platform: "linkedin" })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain("Content must be at least")
    })

    it("returns 400 for content too short", async () => {
      const request = createRequest({ content: "Too short", platform: "linkedin" })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
    })

    it("returns 400 for invalid platform", async () => {
      const request = createRequest({
        content: "This is a long enough content for testing the API endpoint with sufficient characters to pass validation.",
        platform: "facebook",
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toContain("Platform must be")
    })

    it("successfully generates variants for LinkedIn", async () => {
      const request = createRequest({
        content: "This is my original LinkedIn post about building products. It contains insights about startup life and lessons learned from my journey as a founder.",
        platform: "linkedin",
        variantCount: 2,
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.variants).toHaveLength(2)
      expect(data.variants[0]).toHaveProperty("content")
      expect(data.variants[0]).toHaveProperty("hook")
      expect(data.variants[0]).toHaveProperty("variationType")
      expect(data.variants[0]).toHaveProperty("description")
    })

    it("successfully generates variants for Twitter", async () => {
      const request = createRequest({
        content: "This is my original tweet about building in public. Here's what I learned this week from my startup journey.",
        platform: "twitter",
        variantCount: 2,
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.metadata.platform).toBe("twitter")
    })

    it("includes metadata in response", async () => {
      const request = createRequest({
        content: "This is a long enough test content for generating variants. It needs to pass the minimum character validation.",
        platform: "linkedin",
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(data.metadata).toBeDefined()
      expect(data.metadata.platform).toBe("linkedin")
      expect(data.metadata.tokensUsed).toBeDefined()
      expect(data.metadata.estimatedCost).toBeDefined()
      expect(data.metadata.generatedAt).toBeDefined()
    })

    it("records AI call for rate limiting", async () => {
      const request = createRequest({
        content: "This is a long enough test content for generating variants. It needs to pass the minimum character validation.",
        platform: "linkedin",
        userId: "user-123",
      })

      await POST(request as unknown as Parameters<typeof POST>[0])

      expect(mockRecordAICall).toHaveBeenCalledWith("user-123", expect.any(Number), expect.any(Number))
    })

    it("returns 429 when rate limited", async () => {
      mockCheckRateLimit.mockReturnValue({
        allowed: false,
        reason: "Rate limit exceeded",
        retryAfter: 60,
      })

      const request = createRequest({
        content: "This is a long enough test content for generating variants. It needs to pass the minimum character validation.",
        platform: "linkedin",
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(429)
      expect(data.success).toBe(false)
      expect(data.retryAfter).toBe(60)
    })

    it("defaults to 2 variants when not specified", async () => {
      const request = createRequest({
        content: "This is a long enough test content for generating variants. It needs to pass the minimum character validation.",
        platform: "linkedin",
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.variants.length).toBe(2)
    })

    it("returns original content in response", async () => {
      const originalContent = "This is my original content that should be included in the response for reference and comparison."

      const request = createRequest({
        content: originalContent,
        platform: "linkedin",
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(data.originalContent).toBe(originalContent)
    })

    it("assigns unique IDs to each variant", async () => {
      const request = createRequest({
        content: "This is a long enough test content for generating variants. It needs to pass the minimum character validation.",
        platform: "linkedin",
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(data.variants[0].id).toBe("variant-1")
      expect(data.variants[1].id).toBe("variant-2")
    })
  })
})
