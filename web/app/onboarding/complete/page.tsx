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
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { getPersona, type PersonaType, VOICE_TONES, VOICE_STYLES } from "@/lib/onboarding"
import {
  AlertCircle,
  Check,
  Sparkles,
  Calendar,
  FileText,
  Settings,
  Loader2,
  ArrowRight,
  User,
  Layers,
  Volume2,
  Edit,
} from "lucide-react"

interface SetupSummary {
  profile: {
    profession?: string
    industry?: string
    goals?: string
  }
  pillars: Array<{ id: string; name: string }>
  schedule: string[]
  voice: {
    tone?: string
    style?: string
    useEmojis?: boolean
  }
}

export default function OnboardingCompletePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [userName, setUserName] = useState("")
  const [persona, setPersona] = useState<PersonaType | null>(null)
  const [summary, setSummary] = useState<SetupSummary | null>(null)

  // Load user info and summary, then mark onboarding complete
  useEffect(() => {
    async function completeOnboarding() {
      try {
        // Load all data in parallel
        const [userRes, pillarsRes, scheduleRes, voiceRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/pillars"),
          fetch("/api/schedule"),
          fetch("/api/voice"),
        ])

        // Process user info
        if (userRes.ok) {
          const { user, profile } = await userRes.json()
          setUserName(user?.name || "")
          if (user?.persona) {
            setPersona(user.persona as PersonaType)
          }

          // Build summary
          const summaryData: SetupSummary = {
            profile: {
              profession: profile?.profession,
              industry: profile?.industry,
              goals: profile?.goals,
            },
            pillars: [],
            schedule: [],
            voice: {},
          }

          // Process pillars
          if (pillarsRes.ok) {
            const pillarsData = await pillarsRes.json()
            summaryData.pillars = pillarsData.map((p: { id: string; name: string }) => ({
              id: p.id,
              name: p.name,
            }))
          }

          // Process schedule
          if (scheduleRes.ok) {
            const scheduleData = await scheduleRes.json()
            summaryData.schedule = scheduleData.map((s: { day: string }) => s.day)
          }

          // Process voice
          if (voiceRes.ok) {
            const voiceData = await voiceRes.json()
            summaryData.voice = {
              tone: voiceData.voice?.tone,
              style: voiceData.voice?.style,
              useEmojis: voiceData.voice?.useEmojis === "true",
            }
          }

          setSummary(summaryData)
        }

        // Mark onboarding as complete
        const completeRes = await fetch("/api/onboarding/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })

        if (!completeRes.ok) {
          const result = await completeRes.json()
          setError(result.error || "Failed to complete onboarding")
        }
      } catch (err) {
        console.error("Failed to complete onboarding:", err)
        setError("An unexpected error occurred")
      } finally {
        setInitialLoading(false)
      }
    }
    completeOnboarding()
  }, [])

  const handleGoToDashboard = async () => {
    setLoading(true)
    router.push("/")
  }

  const personaInfo = persona ? getPersona(persona) : null

  if (initialLoading) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Finalizing your setup...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <div className="mt-4 text-center">
          <Button onClick={() => router.push("/")}>
            Go to Dashboard anyway
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">You&apos;re all set, {userName}!</CardTitle>
          <CardDescription>
            Your ContentOS account is ready to help you create amazing content
            {personaInfo && (
              <span> as a <span className="font-medium text-foreground">{personaInfo.name}</span></span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Setup Summary */}
          {summary && (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium">Your Setup Summary</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push("/onboarding/profile")}
                  className="gap-1 text-xs"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </Button>
              </div>
              <div className="space-y-4">
                {/* Profile */}
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">Profile</p>
                    <p className="text-sm text-muted-foreground truncate">
                      {summary.profile.profession || "Professional"}
                      {summary.profile.industry && ` in ${summary.profile.industry}`}
                    </p>
                  </div>
                  <Check className="h-4 w-4 text-green-500 shrink-0" />
                </div>

                {/* Content Pillars */}
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">Content Themes</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {summary.pillars.slice(0, 4).map((pillar) => (
                        <Badge key={pillar.id} variant="secondary" className="text-xs">
                          {pillar.name}
                        </Badge>
                      ))}
                      {summary.pillars.length > 4 && (
                        <Badge variant="outline" className="text-xs">
                          +{summary.pillars.length - 4} more
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Check className="h-4 w-4 text-green-500 shrink-0" />
                </div>

                {/* Schedule */}
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">Posting Schedule</p>
                    <p className="text-sm text-muted-foreground">
                      {summary.schedule.length > 0
                        ? `${summary.schedule.length} days/week: ${summary.schedule.slice(0, 3).map(d => d.slice(0, 3)).join(", ")}${summary.schedule.length > 3 ? "..." : ""}`
                        : "Not configured"}
                    </p>
                  </div>
                  {summary.schedule.length > 0 && <Check className="h-4 w-4 text-green-500 shrink-0" />}
                </div>

                {/* Voice */}
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Volume2 className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">Voice & Tone</p>
                    <p className="text-sm text-muted-foreground">
                      {summary.voice.tone
                        ? `${VOICE_TONES.find(t => t.id === summary.voice.tone)?.label || summary.voice.tone}${summary.voice.style ? `, ${VOICE_STYLES.find(s => s.id === summary.voice.style)?.label || summary.voice.style}` : ""}${summary.voice.useEmojis ? " with emojis" : ""}`
                        : "Default settings"}
                    </p>
                  </div>
                  {summary.voice.tone && <Check className="h-4 w-4 text-green-500 shrink-0" />}
                </div>
              </div>
            </div>
          )}

          {/* What's next */}
          <div className="rounded-lg border p-4">
            <h3 className="mb-3 font-medium">What you can do now:</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Generate your first content</p>
                  <p className="text-sm text-muted-foreground">
                    Create topics and draft posts with AI assistance
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Plan your content calendar</p>
                  <p className="text-sm text-muted-foreground">
                    Schedule and organize your posts
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <Settings className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Fine-tune in Settings</p>
                  <p className="text-sm text-muted-foreground">
                    Adjust your themes, schedule, and preferences anytime
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Button */}
          <Button
            onClick={handleGoToDashboard}
            className="w-full"
            size="lg"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading dashboard...
              </>
            ) : (
              <>
                Go to Dashboard
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Need help getting started?{" "}
            <a href="#" className="text-primary hover:underline">
              Check out our guides
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
