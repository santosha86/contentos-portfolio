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
  VOICE_TONES,
  VOICE_STYLES,
  DEFAULT_VOICE_BY_PERSONA,
  type PersonaType,
} from "@/lib/onboarding"
import { cn } from "@/lib/utils"
import { AlertCircle, Volume2, Palette, Check, FileText, ChevronDown, Smile } from "lucide-react"

export default function OnboardingVoicePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [selectedTone, setSelectedTone] = useState<string>("")
  const [selectedStyle, setSelectedStyle] = useState<string>("")
  const [useEmojis, setUseEmojis] = useState<boolean>(true)
  const [avoidText, setAvoidText] = useState("")
  const [samplePost, setSamplePost] = useState("")
  const [showSamplePost, setShowSamplePost] = useState(false)
  const [persona, setPersona] = useState<PersonaType | null>(null)

  // Load user's persona and existing voice settings
  useEffect(() => {
    async function loadData() {
      try {
        // Load user info
        const userRes = await fetch("/api/auth/me")
        if (userRes.ok) {
          const { user } = await userRes.json()
          if (user?.persona) {
            setPersona(user.persona as PersonaType)
            // Set defaults based on persona
            const defaults = DEFAULT_VOICE_BY_PERSONA[user.persona as PersonaType]
            if (defaults) {
              setSelectedTone(defaults.tone || "")
              setSelectedStyle(defaults.style || "")
            }
          }
        }

        // Load existing voice settings
        const voiceRes = await fetch("/api/voice")
        if (voiceRes.ok) {
          const { voice } = await voiceRes.json()
          if (voice) {
            if (voice.tone) setSelectedTone(voice.tone)
            if (voice.style) setSelectedStyle(voice.style)
            if (voice.avoid) setAvoidText(voice.avoid)
            if (voice.useEmojis !== undefined) setUseEmojis(voice.useEmojis === "true" || voice.useEmojis === true)
            if (voice.samplePost) {
              setSamplePost(voice.samplePost)
              setShowSamplePost(true)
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

  const handleNext = async () => {
    setError("")

    if (!selectedTone) {
      setError("Please select a tone for your content")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/onboarding/voice", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tone: selectedTone,
          style: selectedStyle,
          useEmojis,
          avoid: avoidText.trim(),
          samplePost: samplePost.trim(),
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "Failed to save voice settings")
        return
      }

      router.push("/onboarding/complete")
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const isValid = selectedTone !== ""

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
          <CardTitle className="text-2xl">How should your content sound?</CardTitle>
          <CardDescription>
            Set the tone and style for your AI-generated content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Tone selection */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Volume2 className="h-4 w-4" />
              Tone <span className="text-destructive">*</span>
            </Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {VOICE_TONES.map((tone) => {
                const isSelected = selectedTone === tone.id
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => setSelectedTone(tone.id)}
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-3 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <div>
                      <span className="font-medium">{tone.label}</span>
                      <p className="text-xs text-muted-foreground">
                        {tone.description}
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Style selection */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Writing style (optional)
            </Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {VOICE_STYLES.map((style) => {
                const isSelected = selectedStyle === style.id
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() =>
                      setSelectedStyle(isSelected ? "" : style.id)
                    }
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-3 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <div>
                      <span className="font-medium">{style.label}</span>
                      <p className="text-xs text-muted-foreground">
                        {style.description}
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Emoji preference */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Smile className="h-4 w-4" />
              Use emojis in content
            </Label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setUseEmojis(true)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition-colors",
                  useEmojis
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                {useEmojis && <Check className="h-4 w-4 text-primary" />}
                Yes, include emojis
              </button>
              <button
                type="button"
                onClick={() => setUseEmojis(false)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition-colors",
                  !useEmojis
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                {!useEmojis && <Check className="h-4 w-4 text-primary" />}
                No emojis
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Choose whether your AI-generated content should include emojis
            </p>
          </div>

          {/* Avoid phrases */}
          <div className="space-y-2">
            <Label htmlFor="avoid">
              Words or phrases to avoid (optional)
            </Label>
            <textarea
              id="avoid"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="e.g., leverage, synergy, game-changer, thought leader..."
              value={avoidText}
              onChange={(e) => setAvoidText(e.target.value)}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Comma-separated list of words or phrases you want to avoid in your content
            </p>
          </div>

          {/* Sample Post - Advanced */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowSamplePost(!showSamplePost)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <FileText className="h-4 w-4" />
              Add a sample post for AI voice learning
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  showSamplePost && "rotate-180"
                )}
              />
            </button>

            {showSamplePost && (
              <div className="space-y-2 rounded-lg border p-4">
                <Label htmlFor="samplePost">
                  Sample Post (optional)
                </Label>
                <textarea
                  id="samplePost"
                  className="flex min-h-[150px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Paste one of your best LinkedIn or Twitter posts here. The AI will analyze your writing style and try to match it when generating content..."
                  value={samplePost}
                  onChange={(e) => setSamplePost(e.target.value)}
                  disabled={loading}
                />
                <p className="text-xs text-muted-foreground">
                  Paste a post you&apos;re proud of. The AI will learn from your writing patterns, vocabulary, and structure.
                </p>
                {samplePost.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {samplePost.length} characters
                  </p>
                )}
              </div>
            )}
          </div>

          <StepNavigation
            currentStep="voice"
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
