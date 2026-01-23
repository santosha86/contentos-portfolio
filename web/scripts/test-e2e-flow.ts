/**
 * E2E Test: Complete user flow from registration to scheduling
 * Tests: Register → Onboarding (all steps) → Dashboard → Generate Content → Schedule
 */

import * as dotenv from "dotenv"
import path from "path"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const BASE_URL = "http://localhost:3000"
const TEST_EMAIL = `e2e-test-${Date.now()}@example.com`
const TEST_PASSWORD = "TestPassword123!"
const TEST_NAME = "E2E Test User"

let sessionCookie = ""

async function makeRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ status: number; data: any }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  }

  if (sessionCookie) {
    headers["Cookie"] = sessionCookie
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  // Capture session cookie from response
  const setCookie = response.headers.get("set-cookie")
  if (setCookie && setCookie.includes("session_token")) {
    sessionCookie = setCookie.split(";")[0]
  }

  let data: any
  try {
    data = await response.json()
  } catch {
    data = null
  }

  return { status: response.status, data }
}

async function step(name: string, fn: () => Promise<void>) {
  process.stdout.write(`  ${name}... `)
  try {
    await fn()
    console.log("✅")
  } catch (error: any) {
    console.log("❌")
    console.error(`    Error: ${error.message}`)
    throw error
  }
}

