/**
 * Voice Agent Unit Tests
 *
 * Tests for voice signature extraction and learning.
 */

import {
  ContentState,
  createInitialState,
  Profile,
  PersonaResult,
  PersonaType,
} from "@/lib/agents/state"

// Create mock function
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
  voiceAgent,
  quickVoiceAnalysis,
  TONE_OPTIONS,
  STYLE_OPTIONS,
} from "@/lib/agents/voice-agent"

describe("Voice Agent", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockReset()
  })

  const testProfile: Profile = {
    profession: "Marketing Director",
    industry: "Technology",
    experience: 10,
    goals: "Build thought leadership",
    bio: "Passionate about growth marketing",
  }

  const testPersona: PersonaResult = {
    type: "thought-leader" as PersonaType,
    confidence: 88,
    reasoning: "Senior professional with leadership focus",
  }

  const writingSamples = [
    `Here's what I learned after 10 years in marketing:

1. Data beats intuition (most of the time)
2. Listen more than you talk
3. Test everything, assume nothing

The best marketers I know are humble learners.`,
    `Controversial take: Most marketing automation is a waste of money.

Here's why: If your messaging doesn't resonate, automating it just means you'll annoy more people faster.

Fix the foundation first.`,
  ]

  // Helper to create state
  function createTestState(): ContentState {
    const state = createInitialState("test-user-123", testProfile)
    return {
      ...state,
      persona: testPersona,
      currentStep: "detect_persona",
    }
  }

  describe("Voice analysis with AI", () => {
    it("should extract voice signature from writing samples", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tone: "authoritative",
              style: "data-driven",
              patterns: ["listicle structure", "direct statements"],
              vocabulary: ["data", "learn", "test"],
              avoidWords: ["just", "honestly", "literally"],
              emojiUsage: "none",
              sentenceLength: "varied",
              vocabularyLevel: "moderate",
              sentenceStructure: "varied",
              signaturePhrases: ["Here's what I learned", "Here's why"],
              analysisNotes: "Clear, direct communication style",
            }),
          },
        ],
        usage: { input_tokens: 1000, output_tokens: 400 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createTestState()
      const result = await voiceAgent(state, writingSamples)

      expect(result.voiceSignature).toBeDefined()
      expect(result.voiceSignature?.tone).toBe("authoritative")
      expect(result.voiceSignature?.style).toBe("data-driven")
      expect(result.voiceSignature?.emojiUsage).toBe("none")
      expect(result.currentStep).toBe("learn_voice")
    })

    it("should extract patterns and vocabulary", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tone: "conversational",
              style: "storytelling",
              patterns: ["story arc", "lesson reveal"],
              vocabulary: ["marketing", "growth", "learn"],
              avoidWords: [],
              emojiUsage: "minimal",
              sentenceLength: "medium",
              vocabularyLevel: "moderate",
              sentenceStructure: "compound",
              signaturePhrases: ["Let me share", "Here's the thing"],
            }),
          },
        ],
        usage: { input_tokens: 900, output_tokens: 350 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createTestState()
      const result = await voiceAgent(state, writingSamples)

      expect(result.voiceSignature?.patterns?.length).toBeGreaterThan(0)
      expect(result.voiceSignature?.vocabulary?.length).toBeGreaterThan(0)
      expect(result.voiceSignature?.signaturePhrases?.length).toBeGreaterThan(0)
    })
  })

  describe("Default voice generation", () => {
    it("should return default voice when no samples provided", async () => {
      const state = createTestState()
      const result = await voiceAgent(state, [])

      expect(result.voiceSignature).toBeDefined()
      expect(result.voiceSignature?.tone).toBeDefined()
      expect(result.voiceSignature?.style).toBeDefined()
      expect(result.metadata?.errors?.some((e) => e.includes("No writing samples"))).toBe(
        true
      )
    })

    it("should use thought-leader defaults for thought-leader persona", async () => {
      const state = createTestState()
      state.persona = { type: "thought-leader" as PersonaType, confidence: 90, reasoning: "test" }
      const result = await voiceAgent(state, [])

      expect(result.voiceSignature?.tone).toBe("authoritative")
      expect(result.voiceSignature?.style).toBe("thought-provoking")
      expect(result.voiceSignature?.emojiUsage).toBe("minimal")
    })

    it("should use builder defaults for builder persona", async () => {
      const state = createTestState()
      state.persona = { type: "builder" as PersonaType, confidence: 90, reasoning: "test" }
      const result = await voiceAgent(state, [])

      expect(result.voiceSignature?.tone).toBe("conversational")
      expect(result.voiceSignature?.style).toBe("storytelling")
      expect(result.voiceSignature?.emojiUsage).toBe("moderate")
    })

    it("should use career defaults for career persona", async () => {
      const state = createTestState()
      state.persona = { type: "career" as PersonaType, confidence: 90, reasoning: "test" }
      const result = await voiceAgent(state, [])

      expect(result.voiceSignature?.tone).toBe("professional")
      expect(result.voiceSignature?.style).toBe("educational")
    })

    it("should adjust vocabulary level for experienced users", async () => {
      const experiencedProfile = { ...testProfile, experience: 15 }
      const state = createInitialState("test-user", experiencedProfile)
      state.persona = { type: "personal-brand" as PersonaType, confidence: 85, reasoning: "test" }

      const result = await voiceAgent(state, [])

      expect(result.voiceSignature?.vocabularyLevel).toBe("technical")
    })
  })

  describe("Error handling", () => {
    it("should use fallback when AI fails", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const state = createTestState()
      const result = await voiceAgent(state, writingSamples)

      expect(result.voiceSignature).toBeDefined()
      expect(result.metadata?.errors?.some((e) => e.includes("using fallback"))).toBe(
        true
      )
    })

    it("should validate tone to known options", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tone: "unknown_tone",
              style: "data-driven",
              emojiUsage: "minimal",
            }),
          },
        ],
        usage: { input_tokens: 800, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createTestState()
      const result = await voiceAgent(state, writingSamples)

      // Should fall back to "professional" for unknown tone
      expect(result.voiceSignature?.tone).toBe("professional")
    })

    it("should validate style to known options", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tone: "conversational",
              style: "unknown_style",
              emojiUsage: "minimal",
            }),
          },
        ],
        usage: { input_tokens: 800, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createTestState()
      const result = await voiceAgent(state, writingSamples)

      // Should fall back to "personal" for unknown style
      expect(result.voiceSignature?.style).toBe("personal")
    })
  })

  describe("Token tracking", () => {
    it("should accumulate tokens from previous agents", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tone: "professional",
              style: "educational",
              emojiUsage: "minimal",
            }),
          },
        ],
        usage: { input_tokens: 1000, output_tokens: 300 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const state = createTestState()
      state.metadata = {
        ...state.metadata,
        tokensUsed: 1500,
        agentsInvoked: ["profile-agent", "strategy-agent"],
      }

      const result = await voiceAgent(state, writingSamples)

      expect(result.metadata?.tokensUsed).toBe(2800) // 1500 + 1300 new
      expect(result.metadata?.agentsInvoked).toContain("voice-agent")
    })
  })

  describe("quickVoiceAnalysis", () => {
    it("should analyze a single sample quickly", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              tone: "conversational",
              style: "storytelling",
              suggestions: ["Add more specific examples", "Use shorter sentences"],
            }),
          },
        ],
        usage: { input_tokens: 300, output_tokens: 100 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const result = await quickVoiceAnalysis("Test writing sample")

      expect(result.tone).toBe("conversational")
      expect(result.style).toBe("storytelling")
      expect(result.suggestions.length).toBeGreaterThan(0)
    })

    it("should return defaults on error", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const result = await quickVoiceAnalysis("Test writing sample")

      expect(result.tone).toBe("professional")
      expect(result.style).toBe("personal")
      expect(result.suggestions.length).toBeGreaterThan(0)
    })
  })

  describe("Exported constants", () => {
    it("should export TONE_OPTIONS", () => {
      expect(TONE_OPTIONS).toBeDefined()
      expect(TONE_OPTIONS.length).toBeGreaterThan(5)
      expect(TONE_OPTIONS).toContain("professional")
      expect(TONE_OPTIONS).toContain("conversational")
    })

    it("should export STYLE_OPTIONS", () => {
      expect(STYLE_OPTIONS).toBeDefined()
      expect(STYLE_OPTIONS.length).toBeGreaterThan(5)
      expect(STYLE_OPTIONS).toContain("storytelling")
      expect(STYLE_OPTIONS).toContain("data-driven")
    })
  })
})
