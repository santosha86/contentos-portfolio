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
import { Alert, AlertDescription } from "@/components/ui/alert"
import { StepNavigation } from "@/components/onboarding/step-navigation"
import { PERSONAS, type PersonaType } from "@/lib/onboarding"
import { cn } from "@/lib/utils"
import { AlertCircle, Lightbulb, Hammer, Briefcase, Check, Sparkles, Bot, Star, Loader2, Layers, Split } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

// Platform strategy type
type PlatformStrategy = "same" | "different"

// Map icon names to components
const IconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Lightbulb,
  Hammer,
  Briefcase,
  Star,
}

// Profile data for AI analysis
interface ProfileData {
  profession?: string
  industry?: string
  goals?: string
  bio?: string
  experienceYears?: number
  targetAudience?: string
}

// AI persona analysis result
interface AIPersonaResult {
  type: PersonaType
  confidence: number
  reasoning: string
}

// Recommend persona based on user profile (fallback)
function recommendPersona(profile: ProfileData | null): PersonaType | null {
  if (!profile) return null

  const text = [
    profile.profession || "",
    profile.industry || "",
    profile.goals || "",
    profile.bio || "",
  ].join(" ").toLowerCase()

  // Builder keywords
  const builderKeywords = [
    "founder", "indie", "hacker", "startup", "building", "product", "saas",
    "entrepreneur", "bootstrapped", "maker", "developer", "engineer", "coding",
    "shipping", "launch", "mvp", "side project", "solopreneur"
  ]

  // Thought leader keywords
  const thoughtLeaderKeywords = [
    "executive", "director", "vp", "head of", "ceo", "cto", "cfo", "cmo",
    "leader", "leadership", "strategy", "consulting", "advisor", "expert",
    "speaker", "thought leadership", "influence", "industry", "trends"
  ]

  // Career professional keywords
  const careerKeywords = [
    "career", "job", "professional", "growth", "skills", "network",
    "manager", "senior", "mid-level", "corporate", "employee", "team",
    "promotion", "visibility", "personal brand"
  ]

  // Count keyword matches
  let builderScore = 0
  let thoughtLeaderScore = 0
  let careerScore = 0

  builderKeywords.forEach(kw => {
    if (text.includes(kw)) builderScore++
  })

  thoughtLeaderKeywords.forEach(kw => {
    if (text.includes(kw)) thoughtLeaderScore++
  })

  careerKeywords.forEach(kw => {
    if (text.includes(kw)) careerScore++
  })

  // Return highest scoring persona
  const maxScore = Math.max(builderScore, thoughtLeaderScore, careerScore)
  if (maxScore === 0) return null

  if (builderScore === maxScore) return "builder"
  if (thoughtLeaderScore === maxScore) return "thought-leader"
  return "career-professional"
}

