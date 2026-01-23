import { NextResponse } from "next/server"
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

// Sheet name for analytics data
const ANALYTICS_SHEET = "Config_Analytics"

export async function GET() {
  try {
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId

    // Get all published content
    const allContent = await supabaseDb.getContentCalendar(userId)
    const publishedContent = allContent.filter(c => c.status === "published")

    // Get pillars for theme names
    const pillars = await supabaseDb.getPillars(userId)
    const pillarMap = new Map(pillars.map(p => [p.id, p.name]))

    // Try to get analytics data from sheet, or generate mock data
    let analyticsData: ContentAnalytics[] = []

    try {
      analyticsData = await getAnalyticsFromSheet(userId)
    } catch {
      // If analytics sheet doesn't exist or has no data, use mock data
      analyticsData = generateMockAnalytics(publishedContent, userId)
    }

    // Calculate summary metrics
    const summary = calculateAnalyticsSummary(analyticsData, publishedContent, pillarMap)

    return NextResponse.json({
      success: true,
      summary,
      rawData: analyticsData,
      isMockData: analyticsData.length > 0 && !analyticsData[0].fetchedAt?.includes("T"),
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

function calculateAnalyticsSummary(
  analytics: ContentAnalytics[],
  content: Array<{ id: string; topic: string; pillarId?: string; date?: string; status: string }>,
  pillarMap: Map<string, string>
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
