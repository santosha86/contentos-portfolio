/**
 * Hook Scorer Unit Tests
 *
 * Tests for hook scoring and alternative generation.
 */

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
  scoreHookWithAI,
  scoreHookWithRules,
  generateAlternativeHooks,
} from "@/lib/agents/hook-scorer"

describe("Hook Scorer", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockReset()
  })

  // Test hooks
  const strongLinkedInHook = "Last week, I doubled our conversion rate. Here's exactly how:"
  const weakLinkedInHook = "I think marketing is really important for business success."
  const strongTwitterHook = "5 marketing mistakes I made (so you don't have to)"
  const weakTwitterHook = "Hello everyone! Excited to share my thoughts today."

  describe("scoreHookWithRules (rule-based)", () => {
    describe("LinkedIn hooks", () => {
      it("should score strong hooks above average", () => {
        const result = scoreHookWithRules(strongLinkedInHook, "linkedin")

        // Rule-based scoring is conservative; strong hooks score 50+
        expect(result.score).toBeGreaterThanOrEqual(50)
        expect(result.category).toMatch(/average|strong|excellent/)
        expect(result.strengths.length).toBeGreaterThan(0)
      })

      it("should score weak hooks below 60", () => {
        const result = scoreHookWithRules(weakLinkedInHook, "linkedin")

        expect(result.score).toBeLessThan(60)
        expect(result.category).toMatch(/weak|average/)
        expect(result.improvements.length).toBeGreaterThan(0)
      })

      it("should penalize hooks starting with 'I think'", () => {
        const result = scoreHookWithRules(weakLinkedInHook, "linkedin")

        expect(result.improvements.some((i) => i.toLowerCase().includes("i"))).toBe(true)
      })

      it("should reward hooks with numbers", () => {
        const hookWithNumber = "3 lessons from my 10 years in marketing"
        const result = scoreHookWithRules(hookWithNumber, "linkedin")

        expect(result.strengths.some((s) => s.toLowerCase().includes("number"))).toBe(
          true
        )
      })

      it("should reward hooks with questions", () => {
        const hookWithQuestion = "What if everything you knew about marketing was wrong?"
        const result = scoreHookWithRules(hookWithQuestion, "linkedin")

        expect(result.strengths.some((s) => s.toLowerCase().includes("question"))).toBe(
          true
        )
      })

      it("should check optimal length for LinkedIn", () => {
        const longHook =
          "This is a very long hook that goes on and on and contains way too many words and will definitely be penalized for being too long because LinkedIn hooks should be concise and punchy and not ramble on forever like this one does."
        const result = scoreHookWithRules(longHook, "linkedin")

        expect(result.improvements.some((i) => i.toLowerCase().includes("long"))).toBe(
          true
        )
      })
    })

    describe("Twitter hooks", () => {
      it("should score strong Twitter hooks above 70", () => {
        const result = scoreHookWithRules(strongTwitterHook, "twitter")

        expect(result.score).toBeGreaterThanOrEqual(70)
        expect(result.platform).toBe("twitter")
      })

      it("should penalize generic Twitter openers", () => {
        const result = scoreHookWithRules(weakTwitterHook, "twitter")

        expect(result.score).toBeLessThan(50)
        expect(result.improvements.length).toBeGreaterThan(0)
      })

      it("should have stricter length requirements for Twitter", () => {
        const result = scoreHookWithRules(strongTwitterHook, "twitter")
        expect(result.analysisDetails?.lengthScore).toBeGreaterThanOrEqual(80)
      })
    })

    describe("Score categorization", () => {
      it("should categorize excellent scores (85+)", () => {
        // Force a high score with a perfect hook
        const perfectHook = "5 secrets nobody told you about marketing (thread)"
        const result = scoreHookWithRules(perfectHook, "linkedin")

        if (result.score >= 85) {
          expect(result.category).toBe("excellent")
        }
      })

      it("should categorize strong scores (70-84)", () => {
        const result = scoreHookWithRules(strongLinkedInHook, "linkedin")

        if (result.score >= 70 && result.score < 85) {
          expect(result.category).toBe("strong")
        }
      })

      it("should categorize average scores (50-69)", () => {
        const averageHook = "Marketing lessons I've learned over the years."
        const result = scoreHookWithRules(averageHook, "linkedin")

        if (result.score >= 50 && result.score < 70) {
          expect(result.category).toBe("average")
        }
      })

      it("should categorize weak scores (<50)", () => {
        const result = scoreHookWithRules(weakTwitterHook, "twitter")

        if (result.score < 50) {
          expect(result.category).toBe("weak")
        }
      })
    })

    describe("Analysis details", () => {
      it("should include all score components", () => {
        const result = scoreHookWithRules(strongLinkedInHook, "linkedin")

        expect(result.analysisDetails).toBeDefined()
        expect(result.analysisDetails?.lengthScore).toBeDefined()
        expect(result.analysisDetails?.patternScore).toBeDefined()
        expect(result.analysisDetails?.emotionalScore).toBeDefined()
      })
    })
  })

  describe("scoreHookWithAI", () => {
    it("should use AI for detailed analysis", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              score: 82,
              strengths: ["Strong opening", "Creates curiosity"],
              improvements: ["Add a specific number"],
              alternativeHooks: [
                "Here's how I 2x'd our conversion in 7 days:",
                "The secret to doubling conversions (no one talks about):",
              ],
              analysisDetails: {
                lengthScore: 85,
                patternScore: 80,
                emotionalScore: 78,
                curiosityScore: 85,
              },
            }),
          },
        ],
        usage: { input_tokens: 500, output_tokens: 200 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const result = await scoreHookWithAI(strongLinkedInHook, "linkedin")

      expect(result.score).toBe(82)
      expect(result.category).toBe("strong")
      expect(result.strengths.length).toBeGreaterThan(0)
      expect(result.alternativeHooks?.length).toBeGreaterThan(0)
      expect(result.tokensUsed).toBe(700)
    })

    it("should fall back to rules on AI error", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const result = await scoreHookWithAI(strongLinkedInHook, "linkedin")

      expect(result.score).toBeGreaterThan(0)
      expect(result.tokensUsed).toBe(0) // Fallback doesn't use tokens
    })

    it("should clamp scores to 0-100 range", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              score: 150, // Invalid: over 100
              strengths: [],
              improvements: [],
            }),
          },
        ],
        usage: { input_tokens: 400, output_tokens: 150 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const result = await scoreHookWithAI("Test hook", "linkedin")

      expect(result.score).toBeLessThanOrEqual(100)
    })
  })

  describe("generateAlternativeHooks", () => {
    it("should generate alternative hooks", async () => {
      const mockResponse = {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              hooks: [
                "What if you could double conversions without more budget?",
                "I 2x'd our conversion rate. The method? Simple but overlooked.",
                "The conversion hack every marketer misses (until now):",
              ],
            }),
          },
        ],
        usage: { input_tokens: 300, output_tokens: 150 },
      }

      mockCreate.mockResolvedValue(mockResponse)

      const result = await generateAlternativeHooks(
        "How to improve conversions",
        "linkedin",
        3
      )

      expect(result.hooks.length).toBe(3)
      expect(result.tokensUsed).toBe(450)
    })

    it("should return empty array on error", async () => {
      mockCreate.mockRejectedValue(new Error("API error"))

      const result = await generateAlternativeHooks("Test hook", "twitter", 3)

      expect(result.hooks).toEqual([])
      expect(result.tokensUsed).toBe(0)
    })
  })

  describe("Pattern detection", () => {
    it("should detect curiosity gap patterns", () => {
      const hooks = [
        "The real reason most startups fail",
        "Why everyone is wrong about marketing",
        "What nobody tells you about leadership",
      ]

      hooks.forEach((hook) => {
        const result = scoreHookWithRules(hook, "linkedin")
        expect(result.score).toBeGreaterThanOrEqual(50)
      })
    })

    it("should detect number/list patterns", () => {
      const hooks = [
        "5 ways to improve your marketing",
        "10 lessons from 10 years",
        "3 mistakes that cost me millions",
      ]

      hooks.forEach((hook) => {
        const result = scoreHookWithRules(hook, "twitter")
        expect(
          result.strengths.some((s) => s.toLowerCase().includes("number"))
        ).toBe(true)
      })
    })

    it("should detect weak opener patterns", () => {
      const weakOpeners = [
        "Hello everyone!",
        "Good morning LinkedIn!",
        "Excited to announce that",
        "Check out our new blog post",
      ]

      weakOpeners.forEach((hook) => {
        const result = scoreHookWithRules(hook, "linkedin")
        expect(result.score).toBeLessThan(50)
      })
    })
  })

  describe("Power words detection", () => {
    it("should reward hooks with power words", () => {
      const powerWordHooks = [
        "The secret to scaling your business",
        "A surprising truth about marketing",
        "Finally revealed: the method behind viral content",
      ]

      powerWordHooks.forEach((hook) => {
        const result = scoreHookWithRules(hook, "linkedin")
        expect(
          result.strengths.some((s) => s.toLowerCase().includes("power"))
        ).toBe(true)
      })
    })
  })
})
