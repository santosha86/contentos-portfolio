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
import { Badge } from "@/components/ui/badge"
import { StepNavigation } from "@/components/onboarding/step-navigation"
import {
  THEME_TEMPLATES,
  getSuggestedThemes,
  type PersonaType,
  type ThemeTemplate,
} from "@/lib/onboarding"
import { cn } from "@/lib/utils"
import { AlertCircle, Check, Sparkles, Plus, X, Bot, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface CustomTheme {
  id: string
  name: string
  description: string
  isCustom: true
}

// AI-generated pillar (pillars are always shared across platforms)
interface AIPillar {
  id: string
  name: string
  description: string
  exampleTopics?: string[]
  aiGenerated: true
}

// Profile data for AI generation
interface ProfileData {
  profession?: string
  industry?: string
  goals?: string
  detailedObjective?: string
  experienceYears?: number
  bio?: string
  targetAudience?: string
}

export default function OnboardingThemesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [error, setError] = useState("")
  const [selectedThemes, setSelectedThemes] = useState<string[]>([])
  const [persona, setPersona] = useState<PersonaType | null>(null)
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [customThemes, setCustomThemes] = useState<CustomTheme[]>([])
  const [aiPillars, setAiPillars] = useState<AIPillar[]>([])
  const [isAddingCustom, setIsAddingCustom] = useState(false)
  const [newCustomTheme, setNewCustomTheme] = useState({ name: "", description: "" })

  // Load user's persona, profile, and existing pillars
  useEffect(() => {
    async function loadData() {
      try {
        // Load user info and profile
        const userRes = await fetch("/api/auth/me")
        if (userRes.ok) {
          const { user, profile: userProfile } = await userRes.json()
          setProfile(userProfile)
          if (user?.persona) {
            setPersona(user.persona as PersonaType)
          }
        }

        // Load existing saved pillars
        const pillarsRes = await fetch("/api/pillars")
        if (pillarsRes.ok) {
          const pillarsData = await pillarsRes.json()
          if (pillarsData && pillarsData.length > 0) {
            // User has saved pillars - select them
            setSelectedThemes(pillarsData.map((p: { id: string }) => p.id))
            // Check if any are AI-generated (have UUID format)
            const aiPillars = pillarsData.filter((p: { id: string; name: string; description: string }) =>
              p.id.includes("-") && p.id.length > 10
            ).map((p: { id: string; name: string; description: string }) => ({
              ...p,
              aiGenerated: true as const,
            }))
            if (aiPillars.length > 0) {
              setAiPillars(aiPillars)
            }
          } else {
            // No saved pillars - pre-select suggested themes based on persona
            const userRes2 = await fetch("/api/auth/me")
            if (userRes2.ok) {
              const { user } = await userRes2.json()
              if (user?.persona) {
                const suggested = getSuggestedThemes(user.persona as PersonaType)
                setSelectedThemes(suggested.slice(0, 3).map((t) => t.id))
              }
            }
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

  // Generate AI pillars
  const generateAIPillars = async () => {
    if (!persona) {
      setError("Please select a persona first to generate pillars.")
      return
    }

    // Use goals or detailed objective as fallback for missing profile data
    const hasProfileData = profile?.goals || profile?.detailedObjective || profile?.profession
    if (!hasProfileData) {
      setError("Please fill in your goals on the profile page first.")
      return
    }

    setAiGenerating(true)
    setError("")

    try {
      const res = await fetch("/api/agents/generate-pillars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            profession: profile?.profession || "Professional",
            industry: profile?.industry || "Technology",
            experience: profile?.experienceYears || 5,
            goals: profile?.goals || profile?.detailedObjective || "Build personal brand and grow network",
            bio: profile?.bio,
            targetAudience: profile?.targetAudience,
          },
          persona: {
            type: persona,
            confidence: 85,
            reasoning: "User-selected persona",
          },
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "AI pillar generation failed")
        return
      }

      const result = await res.json()
      if (result.success && result.pillars) {
        // Convert API pillars to AIPillar format (pillars are always shared)
        const pillars: AIPillar[] = result.pillars.map((p: {
          id: string
          name: string
          description: string
          exampleTopics?: string[]
        }) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          exampleTopics: p.exampleTopics,
          aiGenerated: true as const,
        }))
        setAiPillars(pillars)
        // Auto-select first 3 AI pillars
        setSelectedThemes(pillars.slice(0, 3).map((p) => p.id))
      }
    } catch (err) {
      console.error("AI pillar generation error:", err)
      setError("Failed to generate AI pillars. Please try again or select manually.")
    } finally {
      setAiGenerating(false)
    }
  }

  const toggleTheme = (themeId: string) => {
    setSelectedThemes((prev) =>
      prev.includes(themeId)
        ? prev.filter((id) => id !== themeId)
        : [...prev, themeId]
    )
  }

  const handleAddCustomTheme = () => {
    if (!newCustomTheme.name.trim()) return

    const customId = `custom-${Date.now()}`
    const newTheme: CustomTheme = {
      id: customId,
      name: newCustomTheme.name.trim(),
      description: newCustomTheme.description.trim() || `Content about ${newCustomTheme.name.trim()}`,
      isCustom: true,
    }

    setCustomThemes((prev) => [...prev, newTheme])
    setSelectedThemes((prev) => [...prev, customId])
    setNewCustomTheme({ name: "", description: "" })
    setIsAddingCustom(false)
  }

  const removeCustomTheme = (themeId: string) => {
    setCustomThemes((prev) => prev.filter((t) => t.id !== themeId))
    setSelectedThemes((prev) => prev.filter((id) => id !== themeId))
  }

  const handleNext = async () => {
    setError("")

    if (selectedThemes.length === 0) {
      setError("Please select at least one content theme")
      return
    }

    if (selectedThemes.length > 5) {
      setError("Please select no more than 5 themes to start")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/onboarding/themes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          themeIds: selectedThemes,
          customThemes: customThemes.filter((t) => selectedThemes.includes(t.id)),
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "Failed to save themes")
        return
      }

      router.push("/onboarding/context")
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const suggestedThemeIds = persona
    ? getSuggestedThemes(persona).map((t) => t.id)
    : []

  const isValid = selectedThemes.length >= 1 && selectedThemes.length <= 5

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
        <h1 className="text-2xl font-bold">What will you talk about?</h1>
        <p className="mt-2 text-muted-foreground">
          Select 1-5 content themes that match your expertise
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* AI Generation Section */}
      <Card className="mb-6 border-primary/30 bg-primary/5">
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-medium">AI-Generated Content Pillars</p>
              <p className="text-sm text-muted-foreground">
                {aiPillars.length > 0
                  ? `${aiPillars.length} personalized pillars generated based on your profile`
                  : "Generate personalized content pillars tailored to your expertise"
                }
              </p>
            </div>
          </div>
          <Button
            onClick={generateAIPillars}
            disabled={aiGenerating || !persona}
            variant={aiPillars.length > 0 ? "outline" : "default"}
            size="sm"
          >
            {aiGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : aiPillars.length > 0 ? (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Regenerate
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Pillars
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Selection counter */}
      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {selectedThemes.length} of 5 themes selected
        </div>
        {selectedThemes.length > 0 && (
          <button
            onClick={() => setSelectedThemes([])}
            className="text-sm text-primary hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {/* AI-Generated Pillars */}
        {aiPillars.map((pillar) => {
          const isSelected = selectedThemes.includes(pillar.id)

          return (
            <Card
              key={pillar.id}
              className={cn(
                "cursor-pointer transition-all relative",
                isSelected && "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background",
                !isSelected && selectedThemes.length < 5 && "hover:border-primary/50",
                !isSelected && selectedThemes.length >= 5 && "cursor-not-allowed opacity-50"
              )}
              onClick={() => selectedThemes.length < 5 || isSelected ? toggleTheme(pillar.id) : undefined}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{pillar.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Badge className="text-xs bg-blue-500 text-white hover:bg-blue-500">
                      <Bot className="mr-1 h-3 w-3" />
                      AI
                    </Badge>
                    {isSelected && (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-3 w-3" />
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  {pillar.description}
                </CardDescription>
                {pillar.exampleTopics && pillar.exampleTopics.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {pillar.exampleTopics.slice(0, 3).map((topic, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}

        {/* Template Themes */}
        {THEME_TEMPLATES.map((theme) => {
          const isSelected = selectedThemes.includes(theme.id)
          const isSuggested = suggestedThemeIds.includes(theme.id) && aiPillars.length === 0

          return (
            <ThemeCard
              key={theme.id}
              theme={theme}
              isSelected={isSelected}
              isSuggested={isSuggested}
              onClick={() => toggleTheme(theme.id)}
              disabled={!isSelected && selectedThemes.length >= 5}
            />
          )
        })}

        {/* Custom Themes */}
        {customThemes.map((theme) => {
          const isSelected = selectedThemes.includes(theme.id)

          return (
            <Card
              key={theme.id}
              className={cn(
                "cursor-pointer transition-all relative",
                isSelected && "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background",
                !isSelected && "hover:border-primary/50"
              )}
              onClick={() => toggleTheme(theme.id)}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  removeCustomTheme(theme.id)
                }}
                className="absolute right-2 top-2 p-1 rounded-full hover:bg-destructive/10 text-destructive"
              >
                <X className="h-4 w-4" />
              </button>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{theme.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-xs">
                      Custom
                    </Badge>
                    {isSelected && (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-3 w-3" />
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  {theme.description}
                </CardDescription>
              </CardContent>
            </Card>
          )
        })}

        {/* Add Custom Theme Card */}
        <Card
          className={cn(
            "cursor-pointer transition-all border-dashed",
            selectedThemes.length >= 5 ? "opacity-50 cursor-not-allowed" : "hover:border-primary/50"
          )}
          onClick={() => selectedThemes.length < 5 && setIsAddingCustom(true)}
        >
          <CardContent className="flex flex-col items-center justify-center py-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Plus className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="mt-3 font-medium">Add Custom Theme</p>
            <p className="text-xs text-muted-foreground">Create your own content theme</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Custom Theme Modal */}
      {isAddingCustom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Add Custom Theme</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddingCustom(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription>
                Create a custom content theme that matches your expertise
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="themeName">Theme Name *</Label>
                <Input
                  id="themeName"
                  placeholder="e.g., AI Ethics, Sustainable Tech"
                  value={newCustomTheme.name}
                  onChange={(e) =>
                    setNewCustomTheme({ ...newCustomTheme, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="themeDesc">Description (optional)</Label>
                <textarea
                  id="themeDesc"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  placeholder="What kind of content will this theme cover?"
                  value={newCustomTheme.description}
                  onChange={(e) =>
                    setNewCustomTheme({ ...newCustomTheme, description: e.target.value })
                  }
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsAddingCustom(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddCustomTheme}
                  disabled={!newCustomTheme.name.trim()}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add Theme
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="mt-8">
        <StepNavigation
          currentStep="themes"
          onNext={handleNext}
          loading={loading}
          disabled={!isValid}
        />
      </div>
    </div>
  )
}

interface ThemeCardProps {
  theme: ThemeTemplate
  isSelected: boolean
  isSuggested: boolean
  onClick: () => void
  disabled: boolean
}

function ThemeCard({
  theme,
  isSelected,
  isSuggested,
  onClick,
  disabled,
}: ThemeCardProps) {
  return (
    <Card
      className={cn(
        "cursor-pointer transition-all",
        isSelected && "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background",
        !isSelected && !disabled && "hover:border-primary/50",
        disabled && !isSelected && "cursor-not-allowed opacity-50"
      )}
      onClick={() => !disabled && onClick()}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{theme.name}</CardTitle>
          <div className="flex items-center gap-1">
            {isSuggested && (
              <Badge variant="secondary" className="text-xs">
                <Sparkles className="mr-1 h-3 w-3" />
                Suggested
              </Badge>
            )}
            {isSelected && (
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-3 w-3" />
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-sm">
          {theme.description}
        </CardDescription>
      </CardContent>
    </Card>
  )
}
