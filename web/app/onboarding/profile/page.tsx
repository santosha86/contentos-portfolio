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

  const isValid = data.profession.trim() && data.industry.trim()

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
                Primary Platform <span className="text-destructive">*</span>
              </Label>
              <p className="text-sm text-muted-foreground">
                Which platform do you want to focus on? We&apos;ll optimize your content strategy accordingly.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <label
                htmlFor="platform-linkedin"
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-accent ${
                  data.platformPrimary === "linkedin" ? "border-primary bg-primary/5" : ""
                }`}
              >
                <input
                  type="radio"
                  name="platform"
                  id="platform-linkedin"
                  value="linkedin"
                  checked={data.platformPrimary === "linkedin"}
                  onChange={() => setData({
                    ...data,
                    platformPrimary: "linkedin",
                    platformSecondary: data.platformSecondary === "linkedin" ? null : data.platformSecondary
                  })}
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
                    Typical: 3-5 posts/week
                  </p>
                </div>
              </label>

              <label
                htmlFor="platform-twitter"
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-accent ${
                  data.platformPrimary === "twitter" ? "border-primary bg-primary/5" : ""
                }`}
              >
                <input
                  type="radio"
                  name="platform"
                  id="platform-twitter"
                  value="twitter"
                  checked={data.platformPrimary === "twitter"}
                  onChange={() => setData({
                    ...data,
                    platformPrimary: "twitter",
                    platformSecondary: data.platformSecondary === "twitter" ? null : data.platformSecondary
                  })}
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
                    Typical: 3-5 posts/day
                  </p>
                </div>
              </label>
            </div>

            {/* Secondary Platform Option */}
            <div className="flex items-start gap-3 pt-2">
              <input
                type="checkbox"
                id="secondary-platform"
                checked={data.platformSecondary !== null}
                onChange={(e) => {
                  setData({
                    ...data,
                    platformSecondary: e.target.checked
                      ? (data.platformPrimary === "linkedin" ? "twitter" : "linkedin")
                      : null
                  })
                }}
                disabled={loading}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <div className="space-y-1">
                <label htmlFor="secondary-platform" className="cursor-pointer font-normal">
                  Also create content for {data.platformPrimary === "linkedin" ? "X/Twitter" : "LinkedIn"}
                </label>
                <p className="text-xs text-muted-foreground">
                  We&apos;ll adapt your primary content for the other platform (optional)
                </p>
              </div>
            </div>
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
