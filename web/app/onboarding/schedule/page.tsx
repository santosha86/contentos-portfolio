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
import { AlertCircle, Calendar, Check, ChevronDown, Settings2, Layers, Split } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pillar } from "@/lib/sheets"

// Platform types
type PlatformStrategy = "same" | "different"
type PlatformFilter = "all" | "linkedin" | "twitter"

// Days of the week - can be reordered based on locale
const ALL_DAYS = [
  { id: "Sunday", short: "Sun", label: "Sunday" },
  { id: "Monday", short: "Mon", label: "Monday" },
  { id: "Tuesday", short: "Tue", label: "Tuesday" },
  { id: "Wednesday", short: "Wed", label: "Wednesday" },
  { id: "Thursday", short: "Thu", label: "Thursday" },
  { id: "Friday", short: "Fri", label: "Friday" },
  { id: "Saturday", short: "Sat", label: "Saturday" },
]

// Detect if user is in Middle East region (Sun-Thu work week)
function isMiddleEastLocale(): boolean {
  if (typeof window === "undefined") return false
  const locale = navigator.language || "en-US"
  // Middle East locales: Arabic, Hebrew, Persian
  const middleEastLocales = ["ar", "he", "fa", "ur"]
  const langCode = locale.split("-")[0].toLowerCase()
  return middleEastLocales.includes(langCode)
}

// Get days ordered by locale (Sunday first for Middle East, Monday first otherwise)
function getDaysForLocale(isMELocale: boolean) {
  if (isMELocale) {
    return ALL_DAYS // Sunday first
  }
  // Monday first (standard Western)
  return [...ALL_DAYS.slice(1), ALL_DAYS[0]]
}

// Get weekdays based on locale
function getWeekdays(isMELocale: boolean) {
  if (isMELocale) {
    // Middle East: Sunday to Thursday
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"]
  }
  // Western: Monday to Friday
  return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
}

// Get frequency options based on locale
function getFrequencyOptions(isMELocale: boolean, days: typeof ALL_DAYS) {
  const weekdays = getWeekdays(isMELocale)
  const weekdayDesc = isMELocale ? "Sunday to Thursday" : "Monday to Friday"
  const option3x = isMELocale
    ? { days: ["Sunday", "Tuesday", "Thursday"], desc: "Sunday, Tuesday, Thursday" }
    : { days: ["Monday", "Wednesday", "Friday"], desc: "Monday, Wednesday, Friday" }

  return [
    { id: "daily", label: "Daily", description: "Post every day", days: days.map(d => d.id) },
    { id: "weekdays", label: "Weekdays", description: weekdayDesc, days: weekdays },
    { id: "3x-week", label: "3x per week", description: option3x.desc, days: option3x.days },
    { id: "2x-week", label: "2x per week", description: "Tuesday and Thursday", days: ["Tuesday", "Thursday"] },
    { id: "custom", label: "Custom", description: "Choose your own days", days: [] },
  ]
}

interface DayAssignment {
  day: string
  pillarId: string
}

export default function OnboardingSchedulePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [pillars, setPillars] = useState<Pillar[]>([])
  const [dayAssignments, setDayAssignments] = useState<DayAssignment[]>([])
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [platformStrategy, setPlatformStrategy] = useState<PlatformStrategy>("same")
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all")

  // Locale-aware settings
  const [isMELocale, setIsMELocale] = useState(false)
  const DAYS = getDaysForLocale(isMELocale)
  const FREQUENCY_OPTIONS = getFrequencyOptions(isMELocale, DAYS)

  // Set default days based on locale
  const defaultDays = isMELocale
    ? ["Sunday", "Tuesday", "Thursday"]
    : ["Monday", "Wednesday", "Friday"]
  const [selectedFrequency, setSelectedFrequency] = useState<string>("3x-week")
  const [selectedDays, setSelectedDays] = useState<string[]>(defaultDays)

  // Detect locale on mount
  useEffect(() => {
    const meLocale = isMiddleEastLocale()
    setIsMELocale(meLocale)
    // Update default days based on locale
    if (meLocale) {
      setSelectedDays(["Sunday", "Tuesday", "Thursday"])
    }
  }, [])

  // Load existing schedule, pillars, and platform strategy
  useEffect(() => {
    async function loadData() {
      try {
        const [scheduleRes, pillarsRes, userRes] = await Promise.all([
          fetch("/api/schedule"),
          fetch("/api/pillars"),
          fetch("/api/auth/me"),
        ])

        if (pillarsRes.ok) {
          const pillarsData = await pillarsRes.json()
          setPillars(pillarsData)
        }

        // Load platform strategy from user
        if (userRes.ok) {
          const userData = await userRes.json()
          if (userData.user?.platformStrategy) {
            setPlatformStrategy(userData.user.platformStrategy as PlatformStrategy)
          }
        }

        if (scheduleRes.ok) {
          const data = await scheduleRes.json()
          if (data && data.length > 0) {
            const days = data.map((s: { day: string }) => s.day)
            setSelectedDays(days)
            // Set day assignments
            setDayAssignments(
              data.map((s: { day: string; pillarId: string }) => ({
                day: s.day,
                pillarId: s.pillarId || "",
              }))
            )
            // Try to match a preset
            const matchingPreset = FREQUENCY_OPTIONS.find(
              f => f.id !== "custom" &&
              f.days.length === days.length &&
              f.days.every((d: string) => days.includes(d))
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

          {/* Platform Tabs (only for "different" strategy) */}
          {platformStrategy === "different" && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
              <div className="flex items-center gap-2 mb-3">
                <Split className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium">Platform-Specific Schedule</span>
                <Badge variant="secondary" className="text-xs">Active</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Configure different posting schedules for each platform.
                LinkedIn typically needs 3-5 posts/week, while X/Twitter benefits from 1-5 posts/day.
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
                >
                  LinkedIn
                </Button>
                <Button
                  variant={platformFilter === "twitter" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPlatformFilter("twitter")}
                >
                  X / Twitter
                </Button>
              </div>
              {platformFilter !== "all" && (
                <p className="mt-3 text-xs text-blue-600 dark:text-blue-400">
                  {platformFilter === "linkedin"
                    ? "Tip: LinkedIn posts perform best on weekday mornings (Tue-Thu)."
                    : "Tip: X/Twitter rewards consistency. Consider posting multiple times per day."}
                </p>
              )}
            </div>
          )}

          {/* Frequency presets */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Posting frequency</Label>
              {selectedFrequency === "custom" && (
                <Badge variant="outline" className="text-xs">
                  Custom schedule
                </Badge>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {FREQUENCY_OPTIONS.filter(f => f.id !== "custom").map((option) => {
                const isSelected = selectedFrequency === option.id
                const isMatching = option.days.length === selectedDays.length &&
                  option.days.every(d => selectedDays.includes(d))
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleFrequencyChange(option.id)}
                    className={cn(
                      "flex flex-col items-start rounded-lg border p-3 text-left transition-colors",
                      isSelected && isMatching
                        ? "border-primary bg-primary/5"
                        : isMatching
                          ? "border-primary/50 bg-primary/5"
                          : "border-border hover:border-primary/50"
                    )}
                  >
                    <span className="font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                )
              })}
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
