"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ChevronLeft,
  ChevronRight,
  List,
  CalendarDays,
  Loader2,
  Trash2,
  X,
  Archive,
  Sparkles,
  Check,
  Send,
  PenLine,
  Layers,
  Split,
  Linkedin,
  Twitter,
} from "lucide-react"
import { ContentItem, Pillar } from "@/lib/sheets"

type FilterMode = "selected" | "draft" | "ready" | "scheduled" | "published" | "archived"
type ChannelFilter = "all" | "linkedin" | "twitter" | "both" | "none"
type PlatformStrategy = "same" | "different"
type PlatformFilter = "all" | "linkedin" | "twitter"

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const statusColors: Record<string, string> = {
  idea: "bg-gray-500/20 text-gray-400",
  selected: "bg-blue-500/20 text-blue-400",
  draft: "bg-yellow-500/20 text-yellow-400",
  ready: "bg-green-500/20 text-green-400",
  scheduled: "bg-purple-500/20 text-purple-400",
  published: "bg-emerald-500/20 text-emerald-400",
}

export default function CalendarPage() {
  const router = useRouter()
  const [content, setContent] = useState<ContentItem[]>([])
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [loading, setLoading] = useState(true)
  const [viewDate, setViewDate] = useState(new Date())
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar")
  const [filterMode, setFilterMode] = useState<FilterMode>("selected")
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all")
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null)
  const [platformStrategy, setPlatformStrategy] = useState<PlatformStrategy>("same")
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all")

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

  // Apply status filter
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

  // Apply channel filter
  const applyChannelFilter = (item: ContentItem) => {
    if (channelFilter === "all") return true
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

  // Filtered content
  const filteredContent = useMemo(() => {
    return content.filter(item => {
      const itemDate = new Date(item.date)
      itemDate.setHours(0, 0, 0, 0)
      const isPast = itemDate < today
      return applyStatusFilter(item, isPast) && applyChannelFilter(item)
    })
  }, [content, filterMode, channelFilter, today])

  // Stats
  const stats = useMemo(() => ({
    selected: content.filter(c => new Date(c.date) >= today && c.status === "selected").length,
    draft: content.filter(c => new Date(c.date) >= today && c.status === "draft").length,
    ready: content.filter(c => new Date(c.date) >= today && c.status === "ready").length,
    scheduled: content.filter(c => new Date(c.date) >= today && c.status === "scheduled").length,
    published: content.filter(c => c.status === "published").length,
    archived: content.filter(c => new Date(c.date) < today || c.status === "published").length,
  }), [content, today])

  // Get content for filter (for auto-navigation)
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

  // Navigate to filter
  const navigateToFilter = (filter: FilterMode) => {
    const matchingContent = getContentForFilter(filter)
    if (matchingContent.length > 0) {
      const firstDate = new Date(matchingContent[0].date)
      setViewDate(new Date(firstDate.getFullYear(), firstDate.getMonth(), 1))
    }
    setFilterMode(filter)
  }

  // Get content for a specific date
  const getContentForDate = (dateStr: string) => {
    return content.filter(item => {
      if (item.date !== dateStr) return false
      const itemDate = new Date(item.date)
      itemDate.setHours(0, 0, 0, 0)
      const isPast = itemDate < today
      return applyStatusFilter(item, isPast) && applyChannelFilter(item)
    })
  }

  // Calendar calculations
  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const monthName = viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })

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
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const days: (Date | null)[] = []
    for (let i = 0; i < firstDay.getDay(); i++) days.push(null)
    for (let d = 1; d <= lastDay.getDate(); d++) days.push(new Date(year, month, d))
    return days
  }, [year, month])

  const navigateMonth = (direction: number) => {
    const newMonth = new Date(year, month + direction, 1)
    setViewDate(newMonth)
  }

  // List view data
  const listContent = useMemo(() => {
    return filteredContent
      .filter(c => {
        const contentDate = new Date(c.date)
        return contentDate.getMonth() === month && contentDate.getFullYear() === year
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }, [filteredContent, month, year])

  // Actions
  const handleDelete = async (id: string) => {
    if (!confirm("Delete this content?")) return
    setDeletingId(id)
    try {
      const response = await fetch(`/api/content?id=${id}`, { method: "DELETE" })
      if (response.ok) setContent(content.filter(c => c.id !== id))
    } catch (error) {
      console.error("Error deleting:", error)
    } finally {
      setDeletingId(null)
    }
  }

  const handleGenerateContent = async (id: string) => {
    setGeneratingId(id)
    try {
      const response = await fetch("/api/generate/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId: id }),
      })
      if (response.ok) {
        const data = await response.json()
        setContent(prev => prev.map(c =>
          c.id === id ? { ...c, liDraft: data.liDraft, xDraft: data.xDraft, status: "draft" } : c
        ))
      }
    } catch (error) {
      console.error("Error generating:", error)
    } finally {
      setGeneratingId(null)
    }
  }

  const handleUpdateStatus = async (id: string, status: ContentItem["status"]) => {
    try {
      const response = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      })
      if (response.ok) setContent(content.map(c => c.id === id ? { ...c, status } : c))
    } catch (error) {
      console.error("Error updating status:", error)
    }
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
    } catch (error) {
      console.error("Error saving:", error)
    }
  }

  const getArchiveLabel = (item: ContentItem) => {
    if (item.status === "published") return "Completed"
    if (item.status === "scheduled") return "Scheduled"
    if (item.status === "ready") return "Expired"
    if (item.status === "draft") return "Stale"
    return "Missed"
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
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground">Visual overview of your content schedule</p>
        </div>
        <div className="flex gap-1">
          <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="icon" onClick={() => setViewMode("list")}>
            <List className="h-4 w-4" />
          </Button>
          <Button variant={viewMode === "calendar" ? "secondary" : "ghost"} size="icon" onClick={() => setViewMode("calendar")}>
            <CalendarDays className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterMode === "selected" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("selected")}>
            <Check className="mr-2 h-4 w-4" />Selected<Badge variant="outline" className="ml-2">{stats.selected}</Badge>
          </Button>
          <Button variant={filterMode === "draft" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("draft")}>
            Draft<Badge variant="outline" className="ml-2">{stats.draft}</Badge>
          </Button>
          <Button variant={filterMode === "ready" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("ready")}>
            Ready<Badge variant="outline" className="ml-2">{stats.ready}</Badge>
          </Button>
          <Button variant={filterMode === "scheduled" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("scheduled")}>
            Scheduled<Badge variant="outline" className="ml-2">{stats.scheduled}</Badge>
          </Button>
          <Button variant={filterMode === "published" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("published")}>
            Published<Badge variant="outline" className="ml-2">{stats.published}</Badge>
          </Button>
          <Button variant={filterMode === "archived" ? "secondary" : "ghost"} size="sm" onClick={() => navigateToFilter("archived")}>
            <Archive className="mr-2 h-4 w-4" />Archived<Badge variant="outline" className="ml-2">{stats.archived}</Badge>
          </Button>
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
            Filter calendar by target platform. Each platform has its own content stream.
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

      {/* Channel Filter */}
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

      {/* Month Navigation */}
      <div className="mb-6 flex items-center justify-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigateMonth(-1)} disabled={new Date(year, month, 1) <= minCalendarMonth}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-lg font-medium min-w-[180px] text-center">{monthName}</h2>
        <Button variant="ghost" size="icon" onClick={() => navigateMonth(1)} disabled={new Date(year, month, 1) >= maxCalendarMonth}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Day Detail Modal - Full Screen */}
      {selectedDate && (() => {
        const dayItems = getContentForDate(selectedDate)
        const dayStats = {
          total: dayItems.length,
          selected: dayItems.filter(i => i.status === "selected").length,
          draft: dayItems.filter(i => i.status === "draft").length,
          ready: dayItems.filter(i => i.status === "ready").length,
        }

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
              </div>
              <div className="flex gap-2">
                {dayStats.selected > 0 && (
                  <Button size="sm" onClick={handleGenerateAllForDay} disabled={generatingId !== null}>
                    <Sparkles className="mr-2 h-4 w-4" />Generate All ({dayStats.selected})
                  </Button>
                )}
                {dayStats.draft > 0 && (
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
                </div>
              ) : (
                <div className="space-y-4">
                  {dayItems.map(item => (
                    <Card key={item.id} className="overflow-hidden">
                      <div className="flex">
                        {/* Left: Topic Info */}
                        <div className="w-1/3 p-4 border-r bg-muted/20">
                          <div className="flex items-start justify-between mb-2">
                            <Badge className={`${statusColors[item.status]} text-xs`}>
                              {filterMode === "archived" ? getArchiveLabel(item) : item.status}
                            </Badge>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)} disabled={deletingId === item.id} className="h-6 w-6 p-0">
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
                              <Button size="sm" className="w-full" onClick={() => router.push(`/content?schedule=${item.id}`)}>
                                <Send className="mr-2 h-3 w-3" />Schedule Post
                              </Button>
                            )}
                            {(item.liDraft || item.xDraft) && (
                              <Button size="sm" variant="outline" className="w-full" onClick={() => setEditingItem(item)}>
                                <PenLine className="mr-2 h-3 w-3" />Edit Content
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Right: Content Preview - Respects channel filter */}
                        <div className={`flex-1 p-4 grid gap-4 ${channelFilter === "linkedin" || channelFilter === "twitter" ? "grid-cols-1" : "grid-cols-2"}`}>
                          {/* LinkedIn - Show when: all, linkedin, both, none */}
                          {(channelFilter === "all" || channelFilter === "linkedin" || channelFilter === "both" || channelFilter === "none") && (
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <div className="h-6 w-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold">in</div>
                                <span className="text-sm font-medium">LinkedIn</span>
                                {item.liDraft && <span className="text-xs text-muted-foreground">({item.liDraft.length} chars)</span>}
                              </div>
                              {item.liDraft ? (
                                <div className="bg-muted/30 rounded-lg p-3 text-sm h-40 overflow-y-auto whitespace-pre-wrap">{item.liDraft}</div>
                              ) : (
                                <div className="bg-muted/30 rounded-lg p-3 h-40 flex items-center justify-center text-sm text-muted-foreground italic">Not generated yet</div>
                              )}
                            </div>
                          )}

                          {/* Twitter - Show when: all, twitter, both, none */}
                          {(channelFilter === "all" || channelFilter === "twitter" || channelFilter === "both" || channelFilter === "none") && (
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <div className="h-6 w-6 rounded-full bg-black flex items-center justify-center text-white text-[10px] font-bold">X</div>
                                <span className="text-sm font-medium">Twitter/X</span>
                                {item.xDraft && <span className="text-xs text-muted-foreground">({item.xDraft.length} chars)</span>}
                              </div>
                              {item.xDraft ? (
                                <div className="bg-muted/30 rounded-lg p-3 text-sm h-40 overflow-y-auto whitespace-pre-wrap">{item.xDraft}</div>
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
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Edit Content</h3>
                <Button variant="ghost" size="sm" onClick={() => setEditingItem(null)}><X className="h-4 w-4" /></Button>
              </div>
              <p className="text-sm text-muted-foreground mb-4">{editingItem.topic}</p>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">LinkedIn Draft</label>
                  <textarea className="mt-1 w-full h-48 rounded-md border bg-background p-3 text-sm" value={editingItem.liDraft} onChange={(e) => setEditingItem({ ...editingItem, liDraft: e.target.value })} />
                  <p className="mt-1 text-xs text-muted-foreground">{editingItem.liDraft?.length || 0} characters</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Twitter/X Draft</label>
                  <textarea className="mt-1 w-full h-32 rounded-md border bg-background p-3 text-sm" value={editingItem.xDraft} onChange={(e) => setEditingItem({ ...editingItem, xDraft: e.target.value })} />
                  <p className="mt-1 text-xs text-muted-foreground">{editingItem.xDraft?.length || 0} characters</p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setEditingItem(null)}>Cancel</Button>
                  <Button onClick={handleSaveEdit}><Check className="mr-1 h-4 w-4" />Save</Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {viewMode === "calendar" ? (
        /* Calendar Grid */
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => (
                <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2 border-b">{day}</div>
              ))}
              {calendarDays.map((date, index) => {
                if (!date) return <div key={`empty-${index}`} className="min-h-[120px] bg-muted/20" />
                const dateStr = date.toISOString().split("T")[0]
                const dayContent = filteredContent.filter(c => c.date === dateStr)
                const isCurrentDay = date.toDateString() === new Date().toDateString()
                const isPast = date < today
                const isFuture = date > maxAllowedDate

                return (
                  <div
                    key={dateStr}
                    onClick={() => setSelectedDate(dateStr)}
                    className={`min-h-[120px] border p-2 cursor-pointer transition-colors hover:bg-accent/50 ${
                      isCurrentDay ? "border-primary bg-primary/5" : isPast ? "bg-muted/30" : isFuture ? "bg-muted/20 opacity-60" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm ${isCurrentDay ? "font-bold text-primary" : isPast ? "text-muted-foreground" : ""}`}>{date.getDate()}</span>
                      {dayContent.length > 0 && <Badge variant="secondary" className="text-[10px] h-5">{dayContent.length}</Badge>}
                    </div>
                    <div className="space-y-1">
                      {dayContent.slice(0, 3).map(item => (
                        <div key={item.id} className={`px-1.5 py-0.5 rounded text-[10px] truncate ${statusColors[item.status]}`} title={item.topic}>
                          {item.topic.substring(0, 18)}...
                        </div>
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
        /* List View */
        <Card>
          <CardContent className="p-4">
            {listContent.length === 0 ? (
              <div className="py-12 text-center">
                <PenLine className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground">No content for {monthName}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {listContent.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border p-4 cursor-pointer hover:bg-accent/50"
                    onClick={() => setSelectedDate(item.date)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[50px]">
                        <p className="text-sm font-medium">{new Date(item.date).toLocaleDateString("en-US", { weekday: "short" })}</p>
                        <p className="text-2xl font-bold">{new Date(item.date).getDate()}</p>
                      </div>
                      <div>
                        <p className="font-medium">{item.topic}</p>
                        <p className="text-sm text-muted-foreground">{getPillarName(item.pillarId)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.liDraft && <div className="h-5 w-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-[8px] font-bold">in</div>}
                      {item.xDraft && <div className="h-5 w-5 rounded-full bg-black flex items-center justify-center text-white text-[8px] font-bold">X</div>}
                      <Badge className={statusColors[item.status]}>{filterMode === "archived" ? getArchiveLabel(item) : item.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
