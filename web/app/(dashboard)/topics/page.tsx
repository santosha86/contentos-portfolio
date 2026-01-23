"use client"

import { useEffect, useState, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Lightbulb,
  Sparkles,
  Check,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  List,
  Archive,
  TrendingUp,
  Plus,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ContentItem, Pillar } from "@/lib/sheets"

type ViewMode = "list" | "calendar"
type FilterMode = "idea" | "selected" | "archived"

const statusColors: Record<string, string> = {
  idea: "bg-blue-500/20 text-blue-400",
  selected: "bg-green-500/20 text-green-400",
  draft: "bg-yellow-500/20 text-yellow-400",
  ready: "bg-emerald-500/20 text-emerald-400",
  scheduled: "bg-purple-500/20 text-purple-400",
  published: "bg-gray-500/20 text-gray-400",
}

export default function TopicsPage() {
  const router = useRouter()
  const [topics, setTopics] = useState<ContentItem[]>([])
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isGeneratingContent, setIsGeneratingContent] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>("list")
  const [filterMode, setFilterMode] = useState<FilterMode>("idea")
  const [themeFilter, setThemeFilter] = useState<string>("all")
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [trends, setTrends] = useState<TrendItem[]>([])
  const [isLoadingTrends, setIsLoadingTrends] = useState(false)
  const [trendsDialogOpen, setTrendsDialogOpen] = useState(false)

  interface TrendItem {
    topic: string
    relevance: string
    contentAngle: string
    hashtags: string[]
    urgency: "high" | "medium" | "low"
  }

  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const today = new Date()
    const dayOfWeek = today.getDay()
    const start = new Date(today)
    start.setDate(today.getDate() - dayOfWeek)
    start.setHours(0, 0, 0, 0)
    return start
  })

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })

  const topicsListRef = useRef<HTMLDivElement>(null)

  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  const maxAllowedDate = useMemo(() => {
    const d = new Date(today)
    d.setDate(today.getDate() + 21)
    return d
  }, [today])

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const [contentRes, pillarsRes] = await Promise.all([
        fetch("/api/content"),
        fetch("/api/pillars"),
      ])
      const contentData = await contentRes.json()
      const pillarsData = await pillarsRes.json()
      setTopics(contentData)
      setPillars(pillarsData)
    } catch (error) {
      console.error("Error fetching data:", error)
      setError("Failed to load topics")
    } finally {
      setLoading(false)
    }
  }

  const getPillarName = (pillarId: string) => {
    const pillar = pillars.find((p) => p.id === pillarId)
    return pillar?.name || pillarId
  }

  // Apply status filter
  const applyStatusFilter = (topic: ContentItem, isPast: boolean) => {
    if (filterMode === "archived") {
      return isPast || topic.status === "published"
    }
    if (isPast) return false

    if (filterMode === "selected") {
      return topic.status === "selected"
    }
    // Idea: only ideas
    return topic.status === "idea"
  }

  // Apply theme filter (for calendar view)
  const applyThemeFilter = (topic: ContentItem) => {
    if (viewMode !== "calendar" || themeFilter === "all") return true
    return topic.pillarId === themeFilter
  }

  // Filtered topics
  const filteredTopics = useMemo(() => {
    return topics.filter(topic => {
      const topicDate = new Date(topic.date)
      topicDate.setHours(0, 0, 0, 0)
      const isPast = topicDate < today
      return applyStatusFilter(topic, isPast) && applyThemeFilter(topic)
    })
  }, [topics, filterMode, themeFilter, today, viewMode])

  // Week navigation
  const weekEnd = useMemo(() => {
    const end = new Date(currentWeekStart)
    end.setDate(currentWeekStart.getDate() + 6)
    return end
  }, [currentWeekStart])

  const weekTopics = useMemo(() => {
    if (viewMode === "calendar") return filteredTopics
    return filteredTopics.filter(topic => {
      const topicDate = new Date(topic.date)
      return topicDate >= currentWeekStart && topicDate <= weekEnd
    })
  }, [filteredTopics, currentWeekStart, weekEnd, viewMode])

  // Get topics for a specific date
  const getTopicsForDate = (dateStr: string) => {
    return topics.filter(topic => {
      if (topic.date !== dateStr) return false
      const topicDate = new Date(topic.date)
      topicDate.setHours(0, 0, 0, 0)
      const isPast = topicDate < today
      return applyStatusFilter(topic, isPast) && applyThemeFilter(topic)
    })
  }

  // Stats
  const stats = useMemo(() => ({
    idea: topics.filter(t => t.status === "idea" && new Date(t.date) >= today).length,
    selected: topics.filter(t => t.status === "selected" && new Date(t.date) >= today).length,
    archived: topics.filter(t => new Date(t.date) < today || t.status === "published").length,
  }), [topics, today])

  // Get topics matching a specific filter
  const getTopicsForFilter = (filter: FilterMode) => {
    return topics.filter(topic => {
      const topicDate = new Date(topic.date)
      topicDate.setHours(0, 0, 0, 0)
      const isPast = topicDate < today

      if (filter === "archived") return isPast || topic.status === "published"
      if (isPast) return false
      if (filter === "selected") return topic.status === "selected"
      return topic.status === "idea"
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }

  // Navigate to show first content item for a filter
  const navigateToFilter = (filter: FilterMode) => {
    const matchingTopics = getTopicsForFilter(filter)
    if (matchingTopics.length === 0) {
      setFilterMode(filter)
      return
    }

    const firstDate = new Date(matchingTopics[0].date)
    firstDate.setHours(0, 0, 0, 0)

    // Navigate week view
    const dayOfWeek = firstDate.getDay()
    const weekStart = new Date(firstDate)
    weekStart.setDate(firstDate.getDate() - dayOfWeek)
    setCurrentWeekStart(weekStart)

    // Navigate calendar view
    setCurrentMonth(new Date(firstDate.getFullYear(), firstDate.getMonth(), 1))

    setFilterMode(filter)
  }

  // Calendar navigation
  const minCalendarMonth = useMemo(() => {
    const d = new Date(today)
    d.setMonth(d.getMonth() - 1)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  }, [today])

  const maxCalendarMonth = useMemo(() => {
    const d = new Date(today)
    d.setMonth(d.getMonth() + 3)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  }, [today])

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const days: (Date | null)[] = []
    for (let i = 0; i < firstDay.getDay(); i++) days.push(null)
    for (let d = 1; d <= lastDay.getDate(); d++) days.push(new Date(year, month, d))
    return days
  }, [currentMonth])

  const handleSelect = async (id: string) => {
    try {
      const response = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "selected" }),
      })
      if (response.ok) {
        setTopics(topics.map(t => t.id === id ? { ...t, status: "selected" } : t))
      }
    } catch (error) {
      console.error("Error selecting topic:", error)
    }
  }

  const handleReject = async (id: string) => {
    setTopics(topics.filter(t => t.id !== id))
  }

  const scrollToTopics = () => {
    topicsListRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    setError(null)
    setSuccessMessage(null)

    try {
      const response = await fetch("/api/generate/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: 7, topicsPerDay: 3 }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Failed to generate topics")
      } else {
        setSuccessMessage(data.message || `Generated ${data.count} topics`)
        await fetchData()
        setTimeout(() => scrollToTopics(), 500)
      }
    } catch (error) {
      console.error("Error generating topics:", error)
      setError("Failed to generate topics")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateAllContent = async () => {
    const selectedTopics = topics.filter(t => t.status === "selected" && new Date(t.date) >= today)

    if (selectedTopics.length === 0) {
      setError("No selected topics to generate content for")
      return
    }

    setIsGeneratingContent(true)
    setError(null)
    setSuccessMessage(null)

    let successCount = 0, failCount = 0

    for (const topic of selectedTopics) {
      try {
        const response = await fetch("/api/generate/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentId: topic.id }),
        })
        if (response.ok) successCount++
        else failCount++
      } catch { failCount++ }
    }

    setIsGeneratingContent(false)

    if (successCount > 0) {
      setSuccessMessage(`Generated content for ${successCount} topics${failCount > 0 ? `, ${failCount} failed` : ""}`)
      setTimeout(() => router.push("/content?status=draft"), 1500)
    } else {
      setError("Failed to generate content for all topics")
    }
  }

  const handleFetchTrends = async () => {
    setIsLoadingTrends(true)
    setTrendsDialogOpen(true)
    try {
      const response = await fetch("/api/generate/trends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 5 }),
      })
      const data = await response.json()
      if (response.ok && data.trends) {
        setTrends(data.trends)
      } else {
        setError(data.error || "Failed to fetch trends")
      }
    } catch (error) {
      console.error("Error fetching trends:", error)
      setError("Failed to fetch trends")
    } finally {
      setIsLoadingTrends(false)
    }
  }

  const handleAddTrendAsTopic = async (trend: TrendItem) => {
    try {
      // Get the next available date (today or tomorrow if today is full)
      const targetDate = new Date()
      targetDate.setDate(targetDate.getDate() + 1)
      const dateStr = targetDate.toISOString().split("T")[0]

      // Create a content item from the trend
      const response = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: dateStr,
          topic: trend.topic,
          hook: trend.contentAngle,
          whyThisWorks: trend.relevance,
          status: "idea",
          pillarId: pillars[0]?.id || "", // Use first pillar or empty
        }),
      })

      if (response.ok) {
        setSuccessMessage(`Added trend "${trend.topic}" as topic idea`)
        await fetchData()
        setTrendsDialogOpen(false)
      } else {
        setError("Failed to add trend as topic")
      }
    } catch (error) {
      console.error("Error adding trend:", error)
      setError("Failed to add trend as topic")
    }
  }

  const getUrgencyBadge = (urgency: "high" | "medium" | "low") => {
    const colors = {
      high: "bg-red-500/20 text-red-400",
      medium: "bg-yellow-500/20 text-yellow-400",
      low: "bg-green-500/20 text-green-400",
    }
    return <Badge className={colors[urgency]}>{urgency}</Badge>
  }

  const navigateWeek = (direction: number) => {
    const newStart = new Date(currentWeekStart)
    newStart.setDate(currentWeekStart.getDate() + (direction * 7))
    setCurrentWeekStart(newStart)
  }

  const navigateMonth = (direction: number) => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(currentMonth.getMonth() + direction)
    setCurrentMonth(newMonth)
  }

  const formatWeekRange = () => {
    const end = new Date(currentWeekStart)
    end.setDate(currentWeekStart.getDate() + 6)
    return `${currentWeekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
  }

  // Group topics by date for list view
  const groupedTopics = useMemo(() => {
    const groups: Record<string, { date: string; weekday: string; pillarId: string; items: ContentItem[] }> = {}
    weekTopics.forEach(topic => {
      if (!groups[topic.date]) {
        groups[topic.date] = { date: topic.date, weekday: topic.weekday, pillarId: topic.pillarId, items: [] }
      }
      groups[topic.date].items.push(topic)
    })
    return Object.values(groups).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }, [weekTopics])

  const getArchiveLabel = (topic: ContentItem) => {
    if (topic.status === "published") return "Completed"
    if (topic.status === "selected") return "Missed"
    return "Expired"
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Topics</h1>
          <p className="text-muted-foreground">Generate and select topic ideas for your content</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={trendsDialogOpen} onOpenChange={setTrendsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" onClick={handleFetchTrends}>
                <TrendingUp className="mr-2 h-4 w-4" />
                What&apos;s Trending
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Trending Topics in Your Industry</DialogTitle>
                <DialogDescription>
                  AI-suggested topics based on your profile and current trends
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                {isLoadingTrends ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Analyzing trends...</span>
                  </div>
                ) : trends.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">
                    Click to load trending topics
                  </p>
                ) : (
                  trends.map((trend, index) => (
                    <Card key={index}>
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-semibold">{trend.topic}</h4>
                              {getUrgencyBadge(trend.urgency)}
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">
                              {trend.relevance}
                            </p>
                            <p className="text-sm mb-2">
                              <span className="font-medium">Angle: </span>
                              {trend.contentAngle}
                            </p>
                            <div className="flex gap-1">
                              {trend.hashtags.map((tag, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddTrendAsTopic(trend)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </DialogContent>
          </Dialog>
          {filterMode === "selected" && stats.selected > 0 && (
            <Button onClick={handleGenerateAllContent} disabled={isGeneratingContent}>
              {isGeneratingContent ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating Content...</>
              ) : (
                <><Sparkles className="mr-2 h-4 w-4" />Generate All Content ({stats.selected})</>
              )}
            </Button>
          )}
          {filterMode === "idea" && (
            <Button onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</>
              ) : (
                <><Sparkles className="mr-2 h-4 w-4" />Generate Week</>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      {error && (
        <Card className="mb-6 border-red-500/50 bg-red-500/10">
          <CardContent className="pt-6"><p className="text-sm text-red-500">{error}</p></CardContent>
        </Card>
      )}
      {successMessage && (
        <Card className="mb-6 border-green-500/50 bg-green-500/10">
          <CardContent className="flex items-center gap-2 pt-6">
            <Check className="h-4 w-4 text-green-500" />
            <p className="text-sm text-green-500">{successMessage}</p>
          </CardContent>
        </Card>
      )}

      {/* Filter Tabs + View Toggle */}
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterMode === "idea" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("idea")}>
            <Lightbulb className="mr-2 h-4 w-4" />Idea<Badge variant="outline" className="ml-2">{stats.idea}</Badge>
          </Button>
          <Button variant={filterMode === "selected" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("selected")}>
            <Check className="mr-2 h-4 w-4" />Selected<Badge variant="outline" className="ml-2">{stats.selected}</Badge>
          </Button>
          <Button variant={filterMode === "archived" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("archived")}>
            <Archive className="mr-2 h-4 w-4" />Archived<Badge variant="outline" className="ml-2">{stats.archived}</Badge>
          </Button>
        </div>
        <div className="flex gap-1">
          <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="icon" onClick={() => setViewMode("list")}><List className="h-4 w-4" /></Button>
          <Button variant={viewMode === "calendar" ? "secondary" : "ghost"} size="icon" onClick={() => setViewMode("calendar")}><Calendar className="h-4 w-4" /></Button>
        </div>
      </div>

      {/* Calendar-only: Theme Filter */}
      {viewMode === "calendar" && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Theme:</span>
          <select value={themeFilter} onChange={(e) => setThemeFilter(e.target.value)} className="rounded-md border bg-background px-3 py-1.5 text-sm">
            <option value="all">All Themes</option>
            {pillars.map(pillar => (
              <option key={pillar.id} value={pillar.id}>{pillar.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation */}
      {viewMode === "list" ? (
        <div className="mb-6 flex items-center justify-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigateWeek(-1)}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-lg font-medium min-w-[220px] text-center">{formatWeekRange()}</span>
          <Button variant="ghost" size="icon" onClick={() => navigateWeek(1)}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      ) : (
        <div className="mb-6 flex items-center justify-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigateMonth(-1)} disabled={currentMonth <= minCalendarMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-lg font-medium min-w-[180px] text-center">{currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>
          <Button variant="ghost" size="icon" onClick={() => navigateMonth(1)} disabled={currentMonth >= maxCalendarMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}

      {/* Day Detail Modal - Full Screen */}
      {selectedDate && (() => {
        const dayTopics = getTopicsForDate(selectedDate)
        const dayStats = {
          total: dayTopics.length,
          ideas: dayTopics.filter(t => t.status === "idea").length,
          selected: dayTopics.filter(t => t.status === "selected").length,
        }

        const handleSelectAllForDay = async () => {
          const toSelect = dayTopics.filter(t => t.status === "idea")
          for (const topic of toSelect) {
            await handleSelect(topic.id)
          }
        }

        return (
          <div className="fixed inset-0 z-50 bg-background flex flex-col">
            {/* Header */}
            <div className="border-b px-6 py-4 flex items-center justify-between bg-background">
              <div>
                <h2 className="text-2xl font-bold">{new Date(selectedDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h2>
                <p className="text-muted-foreground">{dayStats.total} topics</p>
              </div>
              <Button variant="outline" onClick={() => setSelectedDate(null)}><X className="mr-2 h-4 w-4" />Close</Button>
            </div>

            {/* Stats Bar */}
            <div className="border-b px-6 py-3 flex items-center justify-between bg-muted/30">
              <div className="flex gap-4 text-sm">
                {dayStats.ideas > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.idea}>{dayStats.ideas}</Badge> Ideas</span>}
                {dayStats.selected > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.selected}>{dayStats.selected}</Badge> Selected</span>}
              </div>
              <div className="flex gap-2">
                {dayStats.ideas > 0 && (
                  <Button size="sm" onClick={handleSelectAllForDay}>
                    <Check className="mr-2 h-4 w-4" />Select All ({dayStats.ideas})
                  </Button>
                )}
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {dayTopics.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <Lightbulb className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <p className="text-xl font-medium text-muted-foreground">No topics for this date</p>
                  <p className="text-sm text-muted-foreground mt-1">Generate topics to add ideas here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dayTopics.map(topic => (
                    <Card key={topic.id} className="overflow-hidden">
                      <div className="flex">
                        {/* Left: Topic Info */}
                        <div className="w-1/4 p-4 border-r bg-muted/20">
                          <div className="flex items-start justify-between mb-2">
                            <Badge className={`${statusColors[topic.status]} text-xs`}>
                              {filterMode === "archived" ? getArchiveLabel(topic) : topic.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mb-3">{getPillarName(topic.pillarId)}</p>

                          {/* Actions */}
                          {filterMode !== "archived" && (
                            <div className="flex flex-col gap-2">
                              {topic.status === "idea" && (
                                <>
                                  <Button size="sm" className="w-full" onClick={() => handleSelect(topic.id)}>
                                    <Check className="mr-2 h-3 w-3" />Select
                                  </Button>
                                  <Button size="sm" variant="ghost" className="w-full" onClick={() => handleReject(topic.id)}>
                                    <X className="mr-2 h-3 w-3" />Reject
                                  </Button>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Right: Topic Content */}
                        <div className="flex-1 p-4">
                          <h4 className="font-semibold mb-2">{topic.topic}</h4>
                          <p className="text-sm text-muted-foreground mb-3">{topic.hook}</p>
                          {topic.whyThisWorks && (
                            <p className="text-xs text-muted-foreground/70 italic">{topic.whyThisWorks}</p>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })()}

      {/* Topics Display */}
      <div ref={topicsListRef}>
        {groupedTopics.length === 0 && viewMode === "list" ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Lightbulb className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-lg font-medium">
                {filterMode === "archived" ? "No archived topics" :
                 filterMode === "selected" ? "No selected topics" :
                 "No topics for this week"}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                {filterMode === "idea" && "Generate topic ideas to get started"}
                {filterMode === "selected" && "Select topics from the Idea tab"}
              </p>
              {filterMode === "idea" && (
                <Button onClick={handleGenerate} disabled={isGenerating}>
                  <Sparkles className="mr-2 h-4 w-4" />Generate Week
                </Button>
              )}
            </CardContent>
          </Card>
        ) : viewMode === "calendar" ? (
          /* Calendar View */
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                  <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2 border-b">{day}</div>
                ))}
                {calendarDays.map((day, i) => {
                  if (!day) return <div key={`empty-${i}`} className="min-h-[120px] bg-muted/20" />
                  const dateStr = day.toISOString().split("T")[0]
                  const dayTopics = filteredTopics.filter(t => t.date === dateStr)
                  const isToday = day.toDateString() === new Date().toDateString()
                  const isPast = day < today
                  const isFuture = day > maxAllowedDate

                  return (
                    <div
                      key={dateStr}
                      onClick={() => setSelectedDate(dateStr)}
                      className={`min-h-[120px] border p-2 cursor-pointer transition-colors hover:bg-accent/50 ${
                        isToday ? "border-primary bg-primary/5" : isPast ? "bg-muted/30" : isFuture ? "bg-muted/20 opacity-60" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-sm ${isToday ? "font-bold text-primary" : isPast ? "text-muted-foreground" : ""}`}>{day.getDate()}</span>
                        {dayTopics.length > 0 && <Badge variant="secondary" className="text-[10px] h-5">{dayTopics.length}</Badge>}
                      </div>
                      <div className="space-y-1">
                        {dayTopics.slice(0, 3).map(topic => (
                          <div key={topic.id} className={`px-1.5 py-0.5 rounded text-[10px] truncate ${statusColors[topic.status]}`} title={topic.topic}>
                            {topic.topic.substring(0, 18)}...
                          </div>
                        ))}
                        {dayTopics.length > 3 && <div className="text-[10px] text-muted-foreground text-center">+{dayTopics.length - 3} more</div>}
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground text-center mt-4">Click any date to view & manage all topics</p>
            </CardContent>
          </Card>
        ) : (
          /* List View */
          <div className="space-y-6">
            {groupedTopics.map((group) => (
              <Card key={group.date}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <span className="font-mono text-sm text-muted-foreground">{group.weekday}</span>
                        <span>{new Date(group.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                      </CardTitle>
                      <CardDescription>Theme: {getPillarName(group.pillarId)}</CardDescription>
                    </div>
                    <Badge variant="outline">{group.items.filter(t => t.status === "selected").length} / {group.items.length} selected</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {group.items.map((topic) => (
                    <div
                      key={topic.id}
                      className={`flex items-start justify-between rounded-lg border p-4 transition-colors ${
                        topic.status === "selected" ? "border-green-500/50 bg-green-500/5" : "hover:bg-accent/50"
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{topic.topic}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{topic.hook}</p>
                        {topic.whyThisWorks && (
                          <p className="mt-2 text-xs text-muted-foreground/70 italic">{topic.whyThisWorks}</p>
                        )}
                      </div>
                      <div className="ml-4 flex items-center gap-2">
                        {filterMode === "archived" ? (
                          <Badge className={
                            topic.status === "published" ? "bg-green-500/20 text-green-600" :
                            topic.status === "idea" ? "bg-gray-500/20 text-gray-500" :
                            "bg-amber-500/20 text-amber-600"
                          }>
                            {getArchiveLabel(topic)}
                          </Badge>
                        ) : topic.status === "idea" ? (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => handleReject(topic.id)}><X className="h-4 w-4" /></Button>
                            <Button size="sm" onClick={() => handleSelect(topic.id)}><Check className="mr-1 h-4 w-4" />Select</Button>
                          </>
                        ) : (
                          <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30">Selected</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
