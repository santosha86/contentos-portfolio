/**
 * Algorithm Compliance Checker Tests
 *
 * Tests for real-time content checking against platform algorithms.
 */

import {
  checkAlgorithmCompliance,
  getQuickScore,
  getImprovementTips,
  AlgorithmCheckResult,
} from "@/lib/agents/algorithm-checker"

describe("Algorithm Compliance Checker", () => {
  describe("checkAlgorithmCompliance - LinkedIn", () => {
    it("should return poor score for empty content", () => {
      const result = checkAlgorithmCompliance("", "linkedin")
      expect(result.overallScore).toBe(0)
      expect(result.category).toBe("poor")
      expect(result.criticalIssues).toContain("No content to analyze")
    })

    it("should penalize content starting with 'I'", () => {
      const content = "I think this is a great idea that everyone should know about."
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.hookScore).toBeLessThan(70)
      expect(result.criticalIssues.length).toBeGreaterThan(0)
    })

    it("should penalize content starting with generic openers", () => {
      const content = "Hello everyone! I wanted to share something with you today."
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.hookScore).toBeLessThan(70)
    })

    it("should reward strong hooks with numbers", () => {
      const content = `5 lessons I learned after 10 years in tech:

1. Always ship early
2. Listen to your users
3. Focus on value
4. Build in public
5. Never stop learning

What's the most important lesson you've learned?

#Tech #Lessons #Growth`
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.hookScore).toBeGreaterThanOrEqual(80)
      expect(result.overallScore).toBeGreaterThan(60)
    })

    it("should reward content with good structure", () => {
      const content = `Stop ignoring this simple truth about marketing:

Your audience doesn't care about features.

They care about outcomes.

Here's what I mean:

When I started my first SaaS, I listed every feature. Nobody cared.

Then I tried something different.

I focused on the transformation.

"Save 10 hours per week" vs "Automated scheduling"

The difference? 3x more conversions.

Your turn - what outcome does your product create?

#Marketing #SaaS #Growth #Startup`
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.structureScore).toBeGreaterThanOrEqual(70)
      expect(result.category).toMatch(/good|excellent/)
    })

    it("should penalize missing hashtags", () => {
      const content = `Great insight about marketing that I wanted to share with everyone.

It's really important to focus on your customers.`
      const result = checkAlgorithmCompliance(content, "linkedin")

      const hashtagCheck = result.checks.find((c) => c.ruleName === "Hashtag Usage")
      expect(hashtagCheck?.passed).toBe(false)
    })

    it("should reward content with 3-5 hashtags", () => {
      const content = `Here's a tip for you:

Focus on quality over quantity.

#Marketing #Business #Growth #Tips`
      const result = checkAlgorithmCompliance(content, "linkedin")

      const hashtagCheck = result.checks.find((c) => c.ruleName === "Hashtag Usage")
      expect(hashtagCheck?.passed).toBe(true)
    })

    it("should reward content ending with a question", () => {
      const content = `I've been thinking about this lately.

What's the one skill that has helped your career the most?`
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.engagementScore).toBeGreaterThanOrEqual(60)
    })

    it("should categorize scores correctly", () => {
      // Excellent content
      const excellent = `Stop doing this if you want to grow your LinkedIn presence:

Posting without a strategy.

Here's what I've learned after 10 years of content creation:

1. Consistency beats virality
2. Value beats entertainment
3. Comments beat likes
4. Questions beat statements
5. Stories beat facts

The algorithm rewards engagement, not just reach.

What's your number one tip for LinkedIn growth?

Share below - I read every comment.

#LinkedIn #ContentCreation #PersonalBranding #Growth`

      const result = checkAlgorithmCompliance(excellent, "linkedin")
      expect(result.overallScore).toBeGreaterThanOrEqual(70)
      expect(result.category).toMatch(/good|excellent/)
    })
  })

  describe("checkAlgorithmCompliance - Twitter", () => {
    it("should check tweet length", () => {
      const shortTweet = "This is a short tweet about something interesting."
      const result = checkAlgorithmCompliance(shortTweet, "twitter")

      const lengthCheck = result.checks.find((c) => c.ruleName === "Tweet Length")
      expect(lengthCheck?.passed).toBe(true)
    })

    it("should penalize tweets starting with @mention", () => {
      const content = "@someone I think this is a great point you made"
      const result = checkAlgorithmCompliance(content, "twitter")

      expect(result.hookScore).toBeLessThan(50)
    })

    it("should handle thread format", () => {
      const thread = `Here's a thread on building in public:

1/ Start with a clear goal

2/ Share your progress weekly

3/ Be transparent about failures

4/ Celebrate small wins

5/ Engage with your community`
      const result = checkAlgorithmCompliance(thread, "twitter")

      expect(result.structureScore).toBeGreaterThanOrEqual(60)
    })

    it("should penalize too many hashtags", () => {
      const content =
        "Great day! #Monday #Motivation #Growth #Success #Business #Startup #Entrepreneur"
      const result = checkAlgorithmCompliance(content, "twitter")

      const hashtagCheck = result.checks.find((c) => c.ruleName === "Hashtag Usage")
      expect(hashtagCheck?.passed).toBe(false)
    })

    it("should accept 1-2 hashtags", () => {
      const content = "Building in public is the best way to grow #BuildInPublic #Startup"
      const result = checkAlgorithmCompliance(content, "twitter")

      const hashtagCheck = result.checks.find((c) => c.ruleName === "Hashtag Usage")
      expect(hashtagCheck?.passed).toBe(true)
    })

    it("should reward shareability indicators", () => {
      const content = `5 key takeaways from my first year as a founder:

1. Ship fast
2. Talk to users
3. Focus on one thing
4. Build in public
5. Never give up

What's your top lesson?`
      const result = checkAlgorithmCompliance(content, "twitter")

      expect(result.engagementScore).toBeGreaterThanOrEqual(60)
    })
  })

  describe("getQuickScore", () => {
    it("should return 0 for empty content", () => {
      expect(getQuickScore("", "linkedin")).toBe(0)
    })

    it("should return 0 for very short content", () => {
      expect(getQuickScore("Hi", "linkedin")).toBe(0)
    })

    it("should give higher score for well-structured content", () => {
      const good = `Here's what I learned:

First point about something.

Second point about something else.

What do you think?`
      const bad = "I think this is interesting."

      expect(getQuickScore(good, "linkedin")).toBeGreaterThan(getQuickScore(bad, "linkedin"))
    })

    it("should give bonus for questions", () => {
      const withQuestion = "This is interesting content with good length. What do you think?"
      const without = "This is interesting content with good length that is also helpful."

      expect(getQuickScore(withQuestion, "linkedin")).toBeGreaterThan(
        getQuickScore(without, "linkedin")
      )
    })

    it("should check length differently for Twitter", () => {
      const short = "Short tweet about something interesting today."
      const result = getQuickScore(short, "twitter")

      expect(result).toBeGreaterThan(50)
    })
  })

  describe("getImprovementTips", () => {
    it("should suggest hook improvement for low hook score", () => {
      const result: AlgorithmCheckResult = {
        platform: "linkedin",
        overallScore: 50,
        category: "fair",
        checks: [],
        passedCount: 3,
        totalCount: 7,
        criticalIssues: [],
        suggestions: [],
        hookScore: 40,
        structureScore: 80,
        engagementScore: 80,
      }

      const tips = getImprovementTips(result)
      expect(tips).toContain("Focus on your opening line - it's the most important part")
    })

    it("should suggest structure improvement for low structure score", () => {
      const result: AlgorithmCheckResult = {
        platform: "linkedin",
        overallScore: 50,
        category: "fair",
        checks: [],
        passedCount: 3,
        totalCount: 7,
        criticalIssues: [],
        suggestions: [],
        hookScore: 80,
        structureScore: 40,
        engagementScore: 80,
      }

      const tips = getImprovementTips(result)
      expect(tips).toContain("Break up your content with whitespace and shorter paragraphs")
    })

    it("should suggest engagement improvement for low engagement score", () => {
      const result: AlgorithmCheckResult = {
        platform: "linkedin",
        overallScore: 50,
        category: "fair",
        checks: [],
        passedCount: 3,
        totalCount: 7,
        criticalIssues: [],
        suggestions: [],
        hookScore: 80,
        structureScore: 80,
        engagementScore: 40,
      }

      const tips = getImprovementTips(result)
      expect(tips).toContain("End with a question to encourage comments")
    })

    it("should return empty array for high scores", () => {
      const result: AlgorithmCheckResult = {
        platform: "linkedin",
        overallScore: 90,
        category: "excellent",
        checks: [],
        passedCount: 7,
        totalCount: 7,
        criticalIssues: [],
        suggestions: [],
        hookScore: 90,
        structureScore: 90,
        engagementScore: 90,
      }

      const tips = getImprovementTips(result)
      expect(tips).toHaveLength(0)
    })
  })

  describe("Result structure", () => {
    it("should include all required fields", () => {
      const content = "Test content for analysis purposes."
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result).toHaveProperty("platform")
      expect(result).toHaveProperty("overallScore")
      expect(result).toHaveProperty("category")
      expect(result).toHaveProperty("checks")
      expect(result).toHaveProperty("passedCount")
      expect(result).toHaveProperty("totalCount")
      expect(result).toHaveProperty("criticalIssues")
      expect(result).toHaveProperty("suggestions")
      expect(result).toHaveProperty("hookScore")
      expect(result).toHaveProperty("structureScore")
      expect(result).toHaveProperty("engagementScore")
    })

    it("should have valid score ranges", () => {
      const content = `Here's a great piece of content:

With multiple paragraphs and structure.

And a question at the end?

#Test #Content`
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.overallScore).toBeGreaterThanOrEqual(0)
      expect(result.overallScore).toBeLessThanOrEqual(100)
      expect(result.hookScore).toBeGreaterThanOrEqual(0)
      expect(result.hookScore).toBeLessThanOrEqual(100)
      expect(result.structureScore).toBeGreaterThanOrEqual(0)
      expect(result.structureScore).toBeLessThanOrEqual(100)
      expect(result.engagementScore).toBeGreaterThanOrEqual(0)
      expect(result.engagementScore).toBeLessThanOrEqual(100)
    })

    it("should have passedCount <= totalCount", () => {
      const content = "Test content"
      const result = checkAlgorithmCompliance(content, "linkedin")

      expect(result.passedCount).toBeLessThanOrEqual(result.totalCount)
    })
  })
})
