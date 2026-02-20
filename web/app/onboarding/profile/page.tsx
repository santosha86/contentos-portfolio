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
import { AlertCircle, User, Briefcase, Target, Users, Linkedin, FileText, Upload } from "lucide-react"

interface ProfileData {
  profession: string
  industry: string
  experienceYears: string
  goals: string
  detailedObjective: string
  targetAudience: string
  bio: string
  linkedinUrl: string
  cvResumeUrl: string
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
    detailedObjective: "",
    targetAudience: "",
    bio: "",
    linkedinUrl: "",
    cvResumeUrl: "",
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
              detailedObjective: profile.detailedObjective || "",
              targetAudience: profile.targetAudience || "",
              bio: profile.bio || "",
              linkedinUrl: profile.linkedinUrl || "",
              cvResumeUrl: profile.cvResumeUrl || "",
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
    if (!data.goals.trim()) {
      setError("Please describe what you want to achieve with your content")
      return
    }
    if (!data.detailedObjective.trim()) {
      setError("Please provide a detailed description of your content objectives")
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
          goals: data.goals.trim(),
          detailedObjective: data.detailedObjective.trim(),
          targetAudience: data.targetAudience.trim() || null,
          bio: data.bio.trim() || null,
          linkedinUrl: data.linkedinUrl.trim() || null,
          cvResumeUrl: data.cvResumeUrl.trim() || null,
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

  const isValid = data.profession.trim() && data.industry.trim() && data.goals.trim() && data.detailedObjective.trim()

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
            <Label htmlFor="goals">
              What do you want to achieve with your content? <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Target className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <textarea
                id="goals"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 pl-10 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g., Build thought leadership, attract customers, grow network 3X in 90 days"
                value={data.goals}
                onChange={(e) => setData({ ...data, goals: e.target.value })}
                disabled={loading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Be specific - this directly shapes your AI-generated content pillars
            </p>
          </div>

          {/* Detailed Objective */}
          <div className="space-y-2">
            <Label htmlFor="detailedObjective">
              Describe your content objectives in detail <span className="text-destructive">*</span>
            </Label>
            <textarea
              id="detailedObjective"
              className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Write 2-3 paragraphs about:
• What expertise do you want to be known for?
• What topics do you want to cover?
• What transformation do you want for your audience?
• What sets you apart from others in your field?"
              value={data.detailedObjective}
              onChange={(e) => setData({ ...data, detailedObjective: e.target.value })}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              The more detail you provide, the better your AI-generated content will match your vision
            </p>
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

          {/* CV/Resume URL */}
          <div className="space-y-2">
            <Label htmlFor="cvResumeUrl">CV / Resume URL (optional)</Label>
            <div className="relative">
              <Upload className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="cvResumeUrl"
                placeholder="https://drive.google.com/your-cv or link to your resume"
                value={data.cvResumeUrl}
                onChange={(e) => setData({ ...data, cvResumeUrl: e.target.value })}
                className="pl-10"
                disabled={loading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Link to your CV/resume on Google Drive, Dropbox, or your website for richer AI context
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
