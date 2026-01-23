"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Loader2,
  ArrowLeft,
  RefreshCw,
  Trash2,
  Plus,
  Lightbulb,
  CheckCircle2,
  AlertCircle,
  Calendar,
  BarChart3,
  X,
  Check,
} from "lucide-react"

interface PillarPerformance {
  pillarId: string
  pillarName: string
  totalContent: number
  publishedContent: number
  scheduledContent: number
  draftContent: number
  lastContentDate: string | null
  engagementScore: number
}

interface PillarRecommendation {
  type: "add" | "remove" | "modify" | "keep"
  pillarId?: string
  pillarName: string
  reason: string
  suggestedAction?: string
  priority: "high" | "medium" | "low"
}

interface ReviewData {
  lastReviewDate: string | null
  currentPillars: PillarPerformance[]
  recommendations: PillarRecommendation[]
  summary: string
  nextReviewDate: string
}

const priorityColors = {
  high: "text-red-600 bg-red-50 border-red-200",
  medium: "text-yellow-600 bg-yellow-50 border-yellow-200",
  low: "text-green-600 bg-green-50 border-green-200",
}

const typeIcons = {
  add: Plus,
  remove: Trash2,
  modify: RefreshCw,
  keep: CheckCircle2,
}

const typeColors = {
  add: "text-green-600",
  remove: "text-red-600",
  modify: "text-yellow-600",
  keep: "text-blue-600",
}

