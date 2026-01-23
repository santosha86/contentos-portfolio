import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

interface DashboardAnalytics {
  // Activity metrics
  postsThisWeek: number
  postsThisMonth: number
  totalPosts: number

  // Posting streak
  currentStreak: number
  longestStreak: number
  lastPostDate: string | null

  // Theme distribution
  themeDistribution: { theme: string; count: number; percentage: number }[]

  // Platform split
  platformSplit: {
    linkedin: { scheduled: number; published: number }
    twitter: { scheduled: number; published: number }
  }

  // Content queue
  upcomingContent: {
    id: string
    topic: string
    date: string
    pillarName: string
    status: string
  }[]

  // Activity timeline
  recentActivity: {
    date: string
    action: string
    topic: string
  }[]

  // Persona-specific metrics
  personaMetrics: {
    type: string
    metrics: { label: string; value: number }[]
  } | null
}

/**
 * GET /api/dashboard/analytics
 * Get comprehensive dashboard analytics for the current user
 */
export async function GET(request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()
    const userId = sessionData?.user?.userId

    // Fetch all data
    const [content, pillars] = await Promise.all([
      supabaseDb.getContentCalendar(userId),
      supabaseDb.getPillars(userId),
    ])

    const now = new Date()
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay())
    startOfWeek.setHours(0, 0, 0, 0)

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    // Calculate activity metrics
    const publishedContent = content.filter(c => c.status === "published" || c.status === "scheduled")

    const postsThisWeek = publishedContent.filter(c => {
      const date = new Date(c.date)
      return date >= startOfWeek
    }).length

    const postsThisMonth = publishedContent.filter(c => {
      const date = new Date(c.date)
      return date >= startOfMonth
    }).length

    // Calculate posting streak
    const { currentStreak, longestStreak, lastPostDate } = calculateStreak(publishedContent)

    // Calculate theme distribution
    const themeCounts: Record<string, number> = {}
    content.forEach(c => {
      if (c.pillarId) {
        themeCounts[c.pillarId] = (themeCounts[c.pillarId] || 0) + 1
      }
    })

    const totalContent = content.length
    const themeDistribution = Object.entries(themeCounts).map(([pillarId, count]) => {
      const pillar = pillars.find(p => p.id === pillarId)
      return {
        theme: pillar?.name || pillarId,
        count,
        percentage: totalContent > 0 ? Math.round((count / totalContent) * 100) : 0,
      }
    }).sort((a, b) => b.count - a.count)

    // Calculate platform split
    const scheduledContent = content.filter(c => c.status === "scheduled")
    const publishedContentOnly = content.filter(c => c.status === "published")

    const platformSplit = {
      linkedin: {
        scheduled: scheduledContent.filter(c => c.liTypefullyId).length,
        published: publishedContentOnly.filter(c => c.liUrl).length,
      },
      twitter: {
        scheduled: scheduledContent.filter(c => c.xTypefullyId).length,
        published: publishedContentOnly.filter(c => c.xUrl).length,
      },
    }

    // Get upcoming content (next 7 days, scheduled or ready)
    const upcoming = content
      .filter(c => {
        const date = new Date(c.date)
        const inNext7Days = date >= now && date <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        return inNext7Days && (c.status === "scheduled" || c.status === "ready")
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 5)
      .map(c => ({
        id: c.id,
        topic: c.topic,
        date: c.date,
        pillarName: pillars.find(p => p.id === c.pillarId)?.name || c.pillarId,
        status: c.status,
      }))

    // Recent activity (last 10 items by update date)
    const recentActivity = content
      .filter(c => c.updatedAt)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 10)
      .map(c => ({
        date: c.updatedAt,
        action: getActionFromStatus(c.status),
        topic: c.topic,
      }))

    // Persona-specific metrics
    let personaMetrics = null
    if (sessionData?.user?.persona) {
      personaMetrics = calculatePersonaMetrics(sessionData.user.persona, content, pillars)
    }

    const analytics: DashboardAnalytics = {
      postsThisWeek,
      postsThisMonth,
      totalPosts: publishedContent.length,
      currentStreak,
      longestStreak,
      lastPostDate,
      themeDistribution,
      platformSplit,
      upcomingContent: upcoming,
      recentActivity,
      personaMetrics,
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error)
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    )
  }
}

