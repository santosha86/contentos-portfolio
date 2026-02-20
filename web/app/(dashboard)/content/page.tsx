"use client"

import { useEffect, useState, useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  PenLine,
  Send,
  Loader2,
  Sparkles,
  Check,
  X,
  Calendar,
  Trash2,
  ChevronLeft,
  ChevronRight,
  List,
  Archive,
  RefreshCw,
  Linkedin,
  Twitter,
  TrendingUp,
  Layers,
  Split,
} from "lucide-react"
import { ContentScorePreview, ContentScoreInline } from "@/components/content-score-preview"
import { ContentItem, Pillar } from "@/lib/sheets"

type ViewMode = "list" | "calendar"
type FilterMode = "selected" | "draft" | "ready" | "scheduled" | "published" | "archived"
type ChannelFilter = "all" | "linkedin" | "twitter" | "both" | "none"
type PlatformStrategy = "same" | "different"
type PlatformFilter = "all" | "linkedin" | "twitter"

interface ScheduleModalData {
  contentId: string
  topic: string
  date: string
}

const statusColors: Record<string, string> = {
  idea: "bg-gray-500/20 text-gray-400",
  selected: "bg-blue-500/20 text-blue-400",
  draft: "bg-yellow-500/20 text-yellow-400",
  ready: "bg-green-500/20 text-green-400",
  scheduled: "bg-purple-500/20 text-purple-400",
  published: "bg-emerald-500/20 text-emerald-400",
}

const channelLabels: Record<string, string> = {
  all: "All Channels",
  linkedin: "LinkedIn",
  twitter: "Twitter/X",
  both: "Both Platforms",
  none: "No Content",
}

