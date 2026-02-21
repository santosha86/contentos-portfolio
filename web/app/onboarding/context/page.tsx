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
import {
  getContextQuestions,
  getPersona,
  getThemeTemplate,
  type PersonaType,
  type ThemeTemplate,
} from "@/lib/onboarding"
import { AlertCircle, MessageSquare, Layers } from "lucide-react"

// Theme-specific answers keyed by themeId -> questionIndex -> answer
interface ThemeAnswers {
  [themeId: string]: Record<number, string>
}

export default function OnboardingContextPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [persona, setPersona] = useState<PersonaType | null>(null)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [selectedThemes, setSelectedThemes] = useState<ThemeTemplate[]>([])
  const [themeAnswers, setThemeAnswers] = useState<ThemeAnswers>({})

  // Load user's persona, selected themes, and existing context
  useEffect(() => {
    async function loadData() {
      try {
        // Load user info
        const res = await fetch("/api/auth/me")
        if (res.ok) {
          const { user, profile } = await res.json()
          if (user?.persona) {
            setPersona(user.persona as PersonaType)
          }
          // Pre-fill with existing profile data if available
          if (profile) {
            // Map profile fields to answers based on persona
            const prefilled: Record<number, string> = {}
            if (user?.persona === "builder") {
              if (profile.productDescription) prefilled[0] = profile.productDescription
              if (profile.targetAudience) prefilled[1] = profile.targetAudience
            } else if (user?.persona === "thought-leader") {
              if (profile.bio) {
                // Try to parse any existing context from bio
                try {
                  const bioData = JSON.parse(profile.bio)
                  if (bioData.expertise) prefilled[0] = bioData.expertise
                  if (bioData.perspective) prefilled[1] = bioData.perspective
                  if (bioData.mistakes) prefilled[2] = bioData.mistakes
                } catch {
                  // Not JSON, use as expertise
                  prefilled[0] = profile.bio
                }
              }
            } else if (user?.persona === "career-professional") {
              if (profile.goals) prefilled[0] = profile.goals
            }
            setAnswers(prefilled)
          }
        }

        // Load existing context blob (includes theme context)
        const contextRes = await fetch("/api/context")
        if (contextRes.ok) {
          const { context } = await contextRes.json()
          if (context?.themes) {
            // Load saved theme context answers
            const savedThemeAnswers: ThemeAnswers = {}
            for (const theme of context.themes) {
              if (theme.context && theme.context.length > 0) {
                savedThemeAnswers[theme.id] = {}
                theme.context.forEach((qa: { question: string; answer: string }, idx: number) => {
                  if (qa.answer) {
                    savedThemeAnswers[theme.id][idx] = qa.answer
                  }
                })
              }
            }
            if (Object.keys(savedThemeAnswers).length > 0) {
              setThemeAnswers(savedThemeAnswers)
            }
          }
        }

        // Load user's selected pillars/themes
        const pillarsRes = await fetch("/api/pillars")
        if (pillarsRes.ok) {
          const pillarsData = await pillarsRes.json()
          const themes: ThemeTemplate[] = []
          for (const pillar of pillarsData) {
            // Match pillar to theme template by name or ID
            const template = getThemeTemplate(pillar.id) ||
              getThemeTemplate(pillar.name?.toLowerCase().replace(/\s+/g, "-"))
            if (template && template.contextQuestions?.length) {
              themes.push(template)
            }
          }
          setSelectedThemes(themes)
        }
      } catch (err) {
        console.error("Failed to load data:", err)
      } finally {
        setInitialLoading(false)
      }
    }
    loadData()
  }, [])

  const questions = persona ? getContextQuestions(persona) : []
  const personaInfo = persona ? getPersona(persona) : null

  const handleNext = async () => {
    setError("")

    // Validate at least one answer (persona or theme)
    const filledPersonaAnswers = Object.values(answers).filter((a) => a.trim())
    const filledThemeAnswers = Object.values(themeAnswers).flatMap((ta) =>
      Object.values(ta).filter((a) => a.trim())
    )

    if (filledPersonaAnswers.length === 0 && filledThemeAnswers.length === 0) {
      setError("Please answer at least one question to continue")
      return
    }

    setLoading(true)
    try {
      // Save persona-level context
      const res = await fetch("/api/onboarding/context", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona,
          answers: questions.map((q, i) => ({
            question: q,
            answer: answers[i] || "",
          })),
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "Failed to save context")
        return
      }

      // Save theme-specific context
      for (const theme of selectedThemes) {
        const themeQA = themeAnswers[theme.id] || {}
        const themeContextData = theme.contextQuestions?.map((q, i) => ({
          question: q.question,
          answer: themeQA[i] || "",
        })).filter((qa) => qa.answer.trim()) || []

        if (themeContextData.length > 0) {
          const themeRes = await fetch("/api/onboarding/theme-context", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              themeId: theme.id,
              answers: themeContextData,
            }),
          })

          if (!themeRes.ok) {
            console.error(`Failed to save context for theme ${theme.id}`)
          }
        }
      }

      router.push("/onboarding/schedule")
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const updateAnswer = (index: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [index]: value }))
  }

  const updateThemeAnswer = (themeId: string, index: number, value: string) => {
    setThemeAnswers((prev) => ({
      ...prev,
      [themeId]: {
        ...(prev[themeId] || {}),
        [index]: value,
      },
    }))
  }

  const isValid =
    Object.values(answers).some((a) => a.trim()) ||
    Object.values(themeAnswers).some((ta) =>
      Object.values(ta).some((a) => a.trim())
    )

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

  if (!persona || !personaInfo) {
    return (
      <div className="mx-auto max-w-2xl">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Please complete the persona selection step first.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Help us understand your expertise</CardTitle>
          <CardDescription>
            As a <span className="font-medium text-foreground">{personaInfo.name}</span>,
            these questions will help create more relevant content for you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Persona-level questions */}
          {questions.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                About You
              </h3>
              {questions.map((question, index) => (
                <div key={index} className="space-y-2">
                  <Label htmlFor={`question-${index}`} className="flex items-start gap-2">
                    <MessageSquare className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <span>{question}</span>
                  </Label>
                  <textarea
                    id={`question-${index}`}
                    className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder="Share your thoughts..."
                    value={answers[index] || ""}
                    onChange={(e) => updateAnswer(index, e.target.value)}
                    disabled={loading}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Theme-specific questions */}
          {selectedThemes.length > 0 && (
            <div className="space-y-6 pt-4 border-t">
              <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Theme-Specific Context
              </h3>
              <p className="text-sm text-muted-foreground -mt-4">
                Help us understand more about each content theme you selected.
              </p>

              {selectedThemes.map((theme) => (
                <div key={theme.id} className="space-y-4 p-4 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    <h4 className="font-medium">{theme.name}</h4>
                  </div>

                  {theme.contextQuestions?.map((q, index) => (
                    <div key={`${theme.id}-${index}`} className="space-y-2">
                      <Label
                        htmlFor={`theme-${theme.id}-${index}`}
                        className="text-sm"
                      >
                        {q.question}
                      </Label>
                      <textarea
                        id={`theme-${theme.id}-${index}`}
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder={q.placeholder}
                        value={themeAnswers[theme.id]?.[index] || ""}
                        onChange={(e) =>
                          updateThemeAnswer(theme.id, index, e.target.value)
                        }
                        disabled={loading}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            These answers help our AI create more personalized and relevant content suggestions for you.
          </p>

          <StepNavigation
            currentStep="context"
            onNext={handleNext}
            loading={loading}
            disabled={!isValid}
          />
        </CardContent>
      </Card>
    </div>
  )
}