function calculateStreak(publishedContent: any[]): {
  currentStreak: number
  longestStreak: number
  lastPostDate: string | null
} {
  if (publishedContent.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastPostDate: null }
  }

  // Sort by date descending
  const sortedDates = publishedContent
    .map(c => c.date)
    .filter(d => d)
    .map(d => new Date(d).toISOString().split("T")[0])
    .sort((a, b) => b.localeCompare(a))

  if (sortedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastPostDate: null }
  }

  const lastPostDate = sortedDates[0]
  const uniqueDates = Array.from(new Set(sortedDates)).sort((a, b) => b.localeCompare(a))

  // Calculate current streak
  let currentStreak = 0
  const today = new Date().toISOString().split("T")[0]
  let checkDate = today

  for (const date of uniqueDates) {
    if (date === checkDate || date === getPreviousDate(checkDate)) {
      currentStreak++
      checkDate = date
    } else if (currentStreak === 0 && date < checkDate) {
      // First post was before today, check if it's yesterday
      const yesterday = getPreviousDate(today)
      if (date === yesterday) {
        currentStreak = 1
        checkDate = date
      } else {
        break
      }
    } else {
      break
    }
  }

  // Calculate longest streak
  let longestStreak = 0
  let tempStreak = 1
  const sortedAsc = [...uniqueDates].sort()

  for (let i = 1; i < sortedAsc.length; i++) {
    const prevDate = sortedAsc[i - 1]
    const currDate = sortedAsc[i]
    const expectedNext = getNextDate(prevDate)

    if (currDate === expectedNext) {
      tempStreak++
    } else {
      longestStreak = Math.max(longestStreak, tempStreak)
      tempStreak = 1
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak)

  return { currentStreak, longestStreak, lastPostDate }
}

function getPreviousDate(dateStr: string): string {
  const date = new Date(dateStr)
  date.setDate(date.getDate() - 1)
  return date.toISOString().split("T")[0]
}

function getNextDate(dateStr: string): string {
  const date = new Date(dateStr)
  date.setDate(date.getDate() + 1)
  return date.toISOString().split("T")[0]
}

function getActionFromStatus(status: string): string {
  const actions: Record<string, string> = {
    idea: "Created topic",
    selected: "Selected topic",
    draft: "Generated draft",
    ready: "Marked ready",
    scheduled: "Scheduled post",
    published: "Published post",
  }
  return actions[status] || "Updated"
}

function calculatePersonaMetrics(
  persona: string,
  content: any[],
  pillars: any[]
): { type: string; metrics: { label: string; value: number }[] } {
  const metrics: { label: string; value: number }[] = []

  // Get pillar IDs for specific theme types
  const buildInPublicPillars = pillars.filter(p =>
    p.name?.toLowerCase().includes("build") ||
    p.id?.includes("build-in-public")
  ).map(p => p.id)

  const technicalPillars = pillars.filter(p =>
    p.name?.toLowerCase().includes("technical") ||
    p.name?.toLowerCase().includes("how-to") ||
    p.id?.includes("how-to")
  ).map(p => p.id)

  const careerPillars = pillars.filter(p =>
    p.name?.toLowerCase().includes("career") ||
    p.id?.includes("career")
  ).map(p => p.id)

  switch (persona) {
    case "builder":
      metrics.push({
        label: "Build-in-Public Updates",
        value: content.filter(c => buildInPublicPillars.includes(c.pillarId)).length,
      })
      metrics.push({
        label: "Technical Posts",
        value: content.filter(c => technicalPillars.includes(c.pillarId)).length,
      })
      break

    case "thought-leader":
      metrics.push({
        label: "Thought Leadership Posts",
        value: content.filter(c =>
          c.pillarId?.includes("thought-leadership") ||
          c.pillarId?.includes("industry")
        ).length,
      })
      metrics.push({
        label: "How-To Guides",
        value: content.filter(c => technicalPillars.includes(c.pillarId)).length,
      })
      break

    case "career-professional":
      metrics.push({
        label: "Career Content",
        value: content.filter(c => careerPillars.includes(c.pillarId)).length,
      })
      metrics.push({
        label: "Networking Posts",
        value: content.filter(c => c.pillarId?.includes("networking")).length,
      })
      break
  }

  return { type: persona, metrics }
}