export default function PillarReviewPage() {
  const [reviewData, setReviewData] = useState<ReviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [applyingAction, setApplyingAction] = useState<string | null>(null)
  const [isAddingPillar, setIsAddingPillar] = useState(false)
  const [newPillar, setNewPillar] = useState({ name: "", description: "" })
  const [dismissedRecs, setDismissedRecs] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchReview()
  }, [])

  async function fetchReview() {
    setLoading(true)
    try {
      const response = await fetch("/api/pillars/review")
      if (response.ok) {
        const data = await response.json()
        setReviewData(data)
      }
    } catch (error) {
      console.error("Error fetching review:", error)
    } finally {
      setLoading(false)
    }
  }

  async function applyRecommendation(
    rec: PillarRecommendation,
    action: "remove" | "add" | "dismiss"
  ) {
    const key = `${rec.pillarId || rec.pillarName}-${rec.type}`
    setApplyingAction(key)

    try {
      const response = await fetch("/api/pillars/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          pillarId: rec.pillarId,
          pillarName: rec.pillarName,
          newPillarData: action === "add" ? { name: rec.pillarName } : undefined,
        }),
      })

      if (response.ok) {
        if (action === "dismiss") {
          setDismissedRecs((prev) => new Set(prev).add(key))
        } else {
          // Refresh review data after applying action
          await fetchReview()
        }
      }
    } catch (error) {
      console.error("Error applying recommendation:", error)
    } finally {
      setApplyingAction(null)
    }
  }

  async function handleAddNewPillar() {
    if (!newPillar.name.trim()) return

    setApplyingAction("new-pillar")
    try {
      const response = await fetch("/api/pillars/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          newPillarData: {
            name: newPillar.name,
            description: newPillar.description,
          },
        }),
      })

      if (response.ok) {
        setNewPillar({ name: "", description: "" })
        setIsAddingPillar(false)
        await fetchReview()
      }
    } catch (error) {
      console.error("Error adding pillar:", error)
    } finally {
      setApplyingAction(null)
    }
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never"
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    } catch {
      return dateStr
    }
  }

  const getMaxContent = () => {
    if (!reviewData?.currentPillars.length) return 1
    return Math.max(...reviewData.currentPillars.map((p) => p.totalContent), 1)
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!reviewData) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <AlertCircle className="h-12 w-12 text-muted-foreground" />
        <p className="text-lg">Failed to load review data</p>
        <Button onClick={fetchReview}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </div>
    )
  }

  const activeRecommendations = reviewData.recommendations.filter(
    (rec) => !dismissedRecs.has(`${rec.pillarId || rec.pillarName}-${rec.type}`)
  )

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/pillars"
          className="mb-4 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Themes
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Monthly Theme Review</h1>
            <p className="text-muted-foreground">
              AI-powered analysis of your content themes
            </p>
          </div>
          <Button variant="outline" onClick={fetchReview}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Card */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            <CardTitle>Summary</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-lg">{reviewData.summary}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Last review: {formatDate(reviewData.lastReviewDate)}
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Next review: {formatDate(reviewData.nextReviewDate)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      {activeRecommendations.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-4 text-lg font-semibold">Recommendations</h2>
          <div className="space-y-4">
            {activeRecommendations.map((rec, index) => {
              const Icon = typeIcons[rec.type]
              const key = `${rec.pillarId || rec.pillarName}-${rec.type}`
              const isApplying = applyingAction === key

              return (
                <Card
                  key={index}
                  className={`border-l-4 ${
                    rec.priority === "high"
                      ? "border-l-red-500"
                      : rec.priority === "medium"
                      ? "border-l-yellow-500"
                      : "border-l-green-500"
                  }`}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-1 rounded-full p-2 ${
                            rec.type === "add"
                              ? "bg-green-100"
                              : rec.type === "remove"
                              ? "bg-red-100"
                              : rec.type === "modify"
                              ? "bg-yellow-100"
                              : "bg-blue-100"
                          }`}
                        >
                          <Icon className={`h-4 w-4 ${typeColors[rec.type]}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{rec.pillarName}</p>
                            <Badge
                              variant="outline"
                              className={priorityColors[rec.priority]}
                            >
                              {rec.priority}
                            </Badge>
                            <Badge variant="secondary" className="capitalize">
                              {rec.type}
                            </Badge>
                          </div>
                          <p className="mt-1 text-muted-foreground">{rec.reason}</p>
                          {rec.suggestedAction && (
                            <p className="mt-2 text-sm">
                              <span className="font-medium">Suggested: </span>
                              {rec.suggestedAction}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {rec.type === "remove" && rec.pillarId && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => applyRecommendation(rec, "remove")}
                            disabled={isApplying}
                          >
                            {isApplying ? (
                              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="mr-1 h-4 w-4" />
                            )}
                            Remove
                          </Button>
                        )}
                        {rec.type === "add" && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => applyRecommendation(rec, "add")}
                            disabled={isApplying}
                          >
                            {isApplying ? (
                              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                            ) : (
                              <Plus className="mr-1 h-4 w-4" />
                            )}
                            Add
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => applyRecommendation(rec, "dismiss")}
                          disabled={isApplying}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Theme Performance */}
      <div className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Theme Performance</h2>
          <Button variant="outline" size="sm" onClick={() => setIsAddingPillar(true)}>
            <Plus className="mr-1 h-4 w-4" />
            Add Theme
          </Button>
        </div>

        {reviewData.currentPillars.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No themes configured</p>
              <p className="text-sm text-muted-foreground mb-4">
                Complete onboarding to set up your content strategy
              </p>
              <Link href="/onboarding">
                <Button>Start Onboarding</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviewData.currentPillars.map((pillar) => (
              <Card key={pillar.pillarId}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{pillar.pillarName}</CardTitle>
                    <Badge variant="outline">{pillar.totalContent} total</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-3">
                    <Progress
                      value={(pillar.totalContent / getMaxContent()) * 100}
                      className="h-2"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="rounded-lg bg-green-50 p-2">
                      <p className="font-medium text-green-700">
                        {pillar.publishedContent}
                      </p>
                      <p className="text-xs text-green-600">Published</p>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-2">
                      <p className="font-medium text-blue-700">
                        {pillar.scheduledContent}
                      </p>
                      <p className="text-xs text-blue-600">Scheduled</p>
                    </div>
                    <div className="rounded-lg bg-yellow-50 p-2">
                      <p className="font-medium text-yellow-700">{pillar.draftContent}</p>
                      <p className="text-xs text-yellow-600">Drafts</p>
                    </div>
                  </div>
                  {pillar.lastContentDate && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Last content: {formatDate(pillar.lastContentDate)}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add New Pillar Modal */}
      {isAddingPillar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Add New Theme</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddingPillar(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription>
                Add a new content theme to your strategy
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Theme Name</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  placeholder="e.g., Industry Trends"
                  value={newPillar.name}
                  onChange={(e) =>
                    setNewPillar({ ...newPillar, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description (optional)</label>
                <textarea
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  rows={3}
                  placeholder="What topics does this theme cover?"
                  value={newPillar.description}
                  onChange={(e) =>
                    setNewPillar({ ...newPillar, description: e.target.value })
                  }
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsAddingPillar(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddNewPillar}
                  disabled={applyingAction === "new-pillar" || !newPillar.name.trim()}
                >
                  {applyingAction === "new-pillar" ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="mr-1 h-4 w-4" />
                  )}
                  Add Theme
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
