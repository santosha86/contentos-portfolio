"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { StepNavigation } from "@/components/onboarding/step-navigation"
import { cn } from "@/lib/utils"
import { AlertCircle, Calendar, Check, ChevronDown, Settings2 } from "lucide-react"
import { Pillar } from "@/lib/sheets"

const DAYS = [
  { id: "Monday", short: "Mon", label: "Monday" },
  { id: "Tuesday", short: "Tue", label: "Tuesday" },
  { id: "Wednesday", short: "Wed", label: "Wednesday" },
  { id: "Thursday", short: "Thu", label: "Thursday" },
  { id: "Friday", short: "Fri", label: "Friday" },
  { id: "Saturday", short: "Sat", label: "Saturday" },
  { id: "Sunday", short: "Sun", label: "Sunday" },
]

const FREQUENCY_OPTIONS = [
  { id: "daily", label: "Daily", description: "Post every day", days: DAYS.map(d => d.id) },
  { id: "weekdays", label: "Weekdays", description: "Monday to Friday", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] },
  { id: "3x-week", label: "3x per week", description: "Monday, Wednesday, Friday", days: ["Monday", "Wednesday", "Friday"] },
  { id: "2x-week", label: "2x per week", description: "Tuesday and Thursday", days: ["Tuesday", "Thursday"] },
  { id: "custom", label: "Custom", description: "Choose your own days", days: [] },
]

interface DayAssignment {
  day: string
  pillarId: string
}

export default function OnboardingSchedulePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [selectedFrequency, setSelectedFrequency] = useState<string>("3x-week")
  const [selectedDays, setSelectedDays] = useState<string[]>(["Monday", "Wednesday", "Friday"])
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [dayAssignments, setDayAssignments] = useState<DayAssignment[]>([])
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Load existing schedule and pillars
  useEffect(() => {
    async function loadData() {
      try {
        const [scheduleRes, pillarsRes] = await Promise.all([
          fetch("/api/schedule"),
          fetch("/api/pillars"),
        ])

        if (pillarsRes.ok) {
          const pillarsData = await pillarsRes.json()
          setPillars(pillarsData)
        }

        if (scheduleRes.ok) {
          const data = await scheduleRes.json()
          if (data.schedule && data.schedule.length > 0) {
            const days = data.schedule.map((s: { day: string }) => s.day)
            setSelectedDays(days)
            // Set day assignments
            setDayAssignments(
              data.schedule.map((s: { day: string; pillarId: string }) => ({
                day: s.day,
                pillarId: s.pillarId || "",
              }))
            )
            // Try to match a preset
            const matchingPreset = FREQUENCY_OPTIONS.find(
              f => f.id !== "custom" &&
              f.days.length === days.length &&
              f.days.every(d => days.includes(d))
            )
            setSelectedFrequency(matchingPreset?.id || "custom")
          }
        }
      } catch (err) {
        console.error("Failed to load data:", err)
      } finally {
        setInitialLoading(false)
      }
    }
    loadData()
  }, [])

  const handleFrequencyChange = (frequencyId: string) => {
    setSelectedFrequency(frequencyId)
    const option = FREQUENCY_OPTIONS.find(f => f.id === frequencyId)
    if (option && option.id !== "custom") {
      setSelectedDays(option.days)
      // Auto-assign pillars in rotation
      const newAssignments = option.days.map((day, idx) => ({
        day,
        pillarId: pillars[idx % pillars.length]?.id || "",
      }))
      setDayAssignments(newAssignments)
    }
  }

  const toggleDay = (dayId: string) => {
    setSelectedFrequency("custom")
    setSelectedDays(prev => {
      if (prev.includes(dayId)) {
        // Remove day and its assignment
        setDayAssignments(a => a.filter(da => da.day !== dayId))
        return prev.filter(d => d !== dayId)
      } else {
        // Add day with auto-assigned pillar
        const pillarIndex = prev.length % pillars.length
        setDayAssignments(a => [
          ...a,
          { day: dayId, pillarId: pillars[pillarIndex]?.id || "" },
        ])
        return [...prev, dayId]
      }
    })
  }

  const assignPillarToDay = (day: string, pillarId: string) => {
    setDayAssignments(prev => {
      const existing = prev.find(a => a.day === day)
      if (existing) {
        return prev.map(a => a.day === day ? { ...a, pillarId } : a)
      }
      return [...prev, { day, pillarId }]
    })
  }

  const getPillarForDay = (day: string) => {
    return dayAssignments.find(a => a.day === day)?.pillarId || ""
  }

  const handleNext = async () => {
    setError("")

    if (selectedDays.length === 0) {
      setError("Please select at least one posting day")
      return
    }

    setLoading(true)
    try {
      // Build schedule with assignments
      const scheduleData = selectedDays.map(day => ({
        day,
        pillarId: getPillarForDay(day) || (pillars[0]?.id || ""),
      }))

      const res = await fetch("/api/onboarding/schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: selectedDays, schedule: scheduleData }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "Failed to save schedule")
        return
      }

      router.push("/onboarding/voice")
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const isValid = selectedDays.length > 0

  if (initialLoading) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Loading...</div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">When do you want to post?</CardTitle>
          <CardDescription>
            Choose your posting frequency. You can always adjust this later.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Frequency presets */}
          <div className="space-y-3">
            <Label>Posting frequency</Label>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {FREQUENCY_OPTIONS.filter(f => f.id !== "custom").map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleFrequencyChange(option.id)}
                  className={cn(
                    "flex flex-col items-start rounded-lg border p-3 text-left transition-colors",
                    selectedFrequency === option.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <span className="font-medium">{option.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Day selector */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Select days
            </Label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const isSelected = selectedDays.includes(day.id)
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleDay(day.id)}
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-lg border text-sm font-medium transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    {isSelected ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      day.short
                    )}
                  </button>
                )
              })}
            </div>
            <p className="text-sm text-muted-foreground">
              {selectedDays.length === 0
                ? "No days selected"
                : `Posting on ${selectedDays.length} day${selectedDays.length > 1 ? "s" : ""} per week`}
            </p>
          </div>

          {/* Advanced: Theme assignments */}
          {pillars.length > 0 && selectedDays.length > 0 && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <Settings2 className="h-4 w-4" />
                {showAdvanced ? "Hide" : "Show"} theme assignments
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    showAdvanced && "rotate-180"
                  )}
                />
              </button>

              {showAdvanced && (
                <div className="rounded-lg border p-4 space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Assign specific themes to each day (themes will rotate automatically if not set)
                  </p>
                  {selectedDays.map(day => (
                    <div key={day} className="flex items-center gap-3">
                      <span className="w-24 text-sm font-medium">{day}</span>
                      <select
                        value={getPillarForDay(day)}
                        onChange={(e) => assignPillarToDay(day, e.target.value)}
                        className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="">Auto (rotating)</option>
                        {pillars.map(pillar => (
                          <option key={pillar.id} value={pillar.id}>
                            {pillar.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <StepNavigation
            currentStep="schedule"
            onNext={handleNext}
            loading={loading}
            disabled={!isValid}
            showSkip={true}
          />
        </CardContent>
      </Card>
    </div>
  )
}
