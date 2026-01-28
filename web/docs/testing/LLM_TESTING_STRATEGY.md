# ContentOS - LLM Testing Strategy

**Project:** ContentOS (SM Automation)
**Version:** 1.0
**Created:** 2026-01-28
**Purpose:** Testing approach for LLM-based AI features

---

## Table of Contents

1. [Introduction: Why LLM Testing is Different](#section-1-introduction-why-llm-testing-is-different)
2. [Testing Categories for ContentOS](#section-2-testing-categories-for-contentos)
3. [Route-Specific Test Patterns](#section-3-route-specific-test-patterns)
4. [Mocking Strategies for Claude API](#section-4-mocking-strategies-for-claude-api)
5. [Quality Metrics & Acceptance Criteria](#section-5-quality-metrics--acceptance-criteria)
6. [UAT Scenarios for AI Features](#section-6-uat-scenarios-for-ai-features)
7. [Test Implementation Patterns](#section-7-test-implementation-patterns)
8. [CI/CD Integration](#section-8-cicd-integration)

---

## Section 1: Introduction - Why LLM Testing is Different

### Traditional Testing vs LLM Testing

| Aspect | Traditional Testing | LLM Testing |
|--------|---------------------|-------------|
| **Output** | Deterministic | Non-deterministic |
| **Validation** | Exact match (`expect(result).toBe(expected)`) | Quality-based validation |
| **Test Cost** | Free (no API calls) | Token costs per test run |
| **Regression** | Binary pass/fail | Quality degradation measurement |
| **Mocking** | Simple function stubs | Structured response mocks with realistic data |
| **Speed** | Fast (<100ms) | Slow with live API (2-5s per call) |
| **Reproducibility** | 100% reproducible | ~80-90% similar outputs |

### Key Differences Explained

#### 1. Non-Deterministic Outputs
```typescript
// Traditional test - exact match works
expect(add(2, 3)).toBe(5)  // Always passes

// LLM test - same prompt, different outputs
const result1 = await generateTopic("AI trends")  // "Top 5 AI Trends for 2026"
const result2 = await generateTopic("AI trends")  // "AI Trends Shaping the Future"
// Both are valid! Can't use exact match
```

#### 2. Semantic Correctness vs Exact Match
```typescript
// Wrong approach for LLM
expect(result.topic).toBe("AI in Healthcare")  // May fail even if output is valid

// Correct approach - quality validation
expect(result.topic).toBeTruthy()
expect(result.topic.length).toBeLessThanOrEqual(100)
expect(containsRelevantKeywords(result.topic, ["AI", "healthcare"])).toBe(true)
```

#### 3. Token/Cost as Test Dimension
```typescript
// Track token usage as part of test assertions
const { result, usage } = await generateContent(topic)
expect(usage.totalTokens).toBeLessThan(MAX_TOKENS_PER_CALL)
expect(calculateCost(usage)).toBeLessThan(MAX_COST_PER_CALL)
```

#### 4. Prompt Regression Testing
When prompts change, outputs may degrade. Need to measure quality before/after:
```typescript
// Before prompt change: quality score = 0.85
// After prompt change: quality score = 0.72
// Regression detected! Quality dropped by 15%
```

#### 5. Guardrail Validation
```typescript
// Test that safety checks work
expect(await generateWithMaliciousInput()).toReject()
expect(await generateBeyondRateLimit()).toThrow("Rate limit exceeded")
```

---

## Section 2: Testing Categories for ContentOS

### Category Overview

| Category | Purpose | Coverage Target | Run Frequency |
|----------|---------|-----------------|---------------|
| **Prompt Validation** | Ensure prompts are well-formed | 100% routes | Every commit |
| **Output Quality** | Validate structure, length, relevance | All 7 routes | Every commit |
| **Regression Testing** | Prompt changes don't degrade quality | Critical routes | Before deployments |
| **Cost Monitoring** | Token usage tracking | Every AI call | Every commit |
| **Guardrail Testing** | Rate limits, safety checks work | All guardrail scenarios | Every commit |
| **Edge Case Testing** | Empty inputs, max tokens, malformed JSON | High-risk scenarios | Every commit |

### Category Details

#### 2.1 Prompt Validation Tests
- Verify prompt includes required context (user profile, voice config)
- Verify prompt doesn't exceed model's context window
- Verify JSON output instructions are present when needed
- Verify system message is appropriate for use case

#### 2.2 Output Quality Tests
- Structure compliance (JSON parseable, required fields present)
- Length compliance (within min/max character limits)
- Content relevance (keywords from context appear in output)
- Platform appropriateness (LinkedIn vs Twitter formats)

#### 2.3 Regression Testing
- Baseline quality scores for each route
- Automated comparison after prompt changes
- Quality degradation alerts

#### 2.4 Cost Monitoring Tests
- Token count validation (actual vs estimated)
- Cost calculation accuracy
- Budget threshold enforcement

#### 2.5 Guardrail Tests
- Rate limiting triggers at correct threshold
- Error messages are user-friendly
- Fallback mechanisms work when AI unavailable

#### 2.6 Edge Case Tests
- Empty user profile
- Maximum token input
- Malformed JSON responses
- API timeout handling
- Special characters in user input

---

## Section 3: Route-Specific Test Patterns

### ContentOS AI Routes (7 Total)

| Route | Max Tokens | Calls | Primary Validation |
|-------|------------|-------|-------------------|
| `/api/generate/topics` | 2000 | 1 | JSON array, topic structure |
| `/api/generate/content` | 3500 | 3 | LinkedIn/Twitter formats |
| `/api/generate/template` | 3000 | 2 | Platform-specific structure |
| `/api/generate/repurpose` | 3000 | 2 | Cross-platform conversion |
| `/api/generate/trends` | 2000 | 1 | Trend urgency, relevance |
| `/api/voice/analyze` | 1500 | 1 | Voice pattern extraction |
| `/api/pillars/review` | 1500 | 1 | Recommendations structure |

### 3.1 Topic Generation (`/api/generate/topics`)

**Input:**
```typescript
{
  days: 7,
  topicsPerDay: 3,
  pillarId: "uuid",
  userId: "uuid"
}
```

**Expected Output:**
```typescript
{
  topics: [
    { topic: string, hook: string, day: number }
  ]
}
```

**Test Cases:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Valid JSON array returned | `Array.isArray(result.topics)` |
| 2 | Correct number of topics | `result.topics.length === days * topicsPerDay` |
| 3 | Each topic has required fields | `topic.topic && topic.hook && topic.day` |
| 4 | Topic length <= 100 chars | `topic.topic.length <= 100` |
| 5 | Hook length <= 200 chars | `topic.hook.length <= 200` |
| 6 | Topics are pillar-relevant | Contains pillar keywords |
| 7 | No duplicate topics | `new Set(topics).size === topics.length` |
| 8 | User context used | References user profession/industry |

### 3.2 Content Generation (`/api/generate/content`)

**3 Claude Calls:**
1. LinkedIn post generation
2. Twitter post/thread generation
3. Image prompt generation

**Test Cases for LinkedIn Post:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Length 1200-1500 chars | `post.length >= 1200 && post.length <= 1500` |
| 2 | Contains hashtags | `/#\w+/.test(post)` |
| 3 | Contains CTA | Contains question or engagement prompt |
| 4 | Matches voice guidelines | Voice keywords present |
| 5 | No emojis (unless configured) | `!/[\u{1F600}-\u{1F64F}]/u.test(post)` |

**Test Cases for Twitter Post:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Single tweet <= 280 chars | `tweet.length <= 280` |
| 2 | Thread detected when needed | Content > 280 → returns array |
| 3 | Thread tweets all valid | Each tweet <= 280 chars |
| 4 | Thread numbering (if present) | `(1/n)` format |

### 3.3 Template Generation (`/api/generate/template`)

**Test Cases:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Platform-specific format | LinkedIn vs Twitter structure |
| 2 | Prompt field usage | Template includes `{topic}` placeholder |
| 3 | Voice guidelines injected | Template matches configured voice |
| 4 | Template is reusable | Can apply to different topics |
| 5 | Hashtag strategy | LinkedIn: 3-5, Twitter: 1-3 |
| 6 | CTA included | Ends with engagement prompt |

### 3.4 Repurpose Generation (`/api/generate/repurpose`)

**LinkedIn → Twitter Tests:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Content condensed | Twitter version shorter than LinkedIn |
| 2 | Core message preserved | Key points retained |
| 3 | Thread created for long content | > 280 chars → array |
| 4 | Hashtags adapted | Fewer hashtags for Twitter |

**Twitter → LinkedIn Tests:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Content expanded | LinkedIn version longer |
| 2 | Professional tone maintained | Appropriate for LinkedIn |
| 3 | Context added | More detail than original |

### 3.5 Trend Analysis (`/api/generate/trends`)

**Test Cases:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Valid JSON structure | Parseable, required fields |
| 2 | Trends aligned with pillars | Related to user's themes |
| 3 | Urgency classification | "hot", "emerging", "stable" |
| 4 | Actionable suggestions | Content ideas included |
| 5 | User context applied | Industry-relevant trends |
| 6 | Timestamp freshness | Not suggesting outdated trends |

### 3.6 Voice Analysis (`/api/voice/analyze`)

**Test Cases:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Minimum samples required | Requires 2+ samples |
| 2 | Pattern extraction | Identifies writing patterns |
| 3 | Tone classification | "casual", "formal", "conversational" |
| 4 | Vocabulary analysis | Common phrases identified |
| 5 | Guidelines coherent | Can be used in prompts |
| 6 | JSON structure valid | All required fields present |
| 7 | Sample size impact | More samples → richer analysis |
| 8 | Handles diverse samples | Works with varied content |

### 3.7 Pillar Review (`/api/pillars/review`)

**Test Cases:**
| # | Test Case | Validation |
|---|-----------|------------|
| 1 | Valid recommendations | "add", "remove", "modify", "keep" |
| 2 | Performance data used | References engagement metrics |
| 3 | Priority classification | "high", "medium", "low" |
| 4 | Reasoning provided | Explains each recommendation |
| 5 | Balanced suggestions | Mix of actions, not all same type |
| 6 | User profile considered | Industry-relevant suggestions |
| 7 | Handles no data | Returns basic fallback |
| 8 | JSON structure | All required fields |
| 9 | Max recommendations | <= 10 per review |
| 10 | Actionable next steps | Clear implementation guidance |

---

## Section 4: Mocking Strategies for Claude API

### Mock Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      MOCK ARCHITECTURE                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Test File                    Mock Layer                         │
│  ─────────                    ──────────                         │
│  topics.test.ts     ──────►   claude-mock.ts                    │
│                               ┌─────────────────────┐           │
│                               │ createTopicsResponse │           │
│                               │ createContentResponse│           │
│                               │ createErrorResponse  │           │
│                               └─────────────────────┘           │
│                                        │                         │
│                                        ▼                         │
│                               ┌─────────────────────┐           │
│                               │ fixtures.ts          │           │
│                               │ - Mock user profiles │           │
│                               │ - Mock pillars       │           │
│                               │ - Expected outputs   │           │
│                               └─────────────────────┘           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 4.1 Response Structure Mock

```typescript
// __tests__/helpers/claude-mock.ts

import Anthropic from "@anthropic-ai/sdk"

export interface MockUsage {
  input_tokens: number
  output_tokens: number
}

export function createMockClaudeResponse(
  text: string,
  usage: MockUsage = { input_tokens: 500, output_tokens: 300 }
): Anthropic.Message {
  return {
    id: "msg_mock",
    type: "message",
    role: "assistant",
    content: [{ type: "text", text }],
    model: "claude-sonnet-4-20250514",
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: {
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
    },
  }
}

// Topic-specific mock
export function createTopicsResponse(topics: Array<{topic: string, hook: string, day: number}>) {
  return createMockClaudeResponse(
    JSON.stringify(topics),
    { input_tokens: 800, output_tokens: 600 }
  )
}

// Content-specific mock
export function createContentResponse(linkedin: string, twitter: string, imagePrompt: string) {
  return {
    linkedin: createMockClaudeResponse(linkedin, { input_tokens: 1000, output_tokens: 800 }),
    twitter: createMockClaudeResponse(twitter, { input_tokens: 800, output_tokens: 400 }),
    imagePrompt: createMockClaudeResponse(imagePrompt, { input_tokens: 500, output_tokens: 100 }),
  }
}
```

### 4.2 Quality-Based Mocks

```typescript
// For testing quality validation logic

export function createQualityMock(quality: "high" | "medium" | "low") {
  const templates = {
    high: {
      topic: "5 Advanced ML Techniques for Production Systems",
      hook: "After deploying 50+ ML models, here are the patterns that actually work...",
    },
    medium: {
      topic: "ML Tips for Developers",
      hook: "Some useful tips about machine learning",
    },
    low: {
      topic: "ML",
      hook: "tips",  // Too short
    },
  }
  return createTopicsResponse([{ ...templates[quality], day: 1 }])
}
```

### 4.3 Error Mocks

```typescript
// For testing error handling

export function createRateLimitError() {
  const error = new Error("Rate limit exceeded")
  error.name = "APIError"
  ;(error as any).status = 429
  throw error
}

export function createTimeoutError() {
  const error = new Error("Request timeout")
  error.name = "TimeoutError"
  throw error
}

export function createInvalidJSONResponse() {
  return createMockClaudeResponse(
    "This is not valid JSON {broken",
    { input_tokens: 500, output_tokens: 50 }
  )
}
```

### 4.4 Jest Mock Setup

```typescript
// In test file setup

import * as claudeModule from "@/lib/claude"
import { createTopicsResponse } from "./helpers/claude-mock"

jest.mock("@/lib/claude")

beforeEach(() => {
  jest.clearAllMocks()

  // Default mock - can be overridden per test
  ;(claudeModule.generateWithClaude as jest.Mock).mockResolvedValue(
    createTopicsResponse([
      { topic: "Test Topic", hook: "Test hook", day: 1 }
    ])
  )
})
```

---

## Section 5: Quality Metrics & Acceptance Criteria

### Metric Categories

#### 5.1 Structure Metrics (Binary)
These are pass/fail - no partial credit.

| Metric | Measurement | Threshold |
|--------|-------------|-----------|
| JSON Parse Success | `JSON.parse(response)` succeeds | 100% |
| Required Fields Present | All fields in schema exist | 100% |
| Data Types Correct | Fields match expected types | 100% |

#### 5.2 Quality Metrics (Scored)
These are scored 0-100%.

| Metric | Measurement | Threshold |
|--------|-------------|-----------|
| Length Compliance | Within min/max range | 95% |
| Context Usage | User profile keywords in output | 90% |
| Relevance Score | Pillar keywords present | 80% |
| Voice Match | Tone matches configuration | 85% |

#### 5.3 Efficiency Metrics
Track but don't fail tests on these.

| Metric | Measurement | Alert Threshold |
|--------|-------------|-----------------|
| Token Efficiency | Actual / Estimated tokens | > 120% |
| Response Time | API call duration | > 5s |
| Cost per Call | Token cost in USD | > $0.02 |

### Quality Validation Functions

```typescript
// __tests__/helpers/quality-validators.ts

export interface QualityScore {
  score: number  // 0-100
  passed: boolean
  details: Record<string, boolean | number>
}

export function validateTopicQuality(topic: {
  topic: string
  hook: string
  day: number
}): QualityScore {
  const checks = {
    hasRequiredFields: !!(topic.topic && topic.hook && topic.day),
    topicLength: topic.topic.length <= 100,
    hookLength: topic.hook.length <= 200,
    notGeneric: !GENERIC_PHRASES.some(p =>
      topic.topic.toLowerCase().includes(p.toLowerCase())
    ),
    hasActionableHook: topic.hook.length >= 20,
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

export function validateLinkedInPost(post: string): QualityScore {
  const checks = {
    lengthMin: post.length >= 1200,
    lengthMax: post.length <= 1500,
    hasHashtags: /#\w+/.test(post),
    hasCTA: /\?|comment|share|thoughts|agree/i.test(post),
    noBrokenMarkdown: !/\[.*\]\(\)/.test(post),
    noPlaceholders: !/\{[^}]+\}/.test(post),
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

export function validateTwitterPost(post: string | string[]): QualityScore {
  const tweets = Array.isArray(post) ? post : [post]

  const checks = {
    allUnder280: tweets.every(t => t.length <= 280),
    notEmpty: tweets.every(t => t.length > 0),
    noOrphanedThreads: tweets.length === 1 || tweets.length >= 2,
    hasContent: tweets.join("").length >= 100,
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

const GENERIC_PHRASES = [
  "5 tips",
  "how to",
  "the ultimate guide",
  "you won't believe",
  "game changer",
  "mind blowing",
]
```

### Acceptance Criteria by Route

| Route | Quality Threshold | Structure Required | Efficiency Alert |
|-------|-------------------|-------------------|------------------|
| `/api/generate/topics` | 80% | 100% | > 2500 tokens |
| `/api/generate/content` | 85% | 100% | > 4000 tokens |
| `/api/generate/template` | 80% | 100% | > 3500 tokens |
| `/api/generate/repurpose` | 80% | 100% | > 3500 tokens |
| `/api/generate/trends` | 75% | 100% | > 2500 tokens |
| `/api/voice/analyze` | 80% | 100% | > 2000 tokens |
| `/api/pillars/review` | 75% | 100% | > 2000 tokens |

---

## Section 6: UAT Scenarios for AI Features

### Overview

UAT (User Acceptance Testing) for LLM features requires manual testing because:
1. Quality is subjective (does it "feel" right to the user?)
2. Context sensitivity (is it appropriate for the persona?)
3. Edge cases are hard to automate (unusual professions, niche industries)

### UAT Scenario Format

```
Scenario: [Name]
Persona: [User type]
Preconditions: [Setup required]
Steps:
  1. [Action]
  2. [Action]
Expected Result: [What success looks like]
Quality Criteria: [How to judge pass/fail]
```

### Scenario 1: New User Topic Generation

**Scenario:** Topics are relevant to user's profession

**Persona:** Data Scientist in AI/ML industry

**Preconditions:**
- New user account created
- Profile completed with: profession "Data Scientist", industry "AI/ML", 8 years experience

**Steps:**
1. Complete onboarding with "Thought Leader" persona
2. Select "Industry Insights" pillar
3. Navigate to Topics page
4. Click "Generate Week" for 7 days, 3 topics/day

**Expected Result:**
- 21 topics generated
- Topics are AI/ML specific (not generic marketing topics)
- Hooks reference data science concepts

**Quality Criteria:**
- Pass: 18+ topics (85%) are profession-relevant
- Fail: <15 topics (70%) are profession-relevant

### Scenario 2: Content Quality Consistency

**Scenario:** Generated content follows voice guidelines

**Persona:** Builder with "Casual, Conversational" voice

**Preconditions:**
- User has voice configured as "casual, conversational, uses emojis sparingly"

**Steps:**
1. Generate 5 LinkedIn posts for different topics
2. Review each post's tone and style

**Expected Result:**
- Posts use conversational language
- No overly formal corporate speak
- Consistent tone across all 5 posts

**Quality Criteria:**
- Pass: 4/5 posts match voice guidelines
- Fail: <3/5 posts match

### Scenario 3: Repurposing Accuracy

**Scenario:** LinkedIn to Twitter conversion preserves message

**Persona:** Any

**Preconditions:**
- Existing LinkedIn post (1200+ characters)

**Steps:**
1. Select a LinkedIn post from content calendar
2. Click "Repurpose to Twitter"
3. Compare original and repurposed versions

**Expected Result:**
- Core message preserved
- Thread created if content > 280 chars
- Each tweet is standalone readable

**Quality Criteria:**
- Pass: Key points from LinkedIn appear in Twitter version
- Fail: Twitter version misses main message or is incoherent

### Scenario 4: Voice Learning Effectiveness

**Scenario:** AI learns and applies user's writing style

**Persona:** Any with existing content

**Preconditions:**
- User has 3+ sample posts added to voice settings

**Steps:**
1. Navigate to Voice settings
2. Click "Analyze Voice" with 3 samples
3. Review generated voice profile
4. Generate new content
5. Compare generated content to original samples

**Expected Result:**
- Voice profile captures key patterns (sentence length, vocabulary)
- New content feels similar to samples

**Quality Criteria:**
- Pass: Generated content "sounds like" the user
- Fail: Generated content is generic, doesn't match samples

### Scenario 5: Rate Limit Behavior

**Scenario:** Rate limits trigger with user-friendly messages

**Persona:** Any (test account)

**Preconditions:**
- Rate limit set to 10 AI calls per day

**Steps:**
1. Make 10 AI generation calls (any endpoint)
2. Attempt 11th call

**Expected Result:**
- First 10 calls succeed
- 11th call shows friendly error message
- Error includes when limit resets

**Quality Criteria:**
- Pass: Error message is clear and non-technical
- Fail: Raw error or generic "something went wrong"

### Scenario 6: Empty Profile Handling

**Scenario:** AI handles minimal user context gracefully

**Persona:** New user with minimal profile

**Preconditions:**
- User with only required fields (name, email)
- No profession, industry, or goals filled in

**Steps:**
1. Navigate to Topics page
2. Attempt to generate topics

**Expected Result:**
- Either: Prompts user to complete profile first
- Or: Generates generic but usable topics with note about personalization

**Quality Criteria:**
- Pass: Clear guidance or usable fallback
- Fail: Error or completely irrelevant content

### Scenario 7: Platform Format Compliance

**Scenario:** Generated content follows platform best practices

**Persona:** Any

**Steps:**
1. Generate LinkedIn post
2. Verify: 1200-1500 chars, professional tone, 3-5 hashtags
3. Generate Twitter thread
4. Verify: Each tweet <280 chars, numbered, coherent standalone

**Quality Criteria:**
- Pass: All platform requirements met
- Fail: Content exceeds limits or is malformatted

### Scenario 8: Pillar Balance Recommendation

**Scenario:** AI recommends balanced pillar strategy

**Persona:** User with skewed content history

**Preconditions:**
- User has 20 posts: 15 in Pillar A, 3 in Pillar B, 2 in Pillar C

**Steps:**
1. Navigate to Pillars page
2. Click "Review Strategy"

**Expected Result:**
- AI notes over-reliance on Pillar A
- Suggests topics for underused pillars

**Quality Criteria:**
- Pass: Recommendations address the imbalance
- Fail: Generic recommendations ignoring usage data

---

## Section 7: Test Implementation Patterns

### 7.1 Basic Structure Test

```typescript
// __tests__/llm/topics.test.ts

import { POST } from "@/app/api/generate/topics/route"
import { createTopicsResponse, createMockClaudeResponse } from "../helpers/claude-mock"
import { mockUserProfile, mockPillar } from "../helpers/fixtures"

// Mock dependencies
jest.mock("@/lib/session", () => ({
  getCurrentUser: jest.fn().mockResolvedValue({
    user: mockUserProfile,
    session: { sessionId: "test" }
  })
}))

jest.mock("@anthropic-ai/sdk", () => ({
  default: jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn()
    }
  }))
}))

describe("Topic Generation API", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe("Output Structure", () => {
    it("should return valid JSON array", async () => {
      const mockTopics = [
        { topic: "Test Topic 1", hook: "Hook 1", day: 1 },
        { topic: "Test Topic 2", hook: "Hook 2", day: 2 },
      ]

      // Setup mock
      const anthropic = require("@anthropic-ai/sdk").default
      anthropic.mockImplementation(() => ({
        messages: {
          create: jest.fn().mockResolvedValue(
            createTopicsResponse(mockTopics)
          )
        }
      }))

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 2,
          topicsPerDay: 1,
          pillarId: mockPillar.id,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(Array.isArray(data.topics)).toBe(true)
      expect(data.topics).toHaveLength(2)
    })

    it("each topic should have required fields", async () => {
      // ... similar setup

      const response = await POST(request)
      const data = await response.json()

      data.topics.forEach((topic: any) => {
        expect(topic).toHaveProperty("topic")
        expect(topic).toHaveProperty("hook")
        expect(topic).toHaveProperty("day")
        expect(typeof topic.topic).toBe("string")
        expect(typeof topic.hook).toBe("string")
        expect(typeof topic.day).toBe("number")
      })
    })
  })
})
```

### 7.2 Quality Validation Test

```typescript
describe("Output Quality", () => {
  it("topics should meet quality threshold", async () => {
    const response = await POST(request)
    const data = await response.json()

    const qualityScores = data.topics.map(validateTopicQuality)
    const avgScore = qualityScores.reduce((sum, q) => sum + q.score, 0) / qualityScores.length

    expect(avgScore).toBeGreaterThanOrEqual(80)
  })

  it("LinkedIn post should meet length requirements", async () => {
    const response = await POST(contentRequest)
    const data = await response.json()

    const quality = validateLinkedInPost(data.linkedInDraft)

    expect(quality.details.lengthMin).toBe(true)
    expect(quality.details.lengthMax).toBe(true)
    expect(quality.passed).toBe(true)
  })
})
```

### 7.3 Error Handling Test

```typescript
describe("Error Handling", () => {
  it("should handle rate limit gracefully", async () => {
    const anthropic = require("@anthropic-ai/sdk").default
    anthropic.mockImplementation(() => ({
      messages: {
        create: jest.fn().mockRejectedValue(createRateLimitError())
      }
    }))

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(429)
    expect(data.error).toContain("rate limit")
  })

  it("should handle invalid JSON response", async () => {
    const anthropic = require("@anthropic-ai/sdk").default
    anthropic.mockImplementation(() => ({
      messages: {
        create: jest.fn().mockResolvedValue(createInvalidJSONResponse())
      }
    }))

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toContain("parse")
  })
})
```

### 7.4 Guardrail Test

```typescript
describe("Guardrails", () => {
  it("should enforce daily rate limit", async () => {
    // Mock usage at limit
    jest.mock("@/lib/ai-usage", () => ({
      getAIUsageToday: jest.fn().mockResolvedValue({ calls: 50 })
    }))

    const response = await POST(request)

    expect(response.status).toBe(429)
    expect(await response.json()).toMatchObject({
      error: expect.stringContaining("limit"),
      resetsAt: expect.any(String),
    })
  })

  it("should track token usage after successful call", async () => {
    const trackUsage = jest.fn()
    jest.mock("@/lib/ai-usage", () => ({
      trackAIUsage: trackUsage
    }))

    await POST(request)

    expect(trackUsage).toHaveBeenCalledWith(
      expect.any(String),  // userId
      "generate/topics",   // endpoint
      expect.any(Number),  // tokens
      expect.any(Number),  // cost
    )
  })
})
```

---

## Section 8: CI/CD Integration

### Test Execution Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                    CI/CD TEST PIPELINE                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Every Commit (CI)                      Weekly (Staging)         │
│  ────────────────                       ──────────────           │
│  • Unit tests (mocked)     ──────►     • Live API tests          │
│  • Integration tests (mocked)          • Quality regression      │
│  • Guardrail tests                     • Cost validation         │
│  • Quality validators                                            │
│                                                                  │
│  Time: ~2 min                          Time: ~15 min             │
│  Cost: $0                              Budget: 100K tokens       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 8.1 CI Configuration (Every Commit)

```yaml
# .github/workflows/test.yml

name: LLM Tests
on: [push, pull_request]

jobs:
  llm-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"

      - name: Install dependencies
        run: npm ci

      - name: Run LLM unit tests (mocked)
        run: npm test -- --testPathPattern="__tests__/llm"
        env:
          # No CLAUDE_API_KEY - tests use mocks
          NODE_ENV: test
```

### 8.2 Staging Pipeline (Weekly)

```yaml
# .github/workflows/llm-regression.yml

name: LLM Quality Regression
on:
  schedule:
    - cron: "0 0 * * 0"  # Weekly on Sunday
  workflow_dispatch:

jobs:
  llm-live-tests:
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4

      - name: Run live LLM tests
        run: npm run test:llm:live
        env:
          CLAUDE_API_KEY: ${{ secrets.CLAUDE_API_KEY_STAGING }}
          LLM_TEST_BUDGET: 100000  # 100K tokens max

      - name: Upload quality report
        uses: actions/upload-artifact@v4
        with:
          name: llm-quality-report
          path: coverage/llm-quality-report.json

      - name: Check quality regression
        run: |
          current=$(cat coverage/llm-quality-report.json | jq '.avgScore')
          baseline=85
          if (( $(echo "$current < $baseline" | bc -l) )); then
            echo "Quality regression detected: $current < $baseline"
            exit 1
          fi
```

### 8.3 Cost Tracking

```typescript
// Track costs in CI
afterAll(async () => {
  const report = {
    totalTokens: global.__llmTestTokens || 0,
    totalCost: global.__llmTestCost || 0,
    testsRun: global.__llmTestCount || 0,
    avgTokensPerTest: global.__llmTestTokens / global.__llmTestCount,
    timestamp: new Date().toISOString(),
  }

  fs.writeFileSync(
    "coverage/llm-cost-report.json",
    JSON.stringify(report, null, 2)
  )

  // Fail if over budget
  if (report.totalCost > MAX_TEST_BUDGET) {
    throw new Error(`Test cost $${report.totalCost} exceeds budget $${MAX_TEST_BUDGET}`)
  }
})
```

### 8.4 Quality Alert System

```typescript
// Post-test quality check
async function checkQualityRegression() {
  const current = await loadCurrentQualityReport()
  const baseline = await loadBaselineQualityReport()

  const degradation = baseline.avgScore - current.avgScore

  if (degradation > 5) {  // 5% threshold
    await sendSlackAlert({
      channel: "#ai-quality",
      message: `Quality regression detected!
        Baseline: ${baseline.avgScore}%
        Current: ${current.avgScore}%
        Degradation: ${degradation}%

        Review recent prompt changes.`,
    })
  }
}
```

---

## Appendix: Test File Inventory

### New Test Files to Create

| File | Tests | Purpose |
|------|-------|---------|
| `__tests__/llm/topics.test.ts` | 8 | Topic generation |
| `__tests__/llm/content.test.ts` | 10 | Content generation |
| `__tests__/llm/template.test.ts` | 6 | Template generation |
| `__tests__/llm/repurpose.test.ts` | 8 | Content repurposing |
| `__tests__/llm/trends.test.ts` | 6 | Trend analysis |
| `__tests__/llm/voice-analyze.test.ts` | 8 | Voice analysis |
| `__tests__/llm/pillars-review.test.ts` | 10 | Pillar review |
| `__tests__/llm/guardrails.test.ts` | 6 | Rate limiting, costs |
| `__tests__/helpers/claude-mock.ts` | - | Mock utilities |
| `__tests__/helpers/quality-validators.ts` | 12 | Validation functions |
| `__tests__/helpers/fixtures.ts` | - | Test data |

### Total New Tests: ~96

### Current Test Count: 307+
### Target Test Count: ~400+

---

**Document Version:** 1.0
**Last Updated:** 2026-01-28
**Next Review:** After Phase 4D implementation
