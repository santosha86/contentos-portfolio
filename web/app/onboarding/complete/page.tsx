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
import { getPersona, type PersonaType } from "@/lib/onboarding"
import {
  AlertCircle,
  Check,
  Sparkles,
  Calendar,
  FileText,
  Settings,
  Loader2,
  ArrowRight,
} from "lucide-react"

export default function OnboardingCompletePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [userName, setUserName] = useState("")
  const [persona, setPersona] = useState<PersonaType | null>(null)

  // Load user info and mark onboarding complete
  useEffect(() => {
    async function completeOnboarding() {
      try {
        // Get user info
        const userRes = await fetch("/api/auth/me")
        if (userRes.ok) {
          const { user } = await userRes.json()
          setUserName(user?.name || "")
          if (user?.persona) {
            setPersona(user.persona as PersonaType)
          }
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
          {/* What's next */}
          <div className="rounded-lg border bg-muted/30 p-4">
            <h3 className="mb-3 font-medium">What you can do now:</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">Profile completed</p>
                  <p className="text-sm text-muted-foreground">
                    Your profile and preferences are saved
                  </p>
                </div>
              </div>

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
