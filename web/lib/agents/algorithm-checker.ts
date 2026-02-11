/**
 * Algorithm Compliance Checker
 *
 * Real-time content checking against LinkedIn/X algorithm best practices.
 * Designed for UI integration - lightweight scoring without full agent pipeline.
 *
 * Features:
 * - Real-time scoring as user types
 * - Platform-specific rule checks
 * - Actionable improvement suggestions
 * - Violation highlighting
 *
 * @see DELIVERY_TRACKER.csv P4B-01
 */

import { Platform } from "./state"

// Rule check result
export interface RuleCheckResult {
  ruleName: string
  passed: boolean
  score: number
  message: string
  priority: "critical" | "important" | "suggestion"
}

// Algorithm check result
export interface AlgorithmCheckResult {
  platform: Platform
  overallScore: number
  category: "excellent" | "good" | "fair" | "poor"
  checks: RuleCheckResult[]
  passedCount: number
  totalCount: number
  criticalIssues: string[]
  suggestions: string[]
  hookScore: number
  structureScore: number
  engagementScore: number
}

// Platform-specific algorithm rules
const LINKEDIN_CHECKS: Array<{
  name: string
  priority: "critical" | "important" | "suggestion"
  check: (content: string) => { passed: boolean; score: number; message: string }
}> = [
  // Critical: Hook
  {
    name: "Strong Opening Hook",
    priority: "critical",
    check: (content) => {
      const firstLine = content.split("\n")[0] || ""
      const startsWithI = /^i\s/i.test(firstLine.trim())
      const startsWithGeneric = /^(hello|hi|hey|good morning|good evening|excited to)/i.test(
        firstLine.trim()
      )
      const isShortEnough = firstLine.length <= 150
      const hasHookPattern =
        /(\?|!|:|\.\.\.|→|—)/.test(firstLine) ||
        /^(\d+|here's|the|why|what|how|this|stop|don't|never)/i.test(firstLine.trim())

      if (startsWithI || startsWithGeneric) {
        return {
          passed: false,
          score: 30,
          message: "Avoid starting with 'I' or generic openers like 'Hello' or 'Excited to'",
        }
      }
      if (!isShortEnough) {
        return {
          passed: false,
          score: 50,
          message: "First line should be under 150 characters to display fully",
        }
      }
      if (!hasHookPattern) {
        return {
          passed: false,
          score: 60,
          message: "Add a hook pattern: question, number, bold claim, or curiosity gap",
        }
      }
      return { passed: true, score: 100, message: "Hook is compelling and well-formatted" }
    },
  },
  // Critical: Length
  {
    name: "Optimal Length",
    priority: "critical",
    check: (content) => {
      const words = content.split(/\s+/).filter((w) => w.length > 0)
      const wordCount = words.length
      if (wordCount < 50) {
        return { passed: false, score: 40, message: "Too short - aim for 150-250 words for best engagement" }
      }
      if (wordCount > 400) {
        return { passed: false, score: 50, message: "Too long - LinkedIn posts over 400 words see lower engagement" }
      }
      if (wordCount >= 150 && wordCount <= 250) {
        return { passed: true, score: 100, message: `Optimal length: ${wordCount} words` }
      }
      return { passed: true, score: 80, message: `Good length: ${wordCount} words` }
    },
  },
  // Important: Paragraph Structure
  {
    name: "Paragraph Structure",
    priority: "important",
    check: (content) => {
      const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim())
      const hasShortParagraphs = paragraphs.every((p) => {
        const sentences = p.split(/[.!?]+/).filter((s) => s.trim())
        return sentences.length <= 3
      })
      const hasWhitespace = paragraphs.length >= 3

      if (!hasWhitespace) {
        return {
          passed: false,
          score: 50,
          message: "Add more line breaks - use short paragraphs (1-3 sentences) for readability",
        }
      }
      if (!hasShortParagraphs) {
        return { passed: false, score: 70, message: "Some paragraphs are too long - break them up" }
      }
      return { passed: true, score: 100, message: "Good use of whitespace and short paragraphs" }
    },
  },
  // Important: Engagement CTA
  {
    name: "Engagement Driver",
    priority: "important",
    check: (content) => {
      const hasQuestion = content.includes("?")
      const lastParagraph = content.split(/\n\s*\n/).pop() || ""
      const hasCTA =
        /\?|agree|thoughts|comment|share|what do you|have you|let me know|tell me/i.test(
          lastParagraph
        )

      if (hasCTA) {
        return { passed: true, score: 100, message: "Good call-to-action for engagement" }
      }
      if (hasQuestion) {
        return { passed: true, score: 80, message: "Has question, but consider adding CTA at the end" }
      }
      return {
        passed: false,
        score: 40,
        message: "Add a question or CTA at the end - comments are weighted 8x more than likes",
      }
    },
  },
  // Important: Hashtags
  {
    name: "Hashtag Usage",
    priority: "important",
    check: (content) => {
      const hashtags = content.match(/#\w+/g) || []
      const count = hashtags.length
      if (count === 0) {
        return { passed: false, score: 50, message: "Add 3-5 relevant hashtags at the end" }
      }
      if (count < 3) {
        return { passed: false, score: 70, message: `Only ${count} hashtag(s) - add more (3-5 is optimal)` }
      }
      if (count > 5) {
        return { passed: false, score: 60, message: `${count} hashtags is too many - stick to 3-5` }
      }
      return { passed: true, score: 100, message: `Good hashtag usage: ${count} hashtags` }
    },
  },
  // Suggestion: Personal Touch
  {
    name: "Personal Experience",
    priority: "suggestion",
    check: (content) => {
      const hasPersonal =
        /i (learned|realized|discovered|found|noticed|experienced|remember|believe)/i.test(
          content
        ) ||
        /(my experience|in my|when i|i've been|i used to)/i.test(content)

      if (hasPersonal) {
        return { passed: true, score: 100, message: "Good use of personal experience" }
      }
      return {
        passed: false,
        score: 60,
        message: "Consider adding personal experience or specific examples",
      }
    },
  },
  // Suggestion: Lists or Numbers
  {
    name: "Scannable Format",
    priority: "suggestion",
    check: (content) => {
      const hasNumbers = /^\s*\d+[\.\)]/m.test(content) || /\b(first|second|third|finally)\b/i.test(content)
      const hasBullets = /^[\s]*[•\-\*→]/m.test(content)
      // Simple emoji detection - check for common emoji indicators
      const commonEmojis = ["👍", "👎", "💡", "🔥", "⭐", "🎯", "💪", "🎉", "🚀", "✨", "😊", "😀", "🙏", "❤️", "👀", "🤔", "💯"]
      const hasEmoji = commonEmojis.some(emoji => content.includes(emoji))

      if (hasNumbers || hasBullets) {
        return { passed: true, score: 100, message: "Good use of lists for scannability" }
      }
      if (hasEmoji) {
        return { passed: true, score: 80, message: "Emojis help, but numbered lists work better" }
      }
      return {
        passed: false,
        score: 60,
        message: "Consider using numbered lists or bullets for key points",
      }
    },
  },
]

