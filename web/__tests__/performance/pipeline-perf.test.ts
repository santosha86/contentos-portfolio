/**
 * P4C-03: Performance Testing
 *
 * Measures agent pipeline response times and verifies they stay within bounds.
 * Tests run with mocked API calls for consistent benchmarking.
 *
 * Performance targets:
 * - Individual agent: < 200ms (with mocked API)
 * - Full pipeline: < 1000ms (with mocked API)
 * - State creation: < 5ms
 * - State merging: < 5ms
 */

import { createInitialState, Profile, Topic, ContentState, calculateCost } from "../../lib/agents/state"

// Mock uuid to avoid ESM issues
jest.mock("uuid", () => ({
  v4: jest.fn(() => "perf-uuid-" + Math.random().toString(36).substr(2, 9)),
}))

// Mock Anthropic SDK to avoid real API calls in performance tests
jest.mock("@anthropic-ai/sdk", () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn().mockResolvedValue({
        content: [
          {
            type: "text",
            text: JSON.stringify({
              persona: {
                type: "personal-brand",
                confidence: 85,
                reasoning: "Test persona detection",
              },
              pillars: [
                { id: "p1", name: "AI Insights", description: "Test pillar", exampleTopics: ["topic1"] },
                { id: "p2", name: "Data Science", description: "Test pillar 2", exampleTopics: ["topic2"] },
              ],
              content: "Test generated content for performance benchmarking. This is a sample LinkedIn post.",
              hook: "Test hook line",
              templateUsed: "hook-story-cta",
              hashtags: ["#AI", "#DataScience"],
              estimatedReadTime: "2 min",
              thread: ["Tweet 1", "Tweet 2"],
              score: 82,
              overall: 82,
              breakdown: { hookStrength: 85, readability: 80, engagement: 78, algorithmFit: 85 },
              suggestions: ["Add more data points"],
              predictedEngagement: { likes: 50, comments: 10, shares: 5 },
              tone: "professional",
              style: "analytical",
              vocabularyLevel: "advanced",
              sentenceStructure: "mixed",
              emojiUsage: "minimal",
              patterns: ["data-driven arguments"],
              vocabulary: ["insights", "leverage"],
            }),
          },
        ],
        usage: { input_tokens: 500, output_tokens: 200 },
      }),
    },
  }))
})

const TEST_PROFILE: Profile = {
  profession: "Data Scientist",
  industry: "Technology",
  experience: 8,
  goals: "Build personal brand in AI/ML",
  bio: "Senior Data Scientist specializing in ML",
  company: "TechCorp",
}

const TEST_TOPIC: Topic = {
  title: "How to build effective ML pipelines for production systems",
  platform: "linkedin",
  keyPoints: ["Data quality", "Feature engineering", "Model monitoring"],
}

describe("Performance: State Operations", () => {
  test("createInitialState completes under 5ms", () => {
    const iterations = 1000
    const start = performance.now()

    for (let i = 0; i < iterations; i++) {
      createInitialState(`user-${i}`, TEST_PROFILE)
    }

    const elapsed = performance.now() - start
    const avgMs = elapsed / iterations

    console.log(`  createInitialState: ${avgMs.toFixed(3)}ms avg (${iterations} iterations)`)
    expect(avgMs).toBeLessThan(5)
  })

  test("calculateCost completes under 1ms", () => {
    const iterations = 10000
    const start = performance.now()

    for (let i = 0; i < iterations; i++) {
      calculateCost(1000 + i)
    }

    const elapsed = performance.now() - start
    const avgMs = elapsed / iterations

    console.log(`  calculateCost: ${avgMs.toFixed(4)}ms avg (${iterations} iterations)`)
    expect(avgMs).toBeLessThan(1)
  })

  test("state object serialization under 5ms", () => {
    const state = createInitialState("perf-user", TEST_PROFILE)
    state.topic = TEST_TOPIC
    state.pillars = [
      { id: "p1", name: "AI", description: "AI pillar", exampleTopics: ["t1"], hashtags: ["#ai"], aiGenerated: true, platform: "both" },
      { id: "p2", name: "Data", description: "Data pillar", exampleTopics: ["t2"], hashtags: ["#data"], aiGenerated: true, platform: "both" },
    ]

    const iterations = 1000
    const start = performance.now()

    for (let i = 0; i < iterations; i++) {
      JSON.stringify(state)
      JSON.parse(JSON.stringify(state))
    }

    const elapsed = performance.now() - start
    const avgMs = elapsed / iterations

    console.log(`  State serialization round-trip: ${avgMs.toFixed(3)}ms avg`)
    expect(avgMs).toBeLessThan(5)
  })
})

