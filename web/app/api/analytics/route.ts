import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

export interface ContentAnalytics {
  id: string
  userId: string
  contentId: string
  platform: "linkedin" | "twitter"
  impressions: number
  likes: number
  comments: number
  shares: number
  clicks: number
  fetchedAt: string
}

export interface AnalyticsSummary {
  totalImpressions: number
  totalEngagement: number
  engagementRate: number
  postCount: number
  avgEngagementPerPost: number
  topPerformingTheme: string | null
  platformBreakdown: {
    linkedin: { posts: number; engagement: number }
    twitter: { posts: number; engagement: number }
  }
  themeBreakdown: Array<{
    theme: string
    themeId: string
    posts: number
    avgEngagement: number
  }>
  recentPosts: Array<{
    id: string
    topic: string
    platform: string
    engagement: number
    date: string
  }>
}

// Emails that can see real Typefully analytics (owner accounts)
const OWNER_EMAILS = [
  "admin@contentos.app",
  "santosh.achanta64@gmail.com"
]

export async function GET(request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId
    const userEmail = sessionData.user.email
    const isOwner = OWNER_EMAILS.includes(userEmail)

    // Get platform filter from query params
    const platformParam = request.nextUrl.searchParams.get("platform")
    const platformFilter = platformParam && ["linkedin", "twitter"].includes(platformParam)
      ? platformParam as "linkedin" | "twitter"
      : null

    // Get pillars for theme names
    const pillars = await supabaseDb.getPillars(userId)
    const pillarMap = new Map(pillars.map(p => [p.id, p.name]))

    // For non-owner users, always show sample analytics data
    if (!isOwner) {
      const sampleSummary = generateSampleAnalytics(pillars, platformFilter)
      return NextResponse.json({
        success: true,
        summary: sampleSummary,
        rawData: [],
        isMockData: true,
        isSampleData: true,
        platformFilter,
      })
    }

    // For owner users, show real data based on their published content
    const allContent = await supabaseDb.getContentCalendar(userId)
    const publishedContent = allContent.filter(c => c.status === "published")

    // Try to get analytics data from sheet, or generate mock data
    let analyticsData: ContentAnalytics[] = []

    try {
      analyticsData = await getAnalyticsFromSheet(userId)
    } catch {
      // If analytics sheet doesn't exist or has no data, use mock data
      analyticsData = generateMockAnalytics(publishedContent, userId)
    }

    // Filter analytics by platform if specified
    if (platformFilter) {
      analyticsData = analyticsData.filter(a => a.platform === platformFilter)
    }

    // Calculate summary metrics
    const summary = calculateAnalyticsSummary(analyticsData, publishedContent, pillarMap, platformFilter)

    return NextResponse.json({
      success: true,
      summary,
      rawData: analyticsData,
      isMockData: analyticsData.length > 0 && !analyticsData[0].fetchedAt?.includes("T"),
      isSampleData: false,
      platformFilter,
    })
  } catch (error) {
    console.error("Error getting analytics:", error)
    return NextResponse.json(
      { error: "Failed to get analytics" },
      { status: 500 }
    )
  }
}

async function getAnalyticsFromSheet(userId: string): Promise<ContentAnalytics[]> {
  // Analytics data would come from a dedicated analytics table
  // For now, return empty to trigger mock data
  // In production, implement actual analytics table reading
  try {
    // Supabase doesn't need explicit connect - just return empty for mock data
    return []
  } catch {
    return []
  }
}

