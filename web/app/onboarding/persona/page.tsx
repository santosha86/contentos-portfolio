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
import { AlertCircle, Lightbulb, Hammer, Briefcase, Check, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"

// Map icon names to components
const IconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Lightbulb,
  Hammer,
  Briefcase,
}

// Recommend persona based on user profile
function recommendPersona(profile: {
  profession?: string
  industry?: string
  goals?: string
  bio?: string
} | null): PersonaType | null {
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
  const [error, setError] = useState("")
  const [selectedPersona, setSelectedPersona] = useState<PersonaType | null>(null)
  const [recommendedPersona, setRecommendedPersona] = useState<PersonaType | null>(null)

  // Load existing persona selection and profile on mount
  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me")
        if (res.ok) {
          const { user, profile } = await res.json()
          if (user?.persona) {
            setSelectedPersona(user.persona as PersonaType)
          }
          // Recommend persona based on profile
          const recommended = recommendPersona(profile)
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
        body: JSON.stringify({ persona: selectedPersona }),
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

      <div className="grid gap-4 md:grid-cols-3">
        {PERSONAS.map((persona) => {
          const IconComponent = IconMap[persona.icon] || Lightbulb
          const isSelected = selectedPersona === persona.id
          const isRecommended = recommendedPersona === persona.id

          return (
            <Card
              key={persona.id}
              className={cn(
                "cursor-pointer transition-all hover:border-primary/50 relative",
                isSelected && "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background",
                isRecommended && !isSelected && "border-yellow-500/50"
              )}
              onClick={() => setSelectedPersona(persona.id)}
            >
              {isRecommended && (
                <Badge
                  className="absolute -top-2 left-1/2 -translate-x-1/2 bg-yellow-500 text-yellow-950 hover:bg-yellow-500"
                >
                  <Sparkles className="mr-1 h-3 w-3" />
                  Recommended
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