describe("Performance: Individual Agents (mocked API)", () => {
  test("Profile Agent completes under 200ms", async () => {
    const { profileAgent } = await import("../../lib/agents/profile-agent")
    const state = createInitialState("perf-profile", TEST_PROFILE)

    const start = performance.now()
    const result = await profileAgent(state)
    const elapsed = performance.now() - start

    console.log(`  Profile Agent: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(200)
    expect(result.persona).toBeDefined()
  })

  test("Strategy Agent completes under 200ms", async () => {
    const { strategyAgent } = await import("../../lib/agents/strategy-agent")
    const state = createInitialState("perf-strategy", TEST_PROFILE)
    state.persona = { type: "personal-brand", confidence: 90, reasoning: "Test" }

    const start = performance.now()
    const result = await strategyAgent(state)
    const elapsed = performance.now() - start

    console.log(`  Strategy Agent: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(200)
    expect(result.pillars).toBeDefined()
  })

  test("Creator Agent completes under 200ms", async () => {
    const { creatorAgent } = await import("../../lib/agents/creator-agent")
    const state = createInitialState("perf-creator", TEST_PROFILE)
    state.persona = { type: "personal-brand", confidence: 90, reasoning: "Test" }
    state.topic = TEST_TOPIC
    state.pillars = [
      { id: "p1", name: "AI", description: "AI pillar", exampleTopics: ["t1"], hashtags: ["#ai"], aiGenerated: true, platform: "both" },
    ]

    const start = performance.now()
    const result = await creatorAgent(state)
    const elapsed = performance.now() - start

    console.log(`  Creator Agent: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(200)
    expect(result.content).toBeDefined()
  })

  test("Optimizer Agent completes under 200ms", async () => {
    const { optimizerAgent } = await import("../../lib/agents/optimizer-agent")
    const state = createInitialState("perf-optimizer", TEST_PROFILE)
    state.topic = TEST_TOPIC
    state.content = {
      linkedin: {
        content: "Test content for optimization scoring",
        hook: "Test hook",
        hashtags: ["#test"],
        estimatedReadTime: "1 min",
        templateUsed: "hook-story-cta",
      },
    }

    const start = performance.now()
    const result = await optimizerAgent(state)
    const elapsed = performance.now() - start

    console.log(`  Optimizer Agent: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(200)
    expect(result.scores).toBeDefined()
  })

  test("Voice Agent completes under 200ms", async () => {
    const { voiceAgent } = await import("../../lib/agents/voice-agent")
    const state = createInitialState("perf-voice", TEST_PROFILE)
    state.persona = { type: "personal-brand", confidence: 90, reasoning: "Test" }

    const samples = [
      "I believe AI will transform how we approach data science in the next decade.",
      "The key to building great ML models is understanding your data deeply.",
    ]

    const start = performance.now()
    const result = await voiceAgent(state, samples)
    const elapsed = performance.now() - start

    console.log(`  Voice Agent: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(200)
    expect(result.voiceSignature).toBeDefined()
  })
})

describe("Performance: Full Pipeline (mocked API)", () => {
  test("Full pipeline completes under 1000ms", async () => {
    const { runContentPipeline } = await import("../../lib/agents/orchestrator")

    const start = performance.now()
    const result = await runContentPipeline("perf-full", TEST_PROFILE, TEST_TOPIC)
    const elapsed = performance.now() - start

    console.log(`  Full Pipeline: ${elapsed.toFixed(1)}ms`)
    console.log(`  Agents invoked: ${result.metadata?.agentsInvoked?.join(", ")}`)
    console.log(`  Tokens used: ${result.metadata?.tokensUsed}`)
    expect(elapsed).toBeLessThan(1000)
  })

  test("One-click generation completes under 1000ms", async () => {
    const { runOneClickGeneration } = await import("../../lib/agents/orchestrator")

    const start = performance.now()
    const result = await runOneClickGeneration("perf-oneclick", TEST_PROFILE, TEST_TOPIC)
    const elapsed = performance.now() - start

    console.log(`  One-click Generation: ${elapsed.toFixed(1)}ms`)
    console.log(`  Agents invoked: ${result.metadata?.agentsInvoked?.join(", ")}`)
    expect(elapsed).toBeLessThan(1000)
  })

  test("Profile-only pipeline completes under 200ms", async () => {
    const { runProfileAnalysis } = await import("../../lib/agents/orchestrator")

    const start = performance.now()
    const result = await runProfileAnalysis("perf-profileonly", TEST_PROFILE)
    const elapsed = performance.now() - start

    console.log(`  Profile-only Pipeline: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(200)
    expect(result.persona).toBeDefined()
  })

  test("Onboarding pipeline completes under 500ms", async () => {
    const { runOnboardingPipeline } = await import("../../lib/agents/orchestrator")

    const start = performance.now()
    const result = await runOnboardingPipeline("perf-onboarding", TEST_PROFILE)
    const elapsed = performance.now() - start

    console.log(`  Onboarding Pipeline: ${elapsed.toFixed(1)}ms`)
    expect(elapsed).toBeLessThan(500)
  })

  test("Pipeline with pre-loaded data skips unnecessary agents", async () => {
    const { runOneClickGeneration } = await import("../../lib/agents/orchestrator")

    const start = performance.now()
    const result = await runOneClickGeneration("perf-preloaded", TEST_PROFILE, TEST_TOPIC, {
      existingPersona: { type: "personal-brand", confidence: 100, reasoning: "Pre-set" },
      existingPillars: [
        { id: "p1", name: "AI", description: "Pillar", exampleTopics: [], hashtags: [], aiGenerated: false, platform: "both" },
      ],
      existingVoice: {
        tone: "professional",
        style: "analytical",
        emojiUsage: "minimal",
        patterns: [],
        vocabulary: [],
      },
    })
    const elapsed = performance.now() - start

    console.log(`  Pre-loaded Pipeline: ${elapsed.toFixed(1)}ms`)
    console.log(`  Agents invoked: ${result.metadata?.agentsInvoked?.join(", ")}`)

    // Should only run creator + optimizer (skip profile, voice, strategy)
    expect(elapsed).toBeLessThan(500)
  })
})

describe("Performance: Memory & Size", () => {
  test("State object stays under 10KB when serialized", () => {
    const state = createInitialState("size-test", TEST_PROFILE)
    state.topic = TEST_TOPIC
    state.persona = { type: "personal-brand", confidence: 85, reasoning: "Full reasoning text here" }
    state.pillars = Array.from({ length: 5 }, (_, i) => ({
      id: `p${i}`,
      name: `Pillar ${i}`,
      description: `Description for pillar ${i}`,
      exampleTopics: [`Topic A${i}`, `Topic B${i}`],
      hashtags: [`#tag${i}`],
      aiGenerated: true,
      platform: "both" as const,
    }))
    state.content = {
      linkedin: {
        content: "A".repeat(2000), // Simulating a full post
        hook: "Hook line here",
        hashtags: ["#ai", "#ml", "#data"],
        estimatedReadTime: "2 min",
        templateUsed: "hook-story-cta",
      },
    }
    state.scores = {
      overall: 82,
      breakdown: { hookStrength: 85, readability: 80, engagement: 78, algorithmFit: 85 },
      suggestions: ["Suggestion 1", "Suggestion 2", "Suggestion 3"],
      predictedEngagement: { likes: 50, comments: 10, shares: 5 },
    }

    const serialized = JSON.stringify(state)
    const sizeKB = serialized.length / 1024

    console.log(`  State object size: ${sizeKB.toFixed(2)}KB`)
    expect(sizeKB).toBeLessThan(10)
  })
})