export default function ContentPage() {
  const searchParams = useSearchParams()
  const initialFilter = (searchParams.get("status") as FilterMode) || "selected"

  const [content, setContent] = useState<ContentItem[]>([])
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [loading, setLoading] = useState(true)
  const [filterMode, setFilterMode] = useState<FilterMode>(initialFilter)
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all")
  const [viewMode, setViewMode] = useState<ViewMode>("list")
  const [platformStrategy, setPlatformStrategy] = useState<PlatformStrategy>("same")
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all")
  const [generatingAll, setGeneratingAll] = useState(false)
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [scheduleModal, setScheduleModal] = useState<ScheduleModalData | null>(null)
  const [scheduling, setScheduling] = useState(false)
  const [scheduleTime, setScheduleTime] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [repurposingId, setRepurposingId] = useState<string | null>(null)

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

  // Refetch content when platform filter changes
  useEffect(() => {
    if (!loading && platformStrategy === "different") {
      fetchContentByPlatform()
    }
  }, [platformFilter])

  async function fetchData() {
    try {
      const [contentRes, pillarsRes, userRes] = await Promise.all([
        fetch("/api/content"),
        fetch("/api/pillars"),
        fetch("/api/auth/me"),
      ])
      const contentData = await contentRes.json()
      const pillarsData = await pillarsRes.json()
      setContent(contentData)
      setPillars(pillarsData)

      // Load platform strategy from user
      if (userRes.ok) {
        const userData = await userRes.json()
        if (userData.user?.platformStrategy) {
          setPlatformStrategy(userData.user.platformStrategy as PlatformStrategy)
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error)
      setError("Failed to load content")
    } finally {
      setLoading(false)
    }
  }

  async function fetchContentByPlatform() {
    try {
      const platformParam = platformFilter !== "all" ? `?platform=${platformFilter}` : ""
      const contentRes = await fetch(`/api/content${platformParam}`)
      if (contentRes.ok) {
        const contentData = await contentRes.json()
        setContent(contentData)
      }
    } catch (error) {
      console.error("Error fetching content by platform:", error)
    }
  }

  const getPillarName = (pillarId: string) => {
    const pillar = pillars.find((p) => p.id === pillarId)
    return pillar?.name || pillarId
  }

  const applyStatusFilter = (item: ContentItem, isPast: boolean) => {
    if (filterMode === "archived") {
      return isPast || item.status === "published"
    }
    if (isPast) return false

    switch (filterMode) {
      case "selected":
        return item.status === "selected"
      case "draft":
        return item.status === "draft"
      case "ready":
        return item.status === "ready"
      case "scheduled":
        return item.status === "scheduled"
      case "published":
        return item.status === "published"
      default:
        return true
    }
  }

  const applyChannelFilter = (item: ContentItem) => {
    if (viewMode !== "calendar" || channelFilter === "all") return true
    const hasLinkedIn = !!item.liDraft
    const hasTwitter = !!item.xDraft

    switch (channelFilter) {
      case "linkedin": return hasLinkedIn
      case "twitter": return hasTwitter
      case "both": return hasLinkedIn && hasTwitter
      case "none": return !hasLinkedIn && !hasTwitter
      default: return true
    }
  }

  const filteredContent = useMemo(() => {
    return content.filter(item => {
      const itemDate = new Date(item.date)
      itemDate.setHours(0, 0, 0, 0)
      const isPast = itemDate < today
      return applyStatusFilter(item, isPast) && applyChannelFilter(item)
    })
  }, [content, filterMode, channelFilter, today, viewMode])

  const weekEnd = useMemo(() => {
    const end = new Date(currentWeekStart)
    end.setDate(currentWeekStart.getDate() + 6)
    return end
  }, [currentWeekStart])

  const weekContent = useMemo(() => {
    if (viewMode === "calendar") return filteredContent
    return filteredContent.filter(item => {
      const itemDate = new Date(item.date)
      return itemDate >= currentWeekStart && itemDate <= weekEnd
    })
  }, [filteredContent, currentWeekStart, weekEnd, viewMode])

  const getContentForDate = (dateStr: string) => {
    return content.filter(item => {
      if (item.date !== dateStr) return false
      const itemDate = new Date(item.date)
      itemDate.setHours(0, 0, 0, 0)
      const isPast = itemDate < today
      return applyStatusFilter(item, isPast) && applyChannelFilter(item)
    })
  }

  const stats = useMemo(() => ({
    selected: content.filter(c => new Date(c.date) >= today && c.status === "selected").length,
    draft: content.filter(c => new Date(c.date) >= today && c.status === "draft").length,
    ready: content.filter(c => new Date(c.date) >= today && c.status === "ready").length,
    scheduled: content.filter(c => new Date(c.date) >= today && c.status === "scheduled").length,
    published: content.filter(c => c.status === "published").length,
    archived: content.filter(c => new Date(c.date) < today || c.status === "published").length,
  }), [content, today])

  // Get content matching a specific filter, sorted by date (nearest first)
  const getContentForFilter = (filter: FilterMode) => {
    return content.filter(item => {
      const itemDate = new Date(item.date)
      itemDate.setHours(0, 0, 0, 0)
      const isPast = itemDate < today

      if (filter === "archived") return isPast || item.status === "published"
      if (isPast) return false

      switch (filter) {
        case "selected": return item.status === "selected"
        case "draft": return item.status === "draft"
        case "ready": return item.status === "ready"
        case "scheduled": return item.status === "scheduled"
        case "published": return item.status === "published"
        default: return true
      }
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }

  // Navigate to show the first content item for a filter
  const navigateToFilter = (filter: FilterMode) => {
    const matchingContent = getContentForFilter(filter)
    if (matchingContent.length === 0) {
      setFilterMode(filter)
      return
    }

    // Get the first (nearest) date with matching content
    const firstDate = new Date(matchingContent[0].date)
    firstDate.setHours(0, 0, 0, 0)

    // Navigate week view to the week containing this date
    const dayOfWeek = firstDate.getDay()
    const weekStart = new Date(firstDate)
    weekStart.setDate(firstDate.getDate() - dayOfWeek)
    setCurrentWeekStart(weekStart)

    // Navigate calendar view to the month containing this date
    setCurrentMonth(new Date(firstDate.getFullYear(), firstDate.getMonth(), 1))

    setFilterMode(filter)
  }

  const handleGenerateAllContent = async () => {
    const selectedItems = content.filter(c => {
      const d = new Date(c.date)
      return c.status === "selected" && d >= today && d <= maxAllowedDate
    })
    if (selectedItems.length === 0) {
      setError("No selected topics to generate content for")
      return
    }
    setGeneratingAll(true)
    setError(null)
    setSuccessMessage(null)

    let successCount = 0, failCount = 0
    for (const item of selectedItems) {
      try {
        const response = await fetch("/api/generate/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentId: item.id }),
        })
        if (response.ok) {
          successCount++
          const data = await response.json()
          setContent(prev => prev.map(c =>
            c.id === item.id ? { ...c, liDraft: data.liDraft, xDraft: data.xDraft, xContentType: data.xContentType, imagePrompt: data.imagePrompt, status: "draft" } : c
          ))
        } else { failCount++ }
      } catch { failCount++ }
    }
    setGeneratingAll(false)
    if (successCount > 0) {
      setSuccessMessage(`Generated content for ${successCount} topics${failCount > 0 ? `, ${failCount} failed` : ""}`)
      // Navigate to draft filter to show the newly generated content
      setTimeout(() => navigateToFilter("draft"), 100)
    } else {
      setError("Failed to generate content for all topics")
    }
  }

  const handleGenerateContent = async (id: string) => {
    setGeneratingId(id)
    setError(null)
    try {
      const response = await fetch("/api/generate/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId: id }),
      })
      if (response.ok) {
        const data = await response.json()
        setContent(prev => prev.map(c =>
          c.id === id ? { ...c, liDraft: data.liDraft, xDraft: data.xDraft, xContentType: data.xContentType, imagePrompt: data.imagePrompt, status: "draft" } : c
        ))
        setSuccessMessage("Content generated!")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to generate content")
      }
    } catch { setError("Failed to generate content") }
    finally { setGeneratingId(null) }
  }

  const handleUpdateStatus = async (id: string, status: ContentItem["status"]) => {
    try {
      const response = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      })
      if (response.ok) setContent(content.map(c => c.id === id ? { ...c, status } : c))
    } catch { console.error("Error updating status") }
  }

  const handleSaveEdit = async () => {
    if (!editingItem) return
    try {
      const response = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingItem.id, liDraft: editingItem.liDraft, xDraft: editingItem.xDraft }),
      })
      if (response.ok) {
        setContent(content.map(c => c.id === editingItem.id ? editingItem : c))
        setEditingItem(null)
      }
    } catch { console.error("Error saving edit") }
  }

  const handleSchedule = async (platform: "linkedin" | "twitter") => {
    if (!scheduleModal) return
    setScheduling(true)
    setError(null)
    try {
      const response = await fetch("/api/schedule-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId: scheduleModal.contentId, platform, scheduledTime: scheduleTime || undefined }),
      })
      const data = await response.json()
      if (!response.ok) { setError(data.error || "Failed to schedule post") }
      else {
        setContent(content.map(c => c.id === scheduleModal.contentId ? { ...c, status: "scheduled" } : c))
        setScheduleModal(null)
        setScheduleTime("")
        setSuccessMessage("Post scheduled!")
      }
    } catch { setError("Failed to schedule post") }
    finally { setScheduling(false) }
  }

  const openScheduleModal = (item: ContentItem) => {
    setScheduleTime(item.date ? `${item.date}T10:00` : new Date().toISOString().slice(0, 16))
    setScheduleModal({ contentId: item.id, topic: item.topic, date: item.date })
  }

  const handleDeleteContent = async (id: string) => {
    if (!confirm("Delete this content?")) return
    setDeletingId(id)
    try {
      const response = await fetch(`/api/content?id=${id}`, { method: "DELETE" })
      if (response.ok) setContent(content.filter(c => c.id !== id))
      else setError("Failed to delete")
    } catch { setError("Failed to delete") }
    finally { setDeletingId(null) }
  }

  const handleRepurpose = async (id: string, targetPlatform: "linkedin" | "twitter") => {
    setRepurposingId(id)
    setError(null)
    try {
      const response = await fetch("/api/generate/repurpose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId: id, targetPlatform }),
      })
      if (response.ok) {
        const data = await response.json()
        setContent(prev => prev.map(c =>
          c.id === id ? {
            ...c,
            liDraft: targetPlatform === "linkedin" ? data.content : c.liDraft,
            xDraft: targetPlatform === "twitter" ? data.content : c.xDraft,
          } : c
        ))
        setSuccessMessage(`Content converted to ${targetPlatform === "linkedin" ? "LinkedIn" : "Twitter"}!`)
      } else {
        const data = await response.json()
        setError(data.error || "Failed to repurpose content")
      }
    } catch { setError("Failed to repurpose content") }
    finally { setRepurposingId(null) }
  }

  const navigateWeek = (direction: number) => {
    const newStart = new Date(currentWeekStart)
    newStart.setDate(currentWeekStart.getDate() + (direction * 7))
    setCurrentWeekStart(newStart)
  }

  const formatWeekRange = () => {
    const end = new Date(currentWeekStart)
    end.setDate(currentWeekStart.getDate() + 6)
    return `${currentWeekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
  }

  const navigateMonth = (direction: number) => {
    const newMonth = new Date(currentMonth)
    newMonth.setMonth(currentMonth.getMonth() + direction)
    setCurrentMonth(newMonth)
  }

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

  const groupedContent = useMemo(() => {
    const groups: Record<string, ContentItem[]> = {}
    weekContent.forEach(item => {
      if (!groups[item.date]) groups[item.date] = []
      groups[item.date].push(item)
    })
    return Object.entries(groups).sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
  }, [weekContent])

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

  const getArchiveLabel = (item: ContentItem) => {
    if (item.status === "published") return "Completed"
    if (item.status === "scheduled") return "Scheduled"
    if (item.status === "ready") return "Expired"
    if (item.status === "draft") return "Stale"
    return "Missed"
  }

  const renderContentCard = (item: ContentItem, showActions: boolean = true) => (
    <div key={item.id} className="rounded-lg border p-4 bg-card">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{item.topic}</p>
          <p className="text-xs text-muted-foreground">{getPillarName(item.pillarId)}</p>
        </div>
        <Badge className={`${statusColors[item.status]} text-xs`}>
          {filterMode === "archived" ? getArchiveLabel(item) : item.status}
        </Badge>
      </div>
      <div className="flex gap-3 my-2">
        {item.liDraft && (
          <div className="flex items-center gap-1">
            <div className="h-5 w-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] font-bold">in</div>
            <span className="text-[10px] text-muted-foreground">{item.liDraft.length} chars</span>
            <ContentScoreInline content={item.liDraft} platform="linkedin" />
          </div>
        )}
        {item.xDraft && (
          <div className="flex items-center gap-1">
            <div className="h-5 w-5 rounded-full bg-black flex items-center justify-center text-white text-[8px] font-bold">X</div>
            <span className="text-[10px] text-muted-foreground">{item.xDraft.length} chars</span>
            <ContentScoreInline content={item.xDraft} platform="twitter" />
          </div>
        )}
        {!item.liDraft && !item.xDraft && <span className="text-[10px] text-muted-foreground italic">No content yet</span>}
      </div>
      {showActions && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t">
          <Button variant="ghost" size="sm" onClick={() => handleDeleteContent(item.id)} disabled={deletingId === item.id}>
            {deletingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3 text-destructive" />}
          </Button>
          <div className="flex gap-1">
            {item.status === "selected" && (
              <Button size="sm" variant="outline" onClick={() => handleGenerateContent(item.id)} disabled={generatingId === item.id} className="text-xs h-7">
                {generatingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Sparkles className="mr-1 h-3 w-3" />Generate</>}
              </Button>
            )}
            {(item.liDraft || item.xDraft) && <Button variant="outline" size="sm" onClick={() => setEditingItem(item)} className="text-xs h-7">Edit</Button>}
            {item.liDraft && !item.xDraft && (
              <Button variant="outline" size="sm" onClick={() => handleRepurpose(item.id, "twitter")} disabled={repurposingId === item.id} className="text-xs h-7">
                {repurposingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Twitter className="mr-1 h-3 w-3" />To X</>}
              </Button>
            )}
            {item.xDraft && !item.liDraft && (
              <Button variant="outline" size="sm" onClick={() => handleRepurpose(item.id, "linkedin")} disabled={repurposingId === item.id} className="text-xs h-7">
                {repurposingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Linkedin className="mr-1 h-3 w-3" />To LinkedIn</>}
              </Button>
            )}
            {item.status === "draft" && <Button size="sm" onClick={() => handleUpdateStatus(item.id, "ready")} className="text-xs h-7"><Check className="mr-1 h-3 w-3" />Ready</Button>}
            {item.status === "ready" && <Button size="sm" onClick={() => openScheduleModal(item)} className="text-xs h-7"><Send className="mr-1 h-3 w-3" />Schedule</Button>}
          </div>
        </div>
      )}
    </div>
  )

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Content</h1>
          <p className="text-muted-foreground">Manage your LinkedIn & Twitter content</p>
        </div>
        {stats.selected > 0 && filterMode !== "archived" && (
          <Button onClick={handleGenerateAllContent} disabled={generatingAll}>
            {generatingAll ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</> : <><Sparkles className="mr-2 h-4 w-4" />Generate All ({stats.selected})</>}
          </Button>
        )}
      </div>

      {error && <Card className="mb-6 border-red-500/50 bg-red-500/10"><CardContent className="pt-6"><p className="text-sm text-red-500">{error}</p></CardContent></Card>}
      {successMessage && <Card className="mb-6 border-green-500/50 bg-green-500/10"><CardContent className="flex items-center gap-2 pt-6"><Check className="h-4 w-4 text-green-500" /><p className="text-sm text-green-500">{successMessage}</p></CardContent></Card>}

      {/* Tab Filters + View Toggle */}
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterMode === "selected" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("selected")}><Check className="mr-2 h-4 w-4" />Selected<Badge variant="outline" className="ml-2">{stats.selected}</Badge></Button>
          <Button variant={filterMode === "draft" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("draft")}>Draft<Badge variant="outline" className="ml-2">{stats.draft}</Badge></Button>
          <Button variant={filterMode === "ready" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("ready")}>Ready<Badge variant="outline" className="ml-2">{stats.ready}</Badge></Button>
          <Button variant={filterMode === "scheduled" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("scheduled")}>Scheduled<Badge variant="outline" className="ml-2">{stats.scheduled}</Badge></Button>
          <Button variant={filterMode === "published" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("published")}>Published<Badge variant="outline" className="ml-2">{stats.published}</Badge></Button>
          <Button variant={filterMode === "archived" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("archived")}><Archive className="mr-2 h-4 w-4" />Archived<Badge variant="outline" className="ml-2">{stats.archived}</Badge></Button>
        </div>
        <div className="flex gap-1">
          <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="icon" onClick={() => setViewMode("list")}><List className="h-4 w-4" /></Button>
          <Button variant={viewMode === "calendar" ? "secondary" : "ghost"} size="icon" onClick={() => setViewMode("calendar")}><Calendar className="h-4 w-4" /></Button>
        </div>
      </div>

      {/* Platform Strategy Filter (only for "different" strategy) */}
      {platformStrategy === "different" && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
          <div className="flex items-center gap-2 mb-3">
            <Split className="h-4 w-4 text-blue-500" />
            <span className="text-sm font-medium">Platform-Specific Content</span>
            <Badge variant="secondary" className="text-xs">Active</Badge>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Filter content by target platform. Each platform has its own content stream.
          </p>
          <div className="flex gap-2">
            <Button
              variant={platformFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setPlatformFilter("all")}
              className="gap-1"
            >
              <Layers className="h-3 w-3" />
              All Platforms
            </Button>
            <Button
              variant={platformFilter === "linkedin" ? "default" : "outline"}
              size="sm"
              onClick={() => setPlatformFilter("linkedin")}
              className="gap-1"
            >
              <Linkedin className="h-3 w-3" />
              LinkedIn
            </Button>
            <Button
              variant={platformFilter === "twitter" ? "default" : "outline"}
              size="sm"
              onClick={() => setPlatformFilter("twitter")}
              className="gap-1"
            >
              <Twitter className="h-3 w-3" />
              X / Twitter
            </Button>
          </div>
        </div>
      )}

      {/* Calendar-only: Channel Filter */}
      {viewMode === "calendar" && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Channel:</span>
          <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value as ChannelFilter)} className="rounded-md border bg-background px-3 py-1.5 text-sm">
            <option value="all">All Channels</option>
            <option value="linkedin">LinkedIn</option>
            <option value="twitter">Twitter/X</option>
            <option value="both">Both Platforms</option>
            <option value="none">No Content Yet</option>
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
        const dayItems = getContentForDate(selectedDate)
        const dayStats = {
          total: dayItems.length,
          selected: dayItems.filter(i => i.status === "selected").length,
          draft: dayItems.filter(i => i.status === "draft").length,
          ready: dayItems.filter(i => i.status === "ready").length,
          scheduled: dayItems.filter(i => i.status === "scheduled").length,
          published: dayItems.filter(i => i.status === "published").length,
          withLinkedIn: dayItems.filter(i => i.liDraft).length,
          withTwitter: dayItems.filter(i => i.xDraft).length,
        }
        const canGenerate = dayStats.selected > 0
        const canMarkAllReady = dayStats.draft > 0

        const handleGenerateAllForDay = async () => {
          const toGenerate = dayItems.filter(i => i.status === "selected")
          for (const item of toGenerate) {
            await handleGenerateContent(item.id)
          }
        }

        const handleMarkAllReadyForDay = async () => {
          const toMark = dayItems.filter(i => i.status === "draft")
          for (const item of toMark) {
            await handleUpdateStatus(item.id, "ready")
          }
        }

        return (
          <div className="fixed inset-0 z-50 bg-background flex flex-col">
            {/* Header */}
            <div className="border-b px-6 py-4 flex items-center justify-between bg-background">
              <div>
                <h2 className="text-2xl font-bold">{new Date(selectedDate).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h2>
                <p className="text-muted-foreground">{dayStats.total} content items</p>
              </div>
              <Button variant="outline" onClick={() => setSelectedDate(null)}><X className="mr-2 h-4 w-4" />Close</Button>
            </div>

            {/* Stats Bar */}
            <div className="border-b px-6 py-3 flex items-center justify-between bg-muted/30">
              <div className="flex gap-4 text-sm">
                {dayStats.selected > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.selected}>{dayStats.selected}</Badge> Selected</span>}
                {dayStats.draft > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.draft}>{dayStats.draft}</Badge> Draft</span>}
                {dayStats.ready > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.ready}>{dayStats.ready}</Badge> Ready</span>}
                {dayStats.scheduled > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.scheduled}>{dayStats.scheduled}</Badge> Scheduled</span>}
                {dayStats.published > 0 && <span className="flex items-center gap-1"><Badge className={statusColors.published}>{dayStats.published}</Badge> Published</span>}
              </div>
              <div className="flex gap-2">
                {canGenerate && (
                  <Button size="sm" onClick={handleGenerateAllForDay} disabled={generatingId !== null}>
                    <Sparkles className="mr-2 h-4 w-4" />Generate All ({dayStats.selected})
                  </Button>
                )}
                {canMarkAllReady && (
                  <Button size="sm" variant="outline" onClick={handleMarkAllReadyForDay}>
                    <Check className="mr-2 h-4 w-4" />Mark All Ready ({dayStats.draft})
                  </Button>
                )}
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {dayItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <PenLine className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <p className="text-xl font-medium text-muted-foreground">No content for this date</p>
                  <p className="text-sm text-muted-foreground mt-1">Select topics from Topics page to add content here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dayItems.map(item => (
                    <Card key={item.id} className="overflow-hidden">
                      <div className="flex">
                        {/* Left: Topic Info */}
                        <div className="w-1/3 p-4 border-r bg-muted/20">
                          <div className="flex items-start justify-between mb-2">
                            <Badge className={`${statusColors[item.status]} text-xs`}>{item.status}</Badge>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteContent(item.id)} disabled={deletingId === item.id} className="h-6 w-6 p-0">
                              {deletingId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3 text-destructive" />}
                            </Button>
                          </div>
                          <h4 className="font-semibold mb-1">{item.topic}</h4>
                          <p className="text-xs text-muted-foreground mb-3">{getPillarName(item.pillarId)}</p>

                          {/* Actions */}
                          <div className="flex flex-col gap-2">
                            {item.status === "selected" && (
                              <Button size="sm" className="w-full" onClick={() => handleGenerateContent(item.id)} disabled={generatingId === item.id}>
                                {generatingId === item.id ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <Sparkles className="mr-2 h-3 w-3" />}
                                Generate Content
                              </Button>
                            )}
                            {item.status === "draft" && (
                              <Button size="sm" className="w-full" onClick={() => handleUpdateStatus(item.id, "ready")}>
                                <Check className="mr-2 h-3 w-3" />Mark Ready
                              </Button>
                            )}
                            {item.status === "ready" && (
                              <Button size="sm" className="w-full" onClick={() => openScheduleModal(item)}>
                                <Send className="mr-2 h-3 w-3" />Schedule Post
                              </Button>
                            )}
                            {(item.liDraft || item.xDraft) && (
                              <Button size="sm" variant="outline" className="w-full" onClick={() => setEditingItem(item)}>
                                <PenLine className="mr-2 h-3 w-3" />Edit Content
                              </Button>
                            )}
                            {item.liDraft && !item.xDraft && (
                              <Button size="sm" variant="outline" className="w-full" onClick={() => handleRepurpose(item.id, "twitter")} disabled={repurposingId === item.id}>
                                {repurposingId === item.id ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <Twitter className="mr-2 h-3 w-3" />}
                                Convert to X
                              </Button>
                            )}
                            {item.xDraft && !item.liDraft && (
                              <Button size="sm" variant="outline" className="w-full" onClick={() => handleRepurpose(item.id, "linkedin")} disabled={repurposingId === item.id}>
                                {repurposingId === item.id ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <Linkedin className="mr-2 h-3 w-3" />}
                                Convert to LinkedIn
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Right: Content Preview - Respects channel filter */}
                        <div className={`flex-1 p-4 grid gap-4 ${channelFilter === "linkedin" || channelFilter === "twitter" ? "grid-cols-1" : "grid-cols-2"}`}>
                          {/* LinkedIn - Show when: all, linkedin, both, none */}
                          {(channelFilter === "all" || channelFilter === "linkedin" || channelFilter === "both" || channelFilter === "none") && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold">in</div>
                                <span className="text-sm font-medium">LinkedIn</span>
                                {item.liDraft && <span className="text-xs text-muted-foreground">({item.liDraft.length} chars)</span>}
                                {item.liDraft && <ContentScoreInline content={item.liDraft} platform="linkedin" />}
                              </div>
                              {item.liDraft ? (
                                <>
                                  <div className="bg-muted/30 rounded-lg p-3 text-sm h-32 overflow-y-auto whitespace-pre-wrap">{item.liDraft}</div>
                                  <ContentScorePreview content={item.liDraft} platform="linkedin" showDetails={false} />
                                </>
                              ) : (
                                <div className="bg-muted/30 rounded-lg p-3 h-40 flex items-center justify-center text-sm text-muted-foreground italic">Not generated yet</div>
                              )}
                            </div>
                          )}

                          {/* Twitter - Show when: all, twitter, both, none */}
                          {(channelFilter === "all" || channelFilter === "twitter" || channelFilter === "both" || channelFilter === "none") && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <div className="h-6 w-6 rounded-full bg-black flex items-center justify-center text-white text-[10px] font-bold">X</div>
                                <span className="text-sm font-medium">Twitter/X</span>
                                {item.xDraft && <span className="text-xs text-muted-foreground">({item.xDraft.length} chars)</span>}
                                {item.xDraft && <ContentScoreInline content={item.xDraft} platform="twitter" />}
                              </div>
                              {item.xDraft ? (
                                <>
                                  <div className="bg-muted/30 rounded-lg p-3 text-sm h-32 overflow-y-auto whitespace-pre-wrap">{item.xDraft}</div>
                                  <ContentScorePreview content={item.xDraft} platform="twitter" showDetails={false} />
                                </>
                              ) : (
                                <div className="bg-muted/30 rounded-lg p-3 h-40 flex items-center justify-center text-sm text-muted-foreground italic">Not generated yet</div>
                              )}
                            </div>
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

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Edit Content</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setEditingItem(null)}><X className="h-4 w-4" /></Button>
              </div>
              <CardDescription>{editingItem.topic}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">LinkedIn Draft</label>
                  <textarea className="mt-1 w-full h-48 rounded-md border bg-background p-3 text-sm" value={editingItem.liDraft} onChange={(e) => setEditingItem({ ...editingItem, liDraft: e.target.value })} />
                  <p className="mt-1 text-xs text-muted-foreground">{editingItem.liDraft.length} characters</p>
                </div>
                <div>
                  <ContentScorePreview content={editingItem.liDraft} platform="linkedin" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Twitter/X Draft</label>
                  <textarea className="mt-1 w-full h-32 rounded-md border bg-background p-3 text-sm" value={editingItem.xDraft} onChange={(e) => setEditingItem({ ...editingItem, xDraft: e.target.value })} />
                  <p className="mt-1 text-xs text-muted-foreground">{editingItem.xDraft.length} characters</p>
                </div>
                <div>
                  <ContentScorePreview content={editingItem.xDraft} platform="twitter" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingItem(null)}>Cancel</Button>
                <Button onClick={handleSaveEdit}><Check className="mr-1 h-4 w-4" />Save</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Schedule Post</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setScheduleModal(null)}><X className="h-4 w-4" /></Button>
              </div>
              <CardDescription>{scheduleModal.topic}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium flex items-center gap-2"><Calendar className="h-4 w-4" />Schedule Time</label>
                <input type="datetime-local" className="mt-1 w-full rounded-md border bg-background p-2 text-sm" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Select Platform</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => handleSchedule("linkedin")} disabled={scheduling}>
                    {scheduling ? <Loader2 className="h-6 w-6 animate-spin" /> : <><div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">in</div><span>LinkedIn</span></>}
                  </Button>
                  <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => handleSchedule("twitter")} disabled={scheduling}>
                    {scheduling ? <Loader2 className="h-6 w-6 animate-spin" /> : <><div className="h-8 w-8 rounded-full bg-black flex items-center justify-center text-white text-xs font-bold">X</div><span>Twitter/X</span></>}
                  </Button>
                </div>
              </div>
              <Button variant="ghost" className="w-full" onClick={() => setScheduleModal(null)}>Cancel</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Content Display */}
      {viewMode === "calendar" ? (
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-7 gap-1">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2 border-b">{day}</div>
              ))}
              {calendarDays.map((day, i) => {
                if (!day) return <div key={`empty-${i}`} className="min-h-[120px] bg-muted/20" />
                const dateStr = day.toISOString().split("T")[0]
                const dayContent = filteredContent.filter(c => c.date === dateStr)
                const isToday = day.toDateString() === new Date().toDateString()
                const isPast = day < today
                const isFuture = day > maxAllowedDate

                return (
                  <div key={dateStr} onClick={() => setSelectedDate(dateStr)} className={`min-h-[120px] border p-2 cursor-pointer transition-colors hover:bg-accent/50 ${isToday ? "border-primary bg-primary/5" : isPast ? "bg-muted/30" : isFuture ? "bg-muted/20 opacity-60" : ""}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm ${isToday ? "font-bold text-primary" : isPast ? "text-muted-foreground" : ""}`}>{day.getDate()}</span>
                      {dayContent.length > 0 && <Badge variant="secondary" className="text-[10px] h-5">{dayContent.length}</Badge>}
                    </div>
                    <div className="space-y-1">
                      {dayContent.slice(0, 3).map(item => (
                        <div key={item.id} className={`px-1.5 py-0.5 rounded text-[10px] truncate ${statusColors[item.status]}`} title={item.topic}>{item.topic.substring(0, 18)}...</div>
                      ))}
                      {dayContent.length > 3 && <div className="text-[10px] text-muted-foreground text-center">+{dayContent.length - 3} more</div>}
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-muted-foreground text-center mt-4">Click any date to view & manage all content</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {groupedContent.length === 0 ? (
            <Card><CardContent className="flex flex-col items-center justify-center py-12"><PenLine className="h-12 w-12 text-muted-foreground/50 mb-4" /><p className="text-lg font-medium">No content found</p><p className="text-sm text-muted-foreground">{filterMode === "archived" ? "No archived content" : "Select topics from Topics page"}</p></CardContent></Card>
          ) : (
            <div className="space-y-6">
              {groupedContent.map(([date, items]) => (
                <Card key={date}>
                  <CardHeader className="py-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{new Date(date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</CardTitle>
                      <Badge variant="outline">{items.length} items</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">{items.map(item => renderContentCard(item, filterMode !== "archived"))}</CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