const TWITTER_CHECKS: Array<{
  name: string
  priority: "critical" | "important" | "suggestion"
  check: (content: string) => { passed: boolean; score: number; message: string }
}> = [
  // Critical: Tweet Length
  {
    name: "Tweet Length",
    priority: "critical",
    check: (content) => {
      const tweets = content.split(/\n\n+/).filter((t) => t.trim())
      const firstTweet = tweets[0] || content
      const charCount = firstTweet.length

      if (charCount > 280) {
        return {
          passed: false,
          score: 20,
          message: `First tweet is ${charCount} chars - must be under 280`,
        }
      }
      if (charCount > 250) {
        return {
          passed: true,
          score: 80,
          message: `First tweet is ${charCount} chars - consider shortening for better readability`,
        }
      }
      return { passed: true, score: 100, message: `Good length: ${charCount} characters` }
    },
  },
  // Critical: Hook
  {
    name: "Compelling Hook",
    priority: "critical",
    check: (content) => {
      const firstLine = content.split("\n")[0] || ""
      const startsWithMention = /^@/.test(firstLine.trim())
      const hasHook =
        /(\?|!|:|\d+|→)/.test(firstLine) ||
        /(here's|the truth|stop|don't|never|how to|why|what if)/i.test(firstLine)

      if (startsWithMention) {
        return { passed: false, score: 30, message: "Don't start with @mention - limits visibility" }
      }
      if (!hasHook) {
        return { passed: false, score: 50, message: "Add a hook: number, question, or bold statement" }
      }
      return { passed: true, score: 100, message: "Strong opening hook" }
    },
  },
  // Important: Thread Structure
  {
    name: "Thread Structure",
    priority: "important",
    check: (content) => {
      const tweets = content.split(/\n\n+/).filter((t) => t.trim())
      const tweetCount = tweets.length

      if (tweetCount === 1) {
        const charCount = content.length
        if (charCount <= 280) {
          return { passed: true, score: 100, message: "Single tweet format" }
        }
        return { passed: false, score: 40, message: "Content too long - format as a thread" }
      }

      if (tweetCount > 10) {
        return { passed: false, score: 60, message: `${tweetCount} tweets is too long - 5-10 is optimal` }
      }
      if (tweetCount >= 5 && tweetCount <= 10) {
        return { passed: true, score: 100, message: `Good thread length: ${tweetCount} tweets` }
      }
      return { passed: true, score: 90, message: `Thread with ${tweetCount} tweets` }
    },
  },
  // Important: Shareability
  {
    name: "Shareability",
    priority: "important",
    check: (content) => {
      const hasTakeaway =
        /(takeaway|key|lesson|tip|insight|secret|truth|remember)/i.test(content)
      const hasValue = /(how to|steps|ways|mistakes|lessons|things|reasons)/i.test(content)

      if (hasTakeaway && hasValue) {
        return { passed: true, score: 100, message: "Highly shareable - clear takeaways and value" }
      }
      if (hasTakeaway || hasValue) {
        return { passed: true, score: 80, message: "Good shareability" }
      }
      return {
        passed: false,
        score: 50,
        message: "Add clear takeaways - retweets count 20x more than likes",
      }
    },
  },
  // Important: Hashtags
  {
    name: "Hashtag Usage",
    priority: "important",
    check: (content) => {
      const hashtags = content.match(/#\w+/g) || []
      const count = hashtags.length

      if (count === 0) {
        return { passed: true, score: 80, message: "No hashtags - acceptable for X/Twitter" }
      }
      if (count <= 2) {
        return { passed: true, score: 100, message: `Good: ${count} hashtag(s)` }
      }
      return { passed: false, score: 50, message: `${count} hashtags is too many for X - use 1-2 max` }
    },
  },
  // Suggestion: Reply Potential
  {
    name: "Reply Potential",
    priority: "suggestion",
    check: (content) => {
      const hasQuestion = content.includes("?")
      const invitesDiscussion =
        /(agree|disagree|thoughts|opinion|what do you think|unpopular opinion|hot take)/i.test(
          content
        )

      if (invitesDiscussion) {
        return { passed: true, score: 100, message: "Great potential for replies and discussion" }
      }
      if (hasQuestion) {
        return { passed: true, score: 80, message: "Question helps drive replies" }
      }
      return {
        passed: false,
        score: 50,
        message: "Add a question or invite opinions - replies count 13.5x more than likes",
      }
    },
  },
]

/**
 * Check content against platform algorithm rules
 */
export function checkAlgorithmCompliance(
  content: string,
  platform: Platform
): AlgorithmCheckResult {
  if (!content || !content.trim()) {
    return {
      platform,
      overallScore: 0,
      category: "poor",
      checks: [],
      passedCount: 0,
      totalCount: 0,
      criticalIssues: ["No content to analyze"],
      suggestions: [],
      hookScore: 0,
      structureScore: 0,
      engagementScore: 0,
    }
  }

  const checks = platform === "linkedin" ? LINKEDIN_CHECKS : TWITTER_CHECKS
  const results: RuleCheckResult[] = []
  let totalScore = 0
  let passedCount = 0
  const criticalIssues: string[] = []
  const suggestions: string[] = []

  // Component scores
  let hookScore = 0
  let structureScore = 0
  let engagementScore = 0
  let hookChecks = 0
  let structureChecks = 0
  let engagementChecks = 0

  checks.forEach((rule) => {
    const result = rule.check(content)
    results.push({
      ruleName: rule.name,
      passed: result.passed,
      score: result.score,
      message: result.message,
      priority: rule.priority,
    })

    totalScore += result.score
    if (result.passed) passedCount++

    // Categorize scores
    if (rule.name.toLowerCase().includes("hook") || rule.name.toLowerCase().includes("opening")) {
      hookScore += result.score
      hookChecks++
    } else if (
      rule.name.toLowerCase().includes("structure") ||
      rule.name.toLowerCase().includes("length") ||
      rule.name.toLowerCase().includes("format")
    ) {
      structureScore += result.score
      structureChecks++
    } else {
      engagementScore += result.score
      engagementChecks++
    }

    // Collect issues and suggestions
    if (!result.passed) {
      if (rule.priority === "critical") {
        criticalIssues.push(result.message)
      } else {
        suggestions.push(result.message)
      }
    }
  })

  const overallScore = Math.round(totalScore / checks.length)
  const category =
    overallScore >= 85 ? "excellent" : overallScore >= 70 ? "good" : overallScore >= 50 ? "fair" : "poor"

  return {
    platform,
    overallScore,
    category,
    checks: results,
    passedCount,
    totalCount: checks.length,
    criticalIssues,
    suggestions: suggestions.slice(0, 3), // Top 3 suggestions
    hookScore: hookChecks > 0 ? Math.round(hookScore / hookChecks) : 0,
    structureScore: structureChecks > 0 ? Math.round(structureScore / structureChecks) : 0,
    engagementScore: engagementChecks > 0 ? Math.round(engagementScore / engagementChecks) : 0,
  }
}

/**
 * Get quick score without full analysis (for real-time typing)
 */
export function getQuickScore(content: string, platform: Platform): number {
  if (!content || content.length < 20) return 0

  let score = 50 // Base score

  const firstLine = content.split("\n")[0] || ""
  const words = content.split(/\s+/).filter((w) => w.length > 0)
  const hasQuestion = content.includes("?")

  // Quick hook check
  if (!firstLine.toLowerCase().startsWith("i ") && firstLine.length <= 150) {
    score += 15
  }

  // Quick length check
  if (platform === "linkedin") {
    if (words.length >= 100 && words.length <= 300) score += 15
  } else {
    if (content.length <= 280) score += 15
  }

  // Quick engagement check
  if (hasQuestion) score += 10

  // Quick structure check
  if (content.includes("\n\n")) score += 10

  return Math.min(100, score)
}

/**
 * Get improvement suggestions for specific score range
 */
export function getImprovementTips(result: AlgorithmCheckResult): string[] {
  const tips: string[] = []

  if (result.hookScore < 70) {
    tips.push("Focus on your opening line - it's the most important part")
  }
  if (result.structureScore < 70) {
    tips.push("Break up your content with whitespace and shorter paragraphs")
  }
  if (result.engagementScore < 70) {
    tips.push("End with a question to encourage comments")
  }

  return tips
}
