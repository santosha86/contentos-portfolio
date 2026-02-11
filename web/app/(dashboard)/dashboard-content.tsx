"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Lightbulb,
  FileText,
  Calendar,
  Send,
  Clock,
  CheckCircle2,
  PenLine,
  Loader2,
  Flame,
  TrendingUp,
  BarChart3,
  Linkedin,
  Twitter,
  Target,
} from "lucide-react"
import { ContentItem, Pillar, Schedule } from "@/lib/sheets"

interface Stats {
  totalTopics: number
  ideas: number
  selected: number
  drafts: number
  ready: number
  scheduled: number
  published: number
}

interface Analytics {
  postsThisWeek: number
  postsThisMonth: number
  totalPosts: number
  currentStreak: number
  longestStreak: number
  lastPostDate: string | null
  themeDistribution: { theme: string; count: number; percentage: number }[]
  platformSplit: {
    linkedin: { scheduled: number; published: number }
    twitter: { scheduled: number; published: number }
  }
  upcomingContent: {
    id: string
    topic: string
    date: string
    pillarName: string
    status: string
  }[]
  personaMetrics: {
    type: string
    metrics: { label: string; value: number }[]
  } | null
}

// Quick actions
const quickActions = [
  {
    title: "Generate Topics",
    description: "Create 21 topic ideas for the next 7 days",
    icon: Lightbulb,
    href: "/topics",
  },
  {
    title: "Generate Content",
    description: "Create LinkedIn & Twitter drafts",
    icon: PenLine,
    href: "/content",
  },
  {
    title: "Review Drafts",
    description: "Review and approve pending content",
    icon: CheckCircle2,
    href: "/content?status=draft",
  },
  {
    title: "Schedule Posts",
    description: "Push approved content to Typefully",
    icon: Clock,
    href: "/content?status=ready",
  },
]

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  idea: "outline",
  selected: "secondary",
  draft: "default",
  ready: "default",
  scheduled: "default",
  published: "secondary",
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [recentContent, setRecentContent] = useState<ContentItem[]>([])
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [schedule, setSchedule] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, contentRes, pillarsRes, scheduleRes, analyticsRes] = await Promise.all([
          fetch("/api/stats"),
          fetch("/api/content"),
          fetch("/api/pillars"),
          fetch("/api/schedule"),
          fetch("/api/dashboard/analytics"),
        ])

        const statsData = await statsRes.json()
        const contentData = await contentRes.json()
        const pillarsData = await pillarsRes.json()
        const scheduleData = await scheduleRes.json()
        const analyticsData = analyticsRes.ok ? await analyticsRes.json() : null

        setStats(statsData)
        setRecentContent(contentData.slice(0, 5)) // Get last 5 items
        setPillars(pillarsData)
        setSchedule(scheduleData)
        setAnalytics(analyticsData)
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const getPillarName = (pillarId: string) => {
    const pillar = pillars.find((p) => p.id === pillarId)
    return pillar?.name || pillarId
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ""
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    } catch {
      return dateStr
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here's your content overview.
        </p>
      </div>

      {/* Activity Stats Row */}
      <div className="mb-8 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.postsThisWeek || 0}</div>
            <p className="text-xs text-muted-foreground">Posts scheduled/published</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <BarChart3 className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.postsThisMonth || 0}</div>
            <p className="text-xs text-muted-foreground">Posts scheduled/published</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Streak</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.currentStreak || 0}</div>
            <p className="text-xs text-muted-foreground">
              Best: {analytics?.longestStreak || 0} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Drafts</CardTitle>
            <FileText className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.drafts || 0}</div>
            <p className="text-xs text-muted-foreground">Ready to review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Send className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalPosts || 0}</div>
            <p className="text-xs text-muted-foreground">All time posts</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.title} href={action.href} className="h-full">
              <Card className="h-full cursor-pointer transition-colors hover:bg-accent/50">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <action.icon className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base">{action.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="min-h-[40px]">{action.description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Analytics Row */}
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        {/* Theme Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Theme Distribution
            </CardTitle>
            <CardDescription>Content by pillar</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics?.themeDistribution && analytics.themeDistribution.length > 0 ? (
              <div className="space-y-3">
                {analytics.themeDistribution.slice(0, 5).map((item) => (
                  <div key={item.theme} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="truncate">{item.theme}</span>
                      <span className="text-muted-foreground">{item.count}</span>
                    </div>
                    <Progress value={item.percentage} className="h-2" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No content yet</p>
            )}
          </CardContent>
        </Card>

        {/* Platform Split */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Platform Split
            </CardTitle>
            <CardDescription>LinkedIn vs Twitter</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Linkedin className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium">LinkedIn</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span className="text-foreground font-medium">
                    {(analytics?.platformSplit?.linkedin?.scheduled || 0) +
                      (analytics?.platformSplit?.linkedin?.published || 0)}
                  </span>{" "}
                  posts
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Twitter className="h-4 w-4 text-sky-500" />
                  <span className="text-sm font-medium">Twitter/X</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span className="text-foreground font-medium">
                    {(analytics?.platformSplit?.twitter?.scheduled || 0) +
                      (analytics?.platformSplit?.twitter?.published || 0)}
                  </span>{" "}
                  posts
                </div>
              </div>
            </div>

            {/* Persona-specific metrics */}
            {analytics?.personaMetrics && (
              <div className="mt-6 pt-4 border-t">
                <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wide">
                  {analytics.personaMetrics.type.replace("-", " ")} Metrics
                </p>
                <div className="space-y-2">
                  {analytics.personaMetrics.metrics.map((metric) => (
                    <div key={metric.label} className="flex justify-between text-sm">
                      <span>{metric.label}</span>
                      <span className="font-medium">{metric.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Content Queue */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Content Queue
            </CardTitle>
            <CardDescription>Upcoming posts (next 7 days)</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics?.upcomingContent && analytics.upcomingContent.length > 0 ? (
              <div className="space-y-3">
                {analytics.upcomingContent.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{item.topic}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(item.date)} • {item.pillarName}
                      </p>
                    </div>
                    <Badge
                      variant={item.status === "scheduled" ? "default" : "secondary"}
                      className="ml-2"
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No upcoming content scheduled
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Content */}
      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Content</CardTitle>
            <CardDescription>Your latest content items</CardDescription>
          </CardHeader>
          <CardContent>
            {recentContent.length === 0 ? (
              <p className="text-sm text-muted-foreground">No content yet. Start by generating topics!</p>
            ) : (
              <div className="space-y-4">
                {recentContent.map((content) => (
                  <div
                    key={content.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{content.topic}</p>
                      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{formatDate(content.date)}</span>
                        <span>•</span>
                        <span>{getPillarName(content.pillarId)}</span>
                      </div>
                    </div>
                    <Badge variant={statusVariant[content.status] || "outline"}>
                      {content.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly Schedule</CardTitle>
            <CardDescription>Content pillars by day</CardDescription>
          </CardHeader>
          <CardContent>
            {schedule.length === 0 ? (
              <p className="text-sm text-muted-foreground">No schedule configured yet.</p>
            ) : (
              <div className="space-y-3">
                {schedule.map((item, index) => (
                  <div
                    key={index}
                    className={`flex items-center justify-between rounded-lg border p-3 ${
                      item.pillarId === "OFF" || !item.pillarId ? "opacity-50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 font-mono text-sm text-muted-foreground">
                        {item.day}
                      </span>
                      <span className="font-medium">
                        {item.pillarId === "OFF" || !item.pillarId
                          ? "OFF"
                          : getPillarName(item.pillarId)}
                      </span>
                    </div>
                    {item.pillarId && item.pillarId !== "OFF" && item.angleId && (
                      <Badge variant="outline">{item.angleId}</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
