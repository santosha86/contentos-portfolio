"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { BarChart3, TrendingUp, Eye, Heart, MessageSquare, Share2, RefreshCw, Linkedin, Twitter } from "lucide-react"
import { AnalyticsInsights } from "@/components/analytics-insights"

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

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null)
  const [isMockData, setIsMockData] = useState(false)
  const [isSampleData, setIsSampleData] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/analytics")
      if (!response.ok) {
        throw new Error("Failed to fetch analytics")
      }
      const data = await response.json()
      setSummary(data.summary)
      setIsMockData(data.isMockData)
      setIsSampleData(data.isSampleData || false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + "M"
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + "K"
    }
    return num.toString()
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-destructive mb-4">{error}</p>
            <Button onClick={fetchAnalytics}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!summary || summary.postCount === 0) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Analytics Data Yet</h3>
            <p className="text-muted-foreground mb-4">
              Publish some content to start tracking your engagement metrics.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">
            Track your content performance
            {(isMockData || isSampleData) && (
              <Badge variant="outline" className="ml-2">
                {isSampleData ? "Demo Data" : "Sample Data"}
              </Badge>
            )}
          </p>
        </div>
        <Button variant="outline" onClick={fetchAnalytics}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Impressions</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(summary.totalImpressions)}</div>
            <p className="text-xs text-muted-foreground">
              Across {summary.postCount} posts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Engagement</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(summary.totalEngagement)}</div>
            <p className="text-xs text-muted-foreground">
              Likes, comments & shares
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.engagementRate}%</div>
            <p className="text-xs text-muted-foreground">
              Avg. per impression
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Engagement</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.avgEngagementPerPost}</div>
            <p className="text-xs text-muted-foreground">
              Per post
            </p>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights */}
      <AnalyticsInsights summary={summary} />

      {/* Platform Breakdown & Theme Performance */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Platform Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Platform Performance</CardTitle>
            <CardDescription>Engagement by platform</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Linkedin className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium">LinkedIn</p>
                  <p className="text-sm text-muted-foreground">
                    {summary.platformBreakdown.linkedin.posts} posts
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">
                  {formatNumber(summary.platformBreakdown.linkedin.engagement)}
                </p>
                <p className="text-sm text-muted-foreground">engagement</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 rounded-lg">
                  <Twitter className="h-5 w-5 text-slate-800" />
                </div>
                <div>
                  <p className="font-medium">Twitter/X</p>
                  <p className="text-sm text-muted-foreground">
                    {summary.platformBreakdown.twitter.posts} posts
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">
                  {formatNumber(summary.platformBreakdown.twitter.engagement)}
                </p>
                <p className="text-sm text-muted-foreground">engagement</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Theme Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Theme Performance</CardTitle>
            <CardDescription>
              {summary.topPerformingTheme && (
                <span>
                  Top: <span className="font-medium">{summary.topPerformingTheme}</span>
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {summary.themeBreakdown.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No theme data available
                </p>
              ) : (
                summary.themeBreakdown.map((theme, index) => (
                  <div
                    key={theme.themeId}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-muted-foreground">
                        #{index + 1}
                      </span>
                      <span className="font-medium">{theme.theme}</span>
                      <Badge variant="secondary">{theme.posts} posts</Badge>
                    </div>
                    <div className="text-right">
                      <span className="font-bold">{theme.avgEngagement}</span>
                      <span className="text-sm text-muted-foreground ml-1">avg</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Posts */}
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Posts</CardTitle>
          <CardDescription>Your best content by engagement</CardDescription>
        </CardHeader>
        <CardContent>
          {summary.recentPosts.length === 0 ? (
            <p className="text-muted-foreground text-sm">No posts yet</p>
          ) : (
            <div className="space-y-3">
              {summary.recentPosts.map((post, index) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-muted-foreground">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium line-clamp-1">{post.topic}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {post.platform === "linkedin" ? (
                          <Linkedin className="h-3 w-3" />
                        ) : (
                          <Twitter className="h-3 w-3" />
                        )}
                        <span>{post.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart className="h-4 w-4 text-red-500" />
                    <span className="font-bold">{post.engagement}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sample/Mock Data Notice */}
      {(isMockData || isSampleData) && (
        <Card className="border-dashed">
          <CardContent className="py-4 text-center text-sm text-muted-foreground">
            {isSampleData ? (
              <p>
                Showing demo analytics data. Connect your social accounts to see your real engagement metrics.
              </p>
            ) : (
              <p>
                Showing sample data based on your published content. Real analytics will sync automatically.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
