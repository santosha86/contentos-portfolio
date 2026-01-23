import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"
import { v4 as uuidv4 } from "uuid"

export interface VoiceSample {
  id: string
  content: string
  platform: "linkedin" | "twitter"
  addedAt: string
}

const VOICE_SAMPLES_KEY = "voice_samples"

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
    const voice = await supabaseDb.getVoice(userId)

    const samplesJson = voice[VOICE_SAMPLES_KEY]
    const samples: VoiceSample[] = samplesJson ? JSON.parse(samplesJson) : []

    return NextResponse.json({
      success: true,
      samples,
    })
  } catch (error) {
    console.error("Error getting voice samples:", error)
    return NextResponse.json(
      { error: "Failed to get voice samples" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { content, platform } = await request.json()

    if (!content || typeof content !== "string") {
      return NextResponse.json(
        { error: "Content is required" },
        { status: 400 }
      )
    }

    if (!platform || !["linkedin", "twitter"].includes(platform)) {
      return NextResponse.json(
        { error: "Platform must be 'linkedin' or 'twitter'" },
        { status: 400 }
      )
    }

    if (content.length < 50) {
      return NextResponse.json(
        { error: "Sample content must be at least 50 characters" },
        { status: 400 }
      )
    }

    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId
    const voice = await supabaseDb.getVoice(userId)

    // Get existing samples
    const samplesJson = voice[VOICE_SAMPLES_KEY]
    const samples: VoiceSample[] = samplesJson ? JSON.parse(samplesJson) : []

    // Limit to 5 samples max
    if (samples.length >= 5) {
      return NextResponse.json(
        { error: "Maximum 5 voice samples allowed. Remove one to add more." },
        { status: 400 }
      )
    }

    // Add new sample
    const newSample: VoiceSample = {
      id: uuidv4(),
      content: content.trim(),
      platform,
      addedAt: new Date().toISOString(),
    }

    samples.push(newSample)

    // Save updated samples - update the voice record
    const updatedVoice = { ...voice, [VOICE_SAMPLES_KEY]: JSON.stringify(samples) }
    await supabaseDb.updateVoice(updatedVoice, userId)

    return NextResponse.json({
      success: true,
      sample: newSample,
      totalSamples: samples.length,
    })
  } catch (error) {
    console.error("Error adding voice sample:", error)
    return NextResponse.json(
      { error: "Failed to add voice sample" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sampleId = searchParams.get("id")

    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    }

    const userId = sessionData.user.userId
    const voice = await supabaseDb.getVoice(userId)

    const samplesJson = voice[VOICE_SAMPLES_KEY]
    let samples: VoiceSample[] = samplesJson ? JSON.parse(samplesJson) : []

    if (sampleId) {
      // Delete specific sample
      const originalLength = samples.length
      samples = samples.filter(s => s.id !== sampleId)

      if (samples.length === originalLength) {
        return NextResponse.json(
          { error: "Sample not found" },
          { status: 404 }
        )
      }
    } else {
      // Delete all samples
      samples = []
    }

    // Save updated samples - update the voice record
    const updatedVoice: Record<string, string> = { ...voice, [VOICE_SAMPLES_KEY]: JSON.stringify(samples) }

    // Also clear the analysis if all samples are deleted
    if (samples.length === 0) {
      updatedVoice["voice_analysis"] = ""
    }

    await supabaseDb.updateVoice(updatedVoice, userId)

    return NextResponse.json({
      success: true,
      remainingSamples: samples.length,
    })
  } catch (error) {
    console.error("Error deleting voice sample:", error)
    return NextResponse.json(
      { error: "Failed to delete voice sample" },
      { status: 500 }
    )
  }
}
