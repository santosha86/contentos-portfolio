"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil, X, Loader2, Check, Trash2, BarChart3 } from "lucide-react"
import Link from "next/link"
import { Pillar, Schedule } from "@/lib/sheets"

export default function PillarsPage() {
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [schedule, setSchedule] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [editingPillar, setEditingPillar] = useState<Pillar | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newPillar, setNewPillar] = useState<Partial<Pillar>>({
    id: "",
    name: "",
    description: "",
    exampleTopics: "",
    hashtags: "",
  })
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const [pillarsRes, scheduleRes] = await Promise.all([
        fetch("/api/pillars"),
        fetch("/api/schedule"),
      ])

      const pillarsData = await pillarsRes.json()
      const scheduleData = await scheduleRes.json()

      setPillars(pillarsData)
      setSchedule(scheduleData)
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const getScheduleForPillar = (pillarId: string) => {
    return schedule
      .filter(s => s.pillarId === pillarId)
      .map(s => s.day)
  }

  const handleSaveEdit = async () => {
    if (!editingPillar) return

    try {
      const response = await fetch("/api/pillars", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingPillar),
      })

      if (response.ok) {
        setPillars(pillars.map(p =>
          p.id === editingPillar.id ? editingPillar : p
        ))
        setEditingPillar(null)
      }
    } catch (error) {
      console.error("Error updating pillar:", error)
    }
  }

  const handleCreatePillar = async () => {
    if (!newPillar.id || !newPillar.name) return

    try {
      const response = await fetch("/api/pillars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPillar),
      })

      if (response.ok) {
        await fetchData() // Refresh the list
        setIsCreating(false)
        setNewPillar({
          id: "",
          name: "",
          description: "",
          exampleTopics: "",
          hashtags: "",
        })
      }
    } catch (error) {
      console.error("Error creating pillar:", error)
    }
  }

  const handleDeletePillar = async (id: string) => {
    if (!confirm("Are you sure you want to delete this pillar? This action cannot be undone.")) {
      return
    }

    setDeletingId(id)
    try {
      const response = await fetch(`/api/pillars?id=${id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setPillars(pillars.filter(p => p.id !== id))
      } else {
        alert("Failed to delete pillar")
      }
    } catch (error) {
      console.error("Error deleting pillar:", error)
      alert("Failed to delete pillar")
    } finally {
      setDeletingId(null)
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
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Themes</h1>
          <p className="text-muted-foreground">
            Manage your content themes and weekly schedule
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/pillars/review">
            <Button variant="outline">
              <BarChart3 className="mr-2 h-4 w-4" />
              Monthly Review
            </Button>
          </Link>
          <Button onClick={() => setIsCreating(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Theme
          </Button>
        </div>
      </div>

      {/* Create New Theme Modal */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Create New Theme</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setIsCreating(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">ID</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                    placeholder="P5"
                    value={newPillar.id}
                    onChange={(e) => setNewPillar({ ...newPillar, id: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Name</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                    placeholder="Pillar Name"
                    value={newPillar.name}
                    onChange={(e) => setNewPillar({ ...newPillar, name: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  rows={2}
                  placeholder="What this pillar covers..."
                  value={newPillar.description}
                  onChange={(e) => setNewPillar({ ...newPillar, description: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Example Topics</label>
                <textarea
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  rows={2}
                  placeholder="Topic ideas for this pillar..."
                  value={newPillar.exampleTopics}
                  onChange={(e) => setNewPillar({ ...newPillar, exampleTopics: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Hashtags</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  placeholder="#AI #ML #Tech"
                  value={newPillar.hashtags}
                  onChange={(e) => setNewPillar({ ...newPillar, hashtags: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreating(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreatePillar}>
                  <Check className="mr-1 h-4 w-4" />
                  Create Pillar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Pillar Modal */}
      {editingPillar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Edit Pillar</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setEditingPillar(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">ID</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                    value={editingPillar.id}
                    disabled
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Name</label>
                  <input
                    type="text"
                    className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                    value={editingPillar.name}
                    onChange={(e) => setEditingPillar({ ...editingPillar, name: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  rows={2}
                  value={editingPillar.description}
                  onChange={(e) => setEditingPillar({ ...editingPillar, description: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Example Topics</label>
                <textarea
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  rows={2}
                  value={editingPillar.exampleTopics}
                  onChange={(e) => setEditingPillar({ ...editingPillar, exampleTopics: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Hashtags</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                  value={editingPillar.hashtags}
                  onChange={(e) => setEditingPillar({ ...editingPillar, hashtags: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingPillar(null)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveEdit}>
                  <Check className="mr-1 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Themes List */}
      {pillars.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-lg font-medium">No themes configured</p>
            <p className="text-sm text-muted-foreground mb-4">
              Add content themes to organize your strategy
            </p>
            <Button onClick={() => setIsCreating(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Theme
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pillars.map((pillar) => {
            const pillarSchedule = getScheduleForPillar(pillar.id)
            return (
              <Card key={pillar.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 font-mono font-bold text-primary">
                        {pillar.id}
                      </div>
                      <div>
                        <CardTitle>{pillar.name}</CardTitle>
                        <CardDescription>{pillar.description}</CardDescription>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingPillar(pillar)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeletePillar(pillar.id)}
                        disabled={deletingId === pillar.id}
                      >
                        {deletingId === pillar.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-destructive" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Schedule:</span>
                      {pillarSchedule.length > 0 ? (
                        pillarSchedule.map((day) => (
                          <Badge key={day} variant="secondary">
                            {day}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">Not scheduled</span>
                      )}
                    </div>
                    {pillar.hashtags && (
                      <p className="text-sm text-muted-foreground">{pillar.hashtags}</p>
                    )}
                  </div>
                  {pillar.exampleTopics && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-xs text-muted-foreground">Example Topics:</p>
                      <p className="text-sm mt-1">{pillar.exampleTopics}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Weekly Schedule Matrix */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Weekly Schedule</CardTitle>
          <CardDescription>Content pillar rotation for each day</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => {
              const daySchedule = schedule.find(s => s.day === day)
              const pillar = daySchedule ? pillars.find(p => p.id === daySchedule.pillarId) : null
              const isOff = !daySchedule || daySchedule.pillarId === "OFF" || !daySchedule.pillarId

              return (
                <div
                  key={day}
                  className={`rounded-lg border p-3 text-center ${
                    isOff ? "opacity-50" : ""
                  }`}
                >
                  <p className="mb-2 text-sm font-medium">{day}</p>
                  {isOff ? (
                    <Badge variant="outline">OFF</Badge>
                  ) : (
                    <div>
                      <Badge>{pillar?.id || daySchedule?.pillarId}</Badge>
                      {daySchedule?.angleId && (
                        <p className="mt-1 text-xs text-muted-foreground">{daySchedule.angleId}</p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