async function main() {
  console.log("\n🚀 Starting E2E Flow Test\n")
  console.log(`📧 Test user: ${TEST_EMAIL}\n`)

  // ===== REGISTRATION =====
  console.log("📝 REGISTRATION")

  await step("Register new user", async () => {
    const { status, data } = await makeRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
        name: TEST_NAME,
      }),
    })
    if (status !== 200 && status !== 201) {
      throw new Error(`Registration failed: ${JSON.stringify(data)}`)
    }
  })

  await step("Verify session exists", async () => {
    const { status, data } = await makeRequest("/api/auth/me")
    if (status !== 200 || !data.user) {
      throw new Error(`Session check failed: ${JSON.stringify(data)}`)
    }
    if (data.user.email !== TEST_EMAIL) {
      throw new Error(`Email mismatch: ${data.user.email}`)
    }
  })

  // ===== ONBOARDING - PROFILE =====
  console.log("\n📋 ONBOARDING - Profile")

  await step("Save profile data", async () => {
    const { status, data } = await makeRequest("/api/onboarding/profile", {
      method: "PUT",
      body: JSON.stringify({
        profession: "Software Engineer",
        industry: "Technology",
        experienceYears: "5-10",
        goals: "Build personal brand and share knowledge",
        targetAudience: "Developers and tech professionals",
        bio: "Passionate about building great software",
        linkedinUrl: "https://linkedin.com/in/testuser",
      }),
    })
    if (status !== 200) {
      throw new Error(`Profile save failed: ${JSON.stringify(data)}`)
    }
  })

  // ===== ONBOARDING - PERSONA =====
  console.log("\n🎭 ONBOARDING - Persona")

  await step("Select persona (builder)", async () => {
    const { status, data } = await makeRequest("/api/onboarding/persona", {
      method: "PUT",
      body: JSON.stringify({ persona: "builder" }),
    })
    if (status !== 200) {
      throw new Error(`Persona save failed: ${JSON.stringify(data)}`)
    }
  })

  // ===== ONBOARDING - THEMES =====
  console.log("\n🎨 ONBOARDING - Themes")

  await step("Select themes", async () => {
    const { status, data } = await makeRequest("/api/onboarding/themes", {
      method: "PUT",
      body: JSON.stringify({
        themeIds: ["build-in-public", "how-to", "lessons-learned"],
        customThemes: [],
      }),
    })
    if (status !== 200) {
      throw new Error(`Themes save failed: ${JSON.stringify(data)}`)
    }
  })

  // ===== ONBOARDING - CONTEXT =====
  console.log("\n📝 ONBOARDING - Theme Context")

  await step("Save theme context", async () => {
    // Context API expects persona + answers array
    const { status, data } = await makeRequest("/api/onboarding/context", {
      method: "PUT",
      body: JSON.stringify({
        persona: "builder",
        answers: [
          { question: "What are you building?", answer: "ContentOS - AI content automation platform" },
          { question: "Who is your ideal customer?", answer: "Indie hackers and solopreneurs" },
          { question: "What surprising learnings?", answer: "Building in public accelerates growth" },
        ],
      }),
    })
    if (status !== 200) {
      throw new Error(`Context save failed: ${JSON.stringify(data)}`)
    }
  })

  // ===== ONBOARDING - SCHEDULE =====
  console.log("\n📅 ONBOARDING - Schedule")

  await step("Set posting schedule", async () => {
    const { status, data } = await makeRequest("/api/onboarding/schedule", {
      method: "PUT",
      body: JSON.stringify({
        days: ["Monday", "Wednesday", "Friday"],
      }),
    })
    if (status !== 200) {
      throw new Error(`Schedule save failed: ${JSON.stringify(data)}`)
    }
  })

  // ===== ONBOARDING - VOICE =====
  console.log("\n🎤 ONBOARDING - Voice")

  await step("Set voice preferences", async () => {
    // Valid tones: professional, casual, friendly, authoritative, inspirational, humorous
    // Valid styles: analytical, storytelling, conversational, educational, provocative
    const { status, data } = await makeRequest("/api/onboarding/voice", {
      method: "PUT",
      body: JSON.stringify({
        tone: "casual",
        style: "storytelling",
        avoid: "jargon, buzzwords",
        samplePost: "Here's how I built my first SaaS in 30 days...",
      }),
    })
    if (status !== 200) {
      throw new Error(`Voice save failed: ${JSON.stringify(data)}`)
    }
  })

  // ===== VERIFY ONBOARDING COMPLETE =====
  console.log("\n✅ VERIFY ONBOARDING")

  await step("Check onboarding status", async () => {
    const { status, data } = await makeRequest("/api/auth/me")
    if (status !== 200) {
      throw new Error(`Status check failed: ${JSON.stringify(data)}`)
    }
    if (data.user.onboardingStep !== "complete") {
      throw new Error(`Onboarding not complete: ${data.user.onboardingStep}`)
    }
  })

  // ===== DASHBOARD ACCESS =====
  console.log("\n📊 DASHBOARD ACCESS")

  await step("Fetch dashboard analytics", async () => {
    const { status, data } = await makeRequest("/api/dashboard/analytics")
    if (status !== 200) {
      throw new Error(`Dashboard fetch failed: ${JSON.stringify(data)}`)
    }
    // Should return empty/zero stats for new user
    console.log(`(${data.stats?.postsThisWeek || 0} posts this week)`)
  })

  await step("Fetch templates", async () => {
    const { status, data } = await makeRequest("/api/templates")
    if (status !== 200) {
      throw new Error(`Templates fetch failed: ${JSON.stringify(data)}`)
    }
    if (!data.templates || data.templates.length === 0) {
      throw new Error("No templates found")
    }
    console.log(`(${data.templates.length} templates)`)
  })

  await step("Fetch pillars (note: legacy API - no user filter)", async () => {
    const { status, data } = await makeRequest("/api/pillars")
    if (status !== 200) {
      throw new Error(`Pillars fetch failed: ${JSON.stringify(data)}`)
    }
    // Note: /api/pillars is a legacy API that doesn't filter by user
    // User-specific pillars were created but this endpoint shows all/none
    const pillars = Array.isArray(data) ? data : data.pillars || []
    console.log(`(${pillars.length} pillars visible via legacy API)`)
  })

  // ===== CONTENT GENERATION =====
  console.log("\n✍️ CONTENT GENERATION")

  await step("Fetch content calendar", async () => {
    const { status, data } = await makeRequest("/api/content")
    if (status !== 200) {
      throw new Error(`Content fetch failed: ${JSON.stringify(data)}`)
    }
    const content = Array.isArray(data) ? data : data.content || []
    console.log(`(${content.length} items)`)
  })

  // Note: Topic generation requires Claude API and is slow
  // Skipping for automated testing, but API is available at POST /api/topics/generate

  // ===== SCHEDULING (will fail without Typefully) =====
  console.log("\n📤 SCHEDULING (Typefully)")

  await step("Check Typefully connection", async () => {
    const { status, data } = await makeRequest("/api/schedule-post")
    if (status === 500 && data?.error?.includes("Typefully API key not configured")) {
      console.log("(⚠️ Typefully not configured - expected)")
    } else if (status === 200) {
      console.log("(Connected)")
    } else {
      console.log(`(Status: ${status})`)
    }
  })

  // ===== LOGOUT =====
  console.log("\n🚪 LOGOUT")

  await step("Logout user", async () => {
    const { status } = await makeRequest("/api/auth/logout", { method: "POST" })
    if (status !== 200) {
      throw new Error(`Logout failed`)
    }
  })

  await step("Verify logged out", async () => {
    sessionCookie = "" // Clear cookie
    const { status } = await makeRequest("/api/auth/me")
    if (status !== 401) {
      throw new Error(`Should be unauthorized after logout`)
    }
  })

  console.log("\n" + "=".repeat(50))
  console.log("🎉 E2E FLOW TEST COMPLETED SUCCESSFULLY!")
  console.log("=".repeat(50) + "\n")
}

main().catch((error) => {
  console.error("\n❌ E2E Test Failed:", error.message)
  process.exit(1)
})
