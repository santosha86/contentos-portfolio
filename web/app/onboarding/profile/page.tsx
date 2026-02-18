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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { StepNavigation } from "@/components/onboarding/step-navigation"
import { AlertCircle, User, Briefcase, Target, Users, Linkedin, FileText, Twitter } from "lucide-react"

interface ProfileData {
  profession: string
  industry: string
  experienceYears: string
  goals: string
  targetAudience: string
  bio: string
  linkedinUrl: string
  platformPrimary: "linkedin" | "twitter"
  platformSecondary: string | null
}

export default function OnboardingProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState("")
  const [data, setData] = useState<ProfileData>({
    profession: "",
    industry: "",
    experienceYears: "",
    goals: "",
    targetAudience: "",
    bio: "",
    linkedinUrl: "",
    platformPrimary: "linkedin",
    platformSecondary: null,
  })

  // Load existing profile data on mount
  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/me")
        if (res.ok) {
          const { profile } = await res.json()
          if (profile) {
            setData({
              profession: profile.profession || "",
              industry: profile.industry || "",
              experienceYears: profile.experienceYears?.toString() || "",
              goals: profile.goals || "",
              targetAudience: profile.targetAudience || "",
              bio: profile.bio || "",
              linkedinUrl: profile.linkedinUrl || "",
              platformPrimary: profile.platformPrimary || "linkedin",
              platformSecondary: profile.platformSecondary || null,
            })
          }
        }
      } catch (err) {
        console.error("Failed to load profile:", err)
      } finally {
        setInitialLoading(false)
      }
    }
    loadProfile()
  }, [])

  const handleNext = async () => {
    setError("")

    // Validation
    if (!data.profession.trim()) {
      setError("Please enter your profession")
      return
    }
    if (!data.industry.trim()) {
      setError("Please enter your industry")
      return
    }
    if (!data.platformPrimary) {
      setError("Please select at least one platform")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/onboarding/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profession: data.profession.trim(),
          industry: data.industry.trim(),
          experienceYears: data.experienceYears ? parseInt(data.experienceYears) : null,
          goals: data.goals.trim() || null,
          targetAudience: data.targetAudience.trim() || null,
          bio: data.bio.trim() || null,
          linkedinUrl: data.linkedinUrl.trim() || null,
          platformPrimary: data.platformPrimary,
          platformSecondary: data.platformSecondary,
        }),
      })

      if (!res.ok) {
        const result = await res.json()
        setError(result.error || "Failed to save profile")
        return
      }

      router.push("/onboarding/persona")
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const hasPlatformSelected = !!data.platformPrimary
  const isValid = data.profession.trim() && data.industry.trim() && hasPlatformSelected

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
          <CardTitle className="text-2xl">Tell us about yourself</CardTitle>
          <CardDescription>
            This helps us personalize your content strategy
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {/* Profession */}
            <div className="space-y-2">
              <Label htmlFor="profession">
                What do you do? <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="profession"
                  placeholder="e.g., Product Manager, Developer, Founder"
                  value={data.profession}
                  onChange={(e) => setData({ ...data, profession: e.target.value })}
                  className="pl-10"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Industry */}
            <div className="space-y-2">
              <Label htmlFor="industry">
                Your industry <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="industry"
                  placeholder="e.g., SaaS, Fintech, Healthcare"
                  value={data.industry}
                  onChange={(e) => setData({ ...data, industry: e.target.value })}
                  className="pl-10"
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Experience */}
          <div className="space-y-2">
            <Label htmlFor="experience">Years of experience (optional)</Label>
            <Input
              id="experience"
              type="number"
              min="0"
              max="50"
              placeholder="e.g., 5"
              value={data.experienceYears}
              onChange={(e) => setData({ ...data, experienceYears: e.target.value })}
              className="max-w-[120px]"
              disabled={loading}
            />
          </div>

          {/* Target Audience */}
          <div className="space-y-2">
            <Label htmlFor="audience">Who is your target audience? (optional)</Label>
            <div className="relative">
              <Users className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="audience"
                placeholder="e.g., Startup founders, Tech professionals"
                value={data.targetAudience}
                onChange={(e) => setData({ ...data, targetAudience: e.target.value })}
                className="pl-10"
                disabled={loading}
              />
            </div>
          </div>

          {/* Goals */}
          <div className="space-y-2">
            <Label htmlFor="goals">What do you want to achieve with your content? (optional)</Label>
            <div className="relative">
              <Target className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <textarea
                id="goals"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 pl-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g., Build thought leadership, attract customers, grow network"
                value={data.goals}
                onChange={(e) => setData({ ...data, goals: e.target.value })}
                disabled={loading}
              />
            </div>
          </div>

          {/* LinkedIn URL */}
          <div className="space-y-2">
            <Label htmlFor="linkedinUrl">LinkedIn Profile URL (optional)</Label>
            <div className="relative">
              <Linkedin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="linkedinUrl"
                placeholder="https://linkedin.com/in/yourprofile"
                value={data.linkedinUrl}
                onChange={(e) => setData({ ...data, linkedinUrl: e.target.value })}
                className="pl-10"
                disabled={loading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              We&apos;ll use this to better understand your professional background
            </p>
          </div>

          {/* Platform Selection */}
          <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Which platforms do you want to post on? <span className="text-destructive">*</span>
              </Label>
              <p className="text-sm text-muted-foreground">
                Select all that apply. Each platform gets its own optimized strategy.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <label
                htmlFor="platform-linkedin"
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-accent ${
                  data.platformPrimary === "linkedin" || data.platformSecondary === "linkedin"
                    ? "border-primary bg-primary/5" : ""
                }`}
              >
                <input
                  type="checkbox"
                  id="platform-linkedin"
                  checked={data.platformPrimary === "linkedin" || data.platformSecondary === "linkedin"}
                  onChange={(e) => {
                    if (e.target.checked) {
                      // Add LinkedIn
                      if (!data.platformPrimary || data.platformPrimary === "linkedin") {
                        setData({ ...data, platformPrimary: "linkedin" })
                      } else {
                        setData({ ...data, platformSecondary: "linkedin" })
                      }
                    } else {
                      // Remove LinkedIn
                      if (data.platformPrimary === "linkedin") {
                        setData({
                          ...data,
                          platformPrimary: (data.platformSecondary as "linkedin" | "twitter") || "twitter",
                          platformSecondary: null
                        })
                      } else {
                        setData({ ...data, platformSecondary: null })
                      }
                    }
                  }}
                  disabled={loading}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Linkedin className="h-4 w-4 text-[#0077B5]" />
                    <span className="font-medium">LinkedIn</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    B2B professionals, thought leadership, long-form content. Best for: executives, consultants, career growth.
                  </p>
                  <p className="text-xs text-muted-foreground italic">
                    Strategy: 3-5 posts/week, professional tone
                  </p>
                </div>
              </label>

              <label
                htmlFor="platform-twitter"
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-accent ${
                  data.platformPrimary === "twitter" || data.platformSecondary === "twitter"
                    ? "border-primary bg-primary/5" : ""
                }`}
              >
                <input
                  type="checkbox"
                  id="platform-twitter"
                  checked={data.platformPrimary === "twitter" || data.platformSecondary === "twitter"}
                  onChange={(e) => {
                    if (e.target.checked) {
                      // Add Twitter
                      if (!data.platformPrimary || data.platformPrimary === "twitter") {
                        setData({ ...data, platformPrimary: "twitter" })
                      } else {
                        setData({ ...data, platformSecondary: "twitter" })
                      }
                    } else {
                      // Remove Twitter
                      if (data.platformPrimary === "twitter") {
                        setData({
                          ...data,
                          platformPrimary: (data.platformSecondary as "linkedin" | "twitter") || "linkedin",
                          platformSecondary: null
                        })
                      } else {
                        setData({ ...data, platformSecondary: null })
                      }
                    }
                  }}
                  disabled={loading}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Twitter className="h-4 w-4" />
                    <span className="font-medium">X / Twitter</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Builders, tech community, threads & quick takes. Best for: founders, developers, indie hackers.
                  </p>
                  <p className="text-xs text-muted-foreground italic">
                    Strategy: 3-5 posts/day, conversational tone
                  </p>
                </div>
              </label>
            </div>

            {/* Both platforms selected info */}
            {data.platformPrimary && data.platformSecondary && (
              <div className="rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-900/20 dark:text-green-200">
                <strong>Great choice!</strong> You&apos;ll get separate content strategies for both platforms:
                <ul className="mt-1 list-inside list-disc text-xs">
                  <li>LinkedIn: Long-form thought leadership (3-5/week)</li>
                  <li>X/Twitter: Punchy threads & engagement (3-5/day)</li>
                </ul>
              </div>
            )}
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio">Your Bio / About (optional)</Label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <textarea
                id="bio"
                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 pl-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Paste your LinkedIn bio or write a brief description of yourself. This helps us match your writing voice."
                value={data.bio}
                onChange={(e) => setData({ ...data, bio: e.target.value })}
                disabled={loading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Tip: Copy your LinkedIn &quot;About&quot; section for best results
            </p>
          </div>

          <StepNavigation
            currentStep="profile"
            onNext={handleNext}
            loading={loading}
            disabled={!isValid}
          />
        </CardContent>
      </Card>
    </div>
  )
}
