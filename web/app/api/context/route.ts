import { NextRequest, NextResponse } from "next/server"
import { supabaseDb, ThemeContext } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import type { UserProfile } from "@/lib/auth"

export interface UserContextBlob {
  profile: {
    profession: string
    industry: string
    experienceYears: number
    companyName: string
    productName: string
    productDescription: string
    targetAudience: string
    bio: string
    goals: string
  }
  themes: Array<{
    id: string
    name: string
    description: string
    context: Array<{ question: string; answer: string }>
  }>
  voice: {
    tone: string
    style: string
    vocabulary: string
    avoid: string
    analysis: VoiceAnalysis | null
    sampleCount: number
  }
  schedule: Record<string, string>
  updatedAt: string
}

interface VoiceAnalysis {
  sentenceLength: string
  vocabularyLevel: string
  tonePatterns: string[]
  structuralPatterns: string[]
  emojiUsage: string
  hashtagStyle: string
  uniquePhrases: string[]
  writingGuidelines: string
  analyzedAt: string
}

const CONTEXT_KEY = "user_context_blob"

export async function GET() {
  try {
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId

    // Try to get cached context blob
    const cachedBlob = await supabaseDb.getSetting(CONTEXT_KEY, userId)

    if (cachedBlob) {
      try {
        const parsed = JSON.parse(cachedBlob) as UserContextBlob
        return NextResponse.json({
          success: true,
          context: parsed,
          cached: true,
        })
      } catch {
        // Invalid cached data, rebuild
      }
    }

    // Rebuild context blob
    const contextBlob = await buildUserContextBlob(userId, sessionData.profile)

    return NextResponse.json({
      success: true,
      context: contextBlob,
      cached: false,
    })
  } catch (error) {
    console.error("Error getting user context:", error)
    return NextResponse.json(
      { error: "Failed to get user context" },
      { status: 500 }
    )
  }
}

// Force rebuild context blob
export async function POST(_request: NextRequest) {
  try {
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId

    // Rebuild context blob
    const contextBlob = await buildUserContextBlob(userId, sessionData.profile)

    return NextResponse.json({
      success: true,
      context: contextBlob,
      rebuilt: true,
    })
  } catch (error) {
    console.error("Error rebuilding user context:", error)
    return NextResponse.json(
      { error: "Failed to rebuild user context" },
      { status: 500 }
    )
  }
}

// Delete/invalidate context blob
export async function DELETE() {
  try {
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId

    // Clear cached context
    await supabaseDb.updateSetting(CONTEXT_KEY, "", userId)

    return NextResponse.json({
      success: true,
      invalidated: true,
    })
  } catch (error) {
    console.error("Error invalidating user context:", error)
    return NextResponse.json(
      { error: "Failed to invalidate user context" },
      { status: 500 }
    )
  }
}

async function buildUserContextBlob(
  userId: string,
  profile: UserProfile | null
): Promise<UserContextBlob> {
  // Fetch all user data in parallel
  const [pillars, themeContexts, voice, schedule] = await Promise.all([
    supabaseDb.getPillars(userId),
    supabaseDb.getThemeContexts(userId),
    supabaseDb.getVoice(userId),
    supabaseDb.getSchedule(userId),
  ])

  // Get voice analysis if available
  const voiceAnalysisJson = voice["voice_analysis"]
  const voiceSamplesJson = voice["voice_samples"]

  let voiceAnalysis: VoiceAnalysis | null = null
  let sampleCount = 0

  try {
    if (voiceAnalysisJson) {
      voiceAnalysis = JSON.parse(voiceAnalysisJson)
    }
    if (voiceSamplesJson) {
      const samples = JSON.parse(voiceSamplesJson)
      sampleCount = Array.isArray(samples) ? samples.length : 0
    }
  } catch {
    // Invalid JSON, ignore
  }

  const contextBlob: UserContextBlob = {
    profile: {
      profession: profile?.profession || "",
      industry: profile?.industry || "",
      experienceYears: profile?.experienceYears || 0,
      companyName: profile?.companyName || "",
      productName: profile?.productName || "",
      productDescription: profile?.productDescription || "",
      targetAudience: profile?.targetAudience || "",
      bio: profile?.bio || "",
      goals: profile?.goals || "",
    },
    themes: pillars.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description || "",
      context: themeContexts
        .filter((tc: ThemeContext) => tc.themeId === p.id)
        .map((tc: ThemeContext) => ({ question: tc.question, answer: tc.answer })),
    })),
    voice: {
      tone: voice["tone"] || "professional",
      style: voice["style"] || "conversational",
      vocabulary: voice["vocabulary"] || "",
      avoid: voice["avoid"] || "",
      analysis: voiceAnalysis,
      sampleCount,
    },
    schedule: schedule.reduce((acc, s) => {
      acc[s.day] = s.pillarId
      return acc
    }, {} as Record<string, string>),
    updatedAt: new Date().toISOString(),
  }

  // Cache the context blob
  await supabaseDb.updateSetting(CONTEXT_KEY, JSON.stringify(contextBlob), userId)

  return contextBlob
}