function generateMockAnalytics(
  content: Array<{ id: string; liTypefullyId?: string; xTypefullyId?: string; status: string }>,
  userId: string
): ContentAnalytics[] {
  const publishedContent = content.filter(c => c.status === "published")

  return publishedContent.flatMap(c => {
    const analytics: ContentAnalytics[] = []

    if (c.liTypefullyId) {
      analytics.push({
        id: `mock-${c.id}-li`,
        userId,
        contentId: c.id,
        platform: "linkedin",
        impressions: randomBetween(500, 5000),
        likes: randomBetween(10, 200),
        comments: randomBetween(2, 50),
        shares: randomBetween(1, 30),
        clicks: randomBetween(5, 100),
        fetchedAt: "mock",
      })
    }

    if (c.xTypefullyId) {
      analytics.push({
        id: `mock-${c.id}-x`,
        userId,
        contentId: c.id,
        platform: "twitter",
        impressions: randomBetween(300, 3000),
        likes: randomBetween(5, 150),
        comments: randomBetween(1, 30),
        shares: randomBetween(1, 50),
        clicks: randomBetween(3, 80),
        fetchedAt: "mock",
      })
    }

    return analytics
  })
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// Generate realistic sample analytics for non-owner users
function generateSampleAnalytics(
  pillars: Array<{ id: string; name: string }>,
  platformFilter?: "linkedin" | "twitter" | null
): AnalyticsSummary {
  // Use first 3 pillars or create sample themes if none exist
  const themes = pillars.length > 0
    ? pillars.slice(0, 3).map(p => ({ id: p.id, name: p.name }))
    : [
        { id: "sample-1", name: "Industry Insights" },
        { id: "sample-2", name: "Personal Stories" },
        { id: "sample-3", name: "How-To Guides" },
      ]

  // All sample posts
  const allPosts = [
    { id: "sample-post-1", topic: "5 lessons I learned from launching my first product", platform: "linkedin", engagement: 124, date: getRelativeDate(-2) },
    { id: "sample-post-2", topic: "The future of AI in content creation", platform: "linkedin", engagement: 98, date: getRelativeDate(-5) },
    { id: "sample-post-3", topic: "Why consistency beats perfection", platform: "twitter", engagement: 76, date: getRelativeDate(-7) },
    { id: "sample-post-4", topic: "How I grew my network by 500% in 6 months", platform: "linkedin", engagement: 65, date: getRelativeDate(-10) },
    { id: "sample-post-5", topic: "Thread: Building in public - week 4 update", platform: "twitter", engagement: 52, date: getRelativeDate(-12) },
  ]

  // Filter posts by platform if specified
  const filteredPosts = platformFilter
    ? allPosts.filter(p => p.platform === platformFilter)
    : allPosts

  // Platform breakdown - always show both, but with zeros for filtered platform
  const linkedinPosts = platformFilter === "twitter" ? 0 : 12
  const linkedinEngagement = platformFilter === "twitter" ? 0 : 624
  const twitterPosts = platformFilter === "linkedin" ? 0 : 6
  const twitterEngagement = platformFilter === "linkedin" ? 0 : 223

  // Calculate totals based on filter
  const totalImpressions = platformFilter === "linkedin" ? 9200 : platformFilter === "twitter" ? 3250 : 12450
  const totalEngagement = platformFilter === "linkedin" ? 624 : platformFilter === "twitter" ? 223 : 847
  const postCount = platformFilter === "linkedin" ? 12 : platformFilter === "twitter" ? 6 : 18

  return {
    totalImpressions,
    totalEngagement,
    engagementRate: Math.round((totalEngagement / totalImpressions) * 10000) / 100,
    postCount,
    avgEngagementPerPost: postCount > 0 ? Math.round(totalEngagement / postCount) : 0,
    topPerformingTheme: themes[0]?.name || "Industry Insights",
    platformBreakdown: {
      linkedin: { posts: linkedinPosts, engagement: linkedinEngagement },
      twitter: { posts: twitterPosts, engagement: twitterEngagement },
    },
    themeBreakdown: themes.map((theme, index) => ({
      themeId: theme.id,
      theme: theme.name,
      posts: platformFilter ? Math.ceil(([8, 6, 4][index] || 4) / 2) : [8, 6, 4][index] || 4,
      avgEngagement: [62, 48, 35][index] || 35,
    })),
    recentPosts: filteredPosts,
  }
}

// Helper to get relative date string
function getRelativeDate(daysAgo: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysAgo)
  return date.toISOString().split("T")[0]
}

function calculateAnalyticsSummary(
  analytics: ContentAnalytics[],
  content: Array<{ id: string; topic: string; pillarId?: string; date?: string; status: string }>,
  pillarMap: Map<string, string>,
  platformFilter?: "linkedin" | "twitter" | null
): AnalyticsSummary {
  // Calculate totals
  const totalImpressions = analytics.reduce((sum, a) => sum + a.impressions, 0)
  const totalEngagement = analytics.reduce(
    (sum, a) => sum + a.likes + a.comments + a.shares,
    0
  )
  const engagementRate = totalImpressions > 0
    ? Math.round((totalEngagement / totalImpressions) * 10000) / 100
    : 0

  // Platform breakdown
  const linkedInAnalytics = analytics.filter(a => a.platform === "linkedin")
  const twitterAnalytics = analytics.filter(a => a.platform === "twitter")

  const platformBreakdown = {
    linkedin: {
      posts: linkedInAnalytics.length,
      engagement: linkedInAnalytics.reduce(
        (sum, a) => sum + a.likes + a.comments + a.shares,
        0
      ),
    },
    twitter: {
      posts: twitterAnalytics.length,
      engagement: twitterAnalytics.reduce(
        (sum, a) => sum + a.likes + a.comments + a.shares,
        0
      ),
    },
  }

  // Theme breakdown
  const themeStats = new Map<string, { posts: number; totalEngagement: number }>()

  analytics.forEach(a => {
    const contentItem = content.find(c => c.id === a.contentId)
    const themeId = contentItem?.pillarId || "unknown"
    const engagement = a.likes + a.comments + a.shares

    const existing = themeStats.get(themeId) || { posts: 0, totalEngagement: 0 }
    themeStats.set(themeId, {
      posts: existing.posts + 1,
      totalEngagement: existing.totalEngagement + engagement,
    })
  })

  const themeBreakdown = Array.from(themeStats.entries()).map(([themeId, stats]) => ({
    themeId,
    theme: pillarMap.get(themeId) || "Unknown",
    posts: stats.posts,
    avgEngagement: stats.posts > 0 ? Math.round(stats.totalEngagement / stats.posts) : 0,
  }))

  // Find top performing theme
  const sortedThemes = [...themeBreakdown].sort((a, b) => b.avgEngagement - a.avgEngagement)
  const topPerformingTheme = sortedThemes.length > 0 ? sortedThemes[0].theme : null

  // Recent posts with engagement
  const recentPosts = analytics
    .map(a => {
      const contentItem = content.find(c => c.id === a.contentId)
      return {
        id: a.contentId,
        topic: contentItem?.topic || "Unknown",
        platform: a.platform,
        engagement: a.likes + a.comments + a.shares,
        date: contentItem?.date || "",
      }
    })
    .sort((a, b) => b.engagement - a.engagement)
    .slice(0, 5)

  return {
    totalImpressions,
    totalEngagement,
    engagementRate,
    postCount: analytics.length,
    avgEngagementPerPost: analytics.length > 0
      ? Math.round(totalEngagement / analytics.length)
      : 0,
    topPerformingTheme,
    platformBreakdown,
    themeBreakdown,
    recentPosts,
  }
}
