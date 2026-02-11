"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2, TrendingUp, TrendingDown, Lightbulb, AlertTriangle, Target, Clock } from "lucide-react"

interface AnalyticsSummary {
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

interface Insight {
  type: "success" | "warning" | "tip" | "action"
  title: string
  description: string
  metric?: string
}

interface AnalyticsInsightsProps {
  summary: AnalyticsSummary
}

/**
 * Generate AI-powered insights from analytics data
 * Uses rule-based analysis (no LLM call) for instant results
 */
function generateInsights(summary: AnalyticsSummary): Insight[] {
  const insights: Insight[] = []

  // Platform analysis
  const liPosts = summary.platformBreakdown.linkedin.posts
  const xPosts = summary.platformBreakdown.twitter.posts
  const liEngagement = liPosts > 0 ? summary.platformBreakdown.linkedin.engagement / liPosts : 0
  const xEngagement = xPosts > 0 ? summary.platformBreakdown.twitter.engagement / xPosts : 0

  if (liPosts > 0 && xPosts > 0) {
    if (liEngagement > xEngagement * 1.5) {
      insights.push({
        type: "success",
        title: "LinkedIn is Your Strength",
        description: "Your LinkedIn posts are performing significantly better. Consider focusing more content here.",
        metric: `${Math.round(liEngagement / xEngagement * 100)}% higher engagement`,
      })
    } else if (xEngagement > liEngagement * 1.5) {
      insights.push({
        type: "success",
        title: "X/Twitter is Your Strength",
        description: "Your tweets are outperforming LinkedIn posts. Consider focusing more content here.",
        metric: `${Math.round(xEngagement / liEngagement * 100)}% higher engagement`,
      })
    }
  }

  // Post frequency analysis
  if (summary.postCount < 5) {
    insights.push({
      type: "tip",
      title: "Post More Frequently",
      description: "Increasing your posting frequency helps build audience momentum. Aim for 3-5 posts per week.",
      metric: `${summary.postCount} posts so far`,
    })
  } else if (summary.postCount >= 20) {
    insights.push({
      type: "success",
      title: "Great Posting Consistency",
      description: "You're maintaining a solid content schedule. Keep up the momentum!",
      metric: `${summary.postCount} posts published`,
    })
  }

  // Engagement rate analysis
  if (summary.engagementRate >= 5) {
    insights.push({
      type: "success",
      title: "Excellent Engagement Rate",
      description: "Your engagement rate is above average. Your content resonates with your audience.",
      metric: `${summary.engagementRate}% engagement`,
    })
  } else if (summary.engagementRate < 2 && summary.postCount >= 5) {
    insights.push({
      type: "warning",
      title: "Low Engagement Rate",
      description: "Consider improving your hooks, adding more questions, or posting at optimal times.",
      metric: `${summary.engagementRate}% engagement`,
    })
  }

  // Theme performance analysis
  if (summary.themeBreakdown.length >= 2) {
    const sortedThemes = [...summary.themeBreakdown].sort((a, b) => b.avgEngagement - a.avgEngagement)
    const bestTheme = sortedThemes[0]
    const worstTheme = sortedThemes[sortedThemes.length - 1]

    if (bestTheme.avgEngagement > worstTheme.avgEngagement * 2 && worstTheme.posts >= 2) {
      insights.push({
        type: "action",
        title: `Double Down on "${bestTheme.theme}"`,
        description: `This theme gets ${Math.round(bestTheme.avgEngagement / worstTheme.avgEngagement)}x more engagement than "${worstTheme.theme}".`,
        metric: `${bestTheme.avgEngagement} avg engagement`,
      })
    }
  }

  // Top performer analysis
  if (summary.recentPosts.length >= 3) {
    const topPost = summary.recentPosts[0]
    const avgEngagement = summary.avgEngagementPerPost
    if (topPost.engagement > avgEngagement * 3) {
      insights.push({
        type: "tip",
        title: "Replicate Top Content",
        description: `"${topPost.topic.substring(0, 40)}..." performed exceptionally well. Create more content like this.`,
        metric: `${topPost.engagement} engagement`,
      })
    }
  }

  // Single platform warning
  if (liPosts === 0 && xPosts > 0) {
    insights.push({
      type: "tip",
      title: "Expand to LinkedIn",
      description: "You're only posting on X/Twitter. LinkedIn often has higher engagement for professional content.",
    })
  } else if (xPosts === 0 && liPosts > 0) {
    insights.push({
      type: "tip",
      title: "Expand to X/Twitter",
      description: "You're only posting on LinkedIn. X/Twitter can help reach different audiences.",
    })
  }

  // Time-based tip (generic since we don't have post timing data)
  if (summary.postCount >= 5) {
    insights.push({
      type: "tip",
      title: "Optimize Post Timing",
      description: "LinkedIn: Best at 8-9am weekdays. X/Twitter: Best at 12-1pm and 5-6pm. Test different times!",
    })
  }

  // Ensure we always have at least one insight
  if (insights.length === 0) {
    insights.push({
      type: "tip",
      title: "Keep Publishing",
      description: "Continue creating and publishing content. More data will reveal patterns and opportunities.",
    })
  }

  return insights.slice(0, 5) // Return top 5 insights
}

const insightIcons = {
  success: <TrendingUp className="h-4 w-4 text-emerald-500" />,
  warning: <AlertTriangle className="h-4 w-4 text-yellow-500" />,
  tip: <Lightbulb className="h-4 w-4 text-blue-500" />,
  action: <Target className="h-4 w-4 text-purple-500" />,
}

const insightBadgeColors = {
  success: "bg-emerald-500/20 text-emerald-500 border-emerald-500/30",
  warning: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
  tip: "bg-blue-500/20 text-blue-500 border-blue-500/30",
  action: "bg-purple-500/20 text-purple-500 border-purple-500/30",
}

const insightLabels = {
  success: "Strength",
  warning: "Alert",
  tip: "Tip",
  action: "Action",
}

export function AnalyticsInsights({ summary }: AnalyticsInsightsProps) {
  const [loading, setLoading] = useState(false)
  const [insights, setInsights] = useState<Insight[]>(() => generateInsights(summary))

  const refreshInsights = () => {
    setLoading(true)
    // Simulate processing time for better UX
    setTimeout(() => {
      setInsights(generateInsights(summary))
      setLoading(false)
    }, 500)
  }

  if (!insights || insights.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            <CardTitle>AI Insights</CardTitle>
          </div>
          <Button variant="ghost" size="sm" onClick={refreshInsights} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          </Button>
        </div>
        <CardDescription>
          Personalized recommendations based on your performance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {insights.map((insight, index) => (
            <div
              key={index}
              className="flex items-start gap-3 p-3 rounded-lg border bg-muted/20"
            >
              <div className="mt-0.5">{insightIcons[insight.type]}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">{insight.title}</span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${insightBadgeColors[insight.type]}`}
                  >
                    {insightLabels[insight.type]}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{insight.description}</p>
                {insight.metric && (
                  <div className="mt-2 text-xs font-medium text-muted-foreground">
                    {insight.metric}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Compact version for dashboard sidebar or widgets
 */
export function AnalyticsInsightsCompact({ summary }: AnalyticsInsightsProps) {
  const insights = generateInsights(summary).slice(0, 3)

  if (!insights || insights.length === 0) {
    return null
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Sparkles className="h-4 w-4 text-purple-500" />
        <span>Quick Insights</span>
      </div>
      {insights.map((insight, index) => (
        <div
          key={index}
          className="flex items-start gap-2 text-xs text-muted-foreground"
        >
          {insightIcons[insight.type]}
          <span>{insight.title}</span>
        </div>
      ))}
    </div>
  )
}