export default function OnboardingPersonaPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [aiAnalyzing, setAiAnalyzing] = useState(false)
  const [error, setError] = useState("")
  const [selectedPersona, setSelectedPersona] = useState<PersonaType | null>(null)
  const [recommendedPersona, setRecommendedPersona] = useState<PersonaType | null>(null)
  const [aiPersona, setAiPersona] = useState<AIPersonaResult | null>(null)
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [platformStrategy, setPlatformStrategy] = useState<PlatformStrategy>("same")

  // Load existing persona selection and profile on mount
  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me")
        if (res.ok) {
          const { user, profile: userProfile } = await res.json()
          setProfile(userProfile)
          if (user?.persona) {
            setSelectedPersona(user.persona as PersonaType)
          }
          // Load platform strategy if set
          if (user?.platformStrategy) {
            setPlatformStrategy(user.platformStrategy as PlatformStrategy)
          }
          // Recommend persona based on profile (fallback)
          const recommended = recommendPersona(userProfile)
          setRecommendedPersona(recommended)
          // Auto-select recommended if no selection yet
          if (!user?.persona && recommended) {
            setSelectedPersona(recommended)
          }
        }
      } catch (err) {
        console.error("Failed to load user:", err)
      } finally {
        setInitialLoading(false)
      }
    }
    loadUser()
  }, [])

  // Run AI persona analysis
  const runAIAnalysis = async () => {
    if (!profile?.profession || !profile?.industry) {
      setError("Profile data is missing. Please complete your profile first.")
      return
    }

    setAiAnalyzing(true)
    setError("")

    try {
      const res = await fetch("/api/agents/analyze-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            profession: profile.profession,
            industry: profile.industry,
            experience: profile.experienceYears,
            goals: profile.goals || "Build personal brand",
            bio: profile.bio,
            targetAudience: profile.targetAudience,
          },
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "AI analysis failed")
        return
      }

      const result = await res.json()
      if (result.success && result.persona) {
        setAiPersona(result.persona)
        setSelectedPersona(result.persona.type as PersonaType)
      }
    } catch (err) {
      console.error("AI analysis error:", err)
      setError("Failed to run AI analysis. Using fallback recommendation.")
    } finally {
      setAiAnalyzing(false)
    }
  }

  const handleNext = async () => {
    setError("")

    if (!selectedPersona) {
      setError("Please select a persona to continue")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/onboarding/persona", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: selectedPersona,
          platformStrategy: platformStrategy,
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "Failed to save persona")
        return
      }

      router.push("/onboarding/themes")
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Loading...</div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold">How do you want to show up?</h1>
        <p className="mt-2 text-muted-foreground">
          Choose the persona that best matches your content goals
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* AI Analysis Section */}
      <Card className="mb-6 border-primary/30 bg-primary/5">
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-medium">AI-Powered Recommendation</p>
              <p className="text-sm text-muted-foreground">
                {aiPersona
                  ? `${aiPersona.confidence}% confident: ${aiPersona.reasoning}`
                  : "Let AI analyze your profile to suggest the best persona"
                }
              </p>
            </div>
          </div>
          <Button
            onClick={runAIAnalysis}
            disabled={aiAnalyzing || !profile?.profession}
            variant={aiPersona ? "outline" : "default"}
            size="sm"
          >
            {aiAnalyzing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : aiPersona ? (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Re-analyze
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze Profile
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PERSONAS.map((persona) => {
          const IconComponent = IconMap[persona.icon] || Lightbulb
          const isSelected = selectedPersona === persona.id
          const isAIRecommended = aiPersona?.type === persona.id
          const isRecommended = recommendedPersona === persona.id && !aiPersona

          return (
            <Card
              key={persona.id}
              className={cn(
                "cursor-pointer transition-all hover:border-primary/50 relative",
                isSelected && "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background",
                isAIRecommended && !isSelected && "border-blue-500/50",
                isRecommended && !isSelected && !isAIRecommended && "border-yellow-500/50"
              )}
              onClick={() => setSelectedPersona(persona.id)}
            >
              {isAIRecommended && (
                <Badge
                  className="absolute -top-2 left-1/2 -translate-x-1/2 bg-blue-500 text-white hover:bg-blue-500"
                >
                  <Bot className="mr-1 h-3 w-3" />
                  AI Recommended ({aiPersona.confidence}%)
                </Badge>
              )}
              {isRecommended && !isAIRecommended && (
                <Badge
                  className="absolute -top-2 left-1/2 -translate-x-1/2 bg-yellow-500 text-yellow-950 hover:bg-yellow-500"
                >
                  <Sparkles className="mr-1 h-3 w-3" />
                  Suggested
                </Badge>
              )}
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-lg",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}
                  >
                    <IconComponent className="h-6 w-6" />
                  </div>
                  {isSelected && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <CardTitle className="mt-4 text-lg">{persona.name}</CardTitle>
                <CardDescription className="text-sm font-medium text-foreground/80">
                  {persona.tagline}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{persona.description}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Platform Strategy Selection */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Layers className="h-5 w-5" />
            Content Strategy Mode
          </CardTitle>
          <CardDescription>
            Choose how you want to manage content across LinkedIn and X/Twitter
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={platformStrategy}
            onValueChange={(value: string) => setPlatformStrategy(value as PlatformStrategy)}
            className="grid gap-4 md:grid-cols-2"
          >
            {/* Same Strategy Option */}
            <div className="relative">
              <RadioGroupItem
                value="same"
                id="strategy-same"
                className="peer sr-only"
              />
              <Label
                htmlFor="strategy-same"
                className={cn(
                  "flex cursor-pointer flex-col gap-2 rounded-lg border-2 p-4 transition-all",
                  "hover:border-primary/50",
                  platformStrategy === "same"
                    ? "border-primary bg-primary/5"
                    : "border-muted"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        platformStrategy === "same"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      )}
                    >
                      <Layers className="h-4 w-4" />
                    </div>
                    <span className="font-semibold">Same Strategy</span>
                  </div>
                  {platformStrategy === "same" && (
                    <Check className="h-5 w-5 text-primary" />
                  )}
                </div>
                <Badge variant="secondary" className="w-fit">Recommended</Badge>
                <p className="text-sm text-muted-foreground">
                  One unified content plan for both platforms. Your content is automatically adapted
                  for each platform&apos;s format and style. Simpler to manage.
                </p>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <li className="flex items-center gap-1">
                    <Check className="h-3 w-3 text-green-500" />
                    One set of content pillars
                  </li>
                  <li className="flex items-center gap-1">
                    <Check className="h-3 w-3 text-green-500" />
                    Single posting schedule
                  </li>
                  <li className="flex items-center gap-1">
                    <Check className="h-3 w-3 text-green-500" />
                    Content adapted per platform
                  </li>
                </ul>
              </Label>
            </div>

            {/* Different Strategy Option */}
            <div className="relative">
              <RadioGroupItem
                value="different"
                id="strategy-different"
                className="peer sr-only"
              />
              <Label
                htmlFor="strategy-different"
                className={cn(
                  "flex cursor-pointer flex-col gap-2 rounded-lg border-2 p-4 transition-all",
                  "hover:border-primary/50",
                  platformStrategy === "different"
                    ? "border-primary bg-primary/5"
                    : "border-muted"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        platformStrategy === "different"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      )}
                    >
                      <Split className="h-4 w-4" />
                    </div>
                    <span className="font-semibold">Different Strategy</span>
                  </div>
                  {platformStrategy === "different" && (
                    <Check className="h-5 w-5 text-primary" />
                  )}
                </div>
                <Badge variant="outline" className="w-fit">Power Users</Badge>
                <p className="text-sm text-muted-foreground">
                  Separate content streams for each platform. Customize pillars, posting frequency,
                  and voice tone per platform. Maximum control.
                </p>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <li className="flex items-center gap-1">
                    <Check className="h-3 w-3 text-blue-500" />
                    Customize pillars per platform
                  </li>
                  <li className="flex items-center gap-1">
                    <Check className="h-3 w-3 text-blue-500" />
                    Different posting cadence
                  </li>
                  <li className="flex items-center gap-1">
                    <Check className="h-3 w-3 text-blue-500" />
                    Separate content calendars
                  </li>
                </ul>
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      <div className="mt-8">
        <StepNavigation
          currentStep="persona"
          onNext={handleNext}
          loading={loading}
          disabled={!selectedPersona}
        />
      </div>
    </div>
  )
}
