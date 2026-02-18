# Delivery Plan - SM Automation (ContentOS)

> **Objective:** This document tracks the phased delivery plan for SM Automation. It serves as the single source of truth for implementation scope, progress, and decisions.

**Last Updated:** 2026-02-19

---

## Table of Contents

1. [Phase 1: MVP (Completed)](#phase-1-mvp-completed)
2. [Phase 2: Multi-User & Persona-Based Experience (Completed)](#phase-2-multi-user--persona-based-experience)
3. [Phase 3: Database Migration & Security (Completed)](#phase-3-database-migration--security-completed)
4. [Phase 4: Multi-Agent Architecture (Completed)](#phase-4-multi-agent-architecture-completed)
5. [Phase 5: Performance & Platform Strategy (Current)](#phase-5-performance--platform-strategy-current)
6. [Decision Log](#decision-log)

---

## Phase 1: MVP (Completed)

> **Status:** ✅ Completed
> **Goal:** Personal-use content automation tool running locally

### Implemented Features

| Feature ID | Feature | Status |
|------------|---------|--------|
| F1 | Theme/Pillar Management (CRUD) | ✅ Done |
| F2 | Topic Generation (7 days, 3 per day) | ✅ Done |
| F3 | Content Generation (LinkedIn + Twitter) | ✅ Done |
| F6 | Calendar View (Monthly) | ✅ Done |
| F7 | Scheduling via Typefully | ✅ Done |
| F8 | Content Pipeline (Status Management) | ✅ Done |
| F9 | Build-in-Public Templates (5 templates) | ✅ Done |
| F0 | Settings (API keys, timezone, voice) | ✅ Done |

### Tech Stack (Phase 1)
- Frontend: Next.js 14, React, TypeScript, Tailwind CSS
- UI: shadcn/ui
- Data: Google Sheets API
- AI: Claude API
- Publishing: Typefully v2 API
- Deployment: Docker

---

## Phase 2: Multi-User & Persona-Based Experience

> **Status:** 🚧 In Progress
> **Goal:** Enable multi-user support with persona-based onboarding and personalized content generation

### 2.1 Overview

Phase 2 transforms the single-user MVP into a multi-user platform with:
- User authentication (simple email/password)
- Persona-based onboarding journeys
- AI-recommended themes based on user profile
- Theme-specific context collection for better AI generation
- User-specific analytics dashboard

### 2.2 Target Personas

| Persona | Name | Profile | Primary Platform |
|---------|------|---------|------------------|
| Personal Brand Builder | Priya | Professional building career brand | LinkedIn |
| Indie Hacker | Alex | Building a product/startup | Twitter |
| Solo Founder | Maya | Non-technical B2B founder | LinkedIn |

### 2.3 Implementation Steps

#### Step 2.1: Simple Authentication
> **Priority:** High | **Status:** ✅ Completed

**Scope:**
- Email + password registration
- Login / Logout functionality
- Session management
- Password reset (basic)
- User data isolation

**Technical Approach:**
- Store users in Google Sheets (Config_Users sheet) for Phase 2
- Use JWT or session-based auth
- Hash passwords with bcrypt
- Middleware for protected routes

**Database Schema (Config_Users):**
| Column | Type | Description |
|--------|------|-------------|
| user_id | String | Unique identifier (UUID) |
| email | String | User email (unique) |
| password_hash | String | Bcrypt hashed password |
| name | String | Display name |
| created_at | DateTime | Registration timestamp |
| last_login | DateTime | Last login timestamp |
| status | String | active / inactive |

---

#### Step 2.2: User Profile Collection
> **Priority:** High | **Status:** ✅ Completed

**Scope:**
- Collect user context during onboarding
- Store profile for AI context
- Allow profile updates in settings

**Profile Fields:**
| Field | Type | Required | Example |
|-------|------|----------|---------|
| profession | String | Yes | "Software Engineer" |
| industry | String | Yes | "SaaS", "FinTech", "AI" |
| experience_years | Number | Yes | 5 |
| company_product | String | No | "ContentOS" |
| target_audience | String | Yes | "Founders and developers" |
| bio | Text | No | LinkedIn bio or short intro |
| goals | Array | Yes | ["Build brand", "Share learnings"] |

**Database Schema (Config_UserProfiles):**
| Column | Type | Description |
|--------|------|-------------|
| user_id | String | Reference to user |
| profession | String | Job title/role |
| industry | String | Industry/domain |
| experience_years | Number | Years of experience |
| company_product | String | Current company or product |
| target_audience | String | Who they want to reach |
| bio | Text | Short bio for AI context |
| goals | String | JSON array of goals |

---

#### Step 2.3: Persona Selection
> **Priority:** High | **Status:** ✅ Completed

**Scope:**
- "What's your primary goal?" selection screen
- AI recommendation based on profile
- Store selected persona for UX customization

**Persona Options:**
1. **Personal Brand Builder (Priya path)**
   - Trigger: "Build my personal brand"
   - UX: Guided, simple terminology (Themes)
   - Platform: LinkedIn first

2. **Indie Hacker (Alex path)**
   - Trigger: "Share my building journey"
   - UX: Quick setup, advanced options (Pillars)
   - Platform: Twitter first

3. **Solo Founder (Maya path)**
   - Trigger: "Establish thought leadership"
   - UX: Moderate guidance
   - Platform: LinkedIn first

**AI Recommendation Logic:**
```
IF profession contains "founder" OR "entrepreneur" OR company_product exists:
  IF goals include "build in public" → Alex path
  ELSE → Maya path
ELSE:
  → Priya path
```

---

#### Step 2.4: Theme Selection (AI-Recommended)
> **Priority:** High | **Status:** ✅ Completed

**Scope:**
- AI recommends 4-5 themes based on profile + persona
- User can accept, modify, or add custom themes
- One-time setup during onboarding

**Default Themes by Persona:**

| Persona | P1 | P2 | P3 | P4 | P5 (Optional) |
|---------|----|----|----|----|---------------|
| Priya | Industry Insights | Career Journey | Skills & Tips | Opinions | - |
| Alex | Build in Public | Technical Insights | Product Updates | Lessons & Failures | Industry Takes |
| Maya | Thought Leadership | Industry Trends | Problem-Solving | Behind the Scenes | - |

**User Flow:**
1. Show AI-recommended themes with checkboxes
2. User selects 3-5 themes
3. Option to add custom theme
4. Save selected themes to user's pillar configuration

---

#### Step 2.5: Theme-Specific Context Collection
> **Priority:** High | **Status:** ✅ Completed

**Scope:**
- For each selected theme, collect specific context
- This context improves AI content generation quality
- One-time setup, editable in settings

**Context Questions by Theme Type:**

**Build in Public:**
| Question | Field | Example |
|----------|-------|---------|
| What are you building? | product_name | "ContentOS" |
| Product type? | product_type | "AI SaaS tool" |
| Current stage? | stage | "MVP launched" |
| Key metrics to share? | metrics | "users, MRR, features shipped" |

**Technical Insights:**
| Question | Field | Example |
|----------|-------|---------|
| Your tech stack? | tech_stack | "Next.js, Python, Claude API" |
| Expertise areas? | expertise | "AI/ML, Backend, DevOps" |
| Recent challenges solved? | challenges | "Scaling API, Auth system" |

**Career Journey:**
| Question | Field | Example |
|----------|-------|---------|
| Key career milestones? | milestones | "Led team of 10, launched 3 products" |
| Career transitions? | transitions | "Dev → Tech Lead → Founder" |
| Skills mastered? | skills | "Python, Leadership, Product" |

**Industry Insights:**
| Question | Field | Example |
|----------|-------|---------|
| Your industry? | industry | "AI/SaaS" |
| Key trends you follow? | trends | "AI agents, No-code, PLG" |
| Experts you admire? | experts | "Naval, Paul Graham" |

**Database Schema (Config_ThemeContext):**
| Column | Type | Description |
|--------|------|-------------|
| user_id | String | Reference to user |
| theme_id | String | Reference to theme/pillar |
| context_key | String | Field name |
| context_value | Text | User's input |

---

#### Step 2.6: Weekly Schedule Setup
> **Priority:** Medium | **Status:** ✅ Completed

**Scope:**
- AI suggests optimal weekly schedule based on selected themes
- User can customize day-theme mapping
- Supports multiple posts per day (optional)

**AI Schedule Logic:**
- Spread themes evenly across weekdays
- Monday: Motivational/kickoff theme
- Mid-week: Deep/technical content
- Friday: Reflective/recap content
- Weekend: Optional

**UI:**
- Drag-and-drop schedule builder
- Or simple dropdown per day

---

#### Step 2.7: Voice Configuration
> **Priority:** Medium | **Status:** ✅ Completed

**Scope:**
- Quick tone/style selection
- Persona-specific defaults
- Sample post for AI learning (optional)

**Voice Options:**
| Setting | Options | Default by Persona |
|---------|---------|-------------------|
| Tone | Professional, Casual, Inspirational, Witty | Priya: Professional, Alex: Casual |
| Length | Concise, Standard, Detailed | Standard |
| Emoji use | None, Minimal, Moderate | Priya: Minimal, Alex: Moderate |
| Hashtags | None, 1-3, 3-5 | 3 |

---

#### Step 2.8: User Dashboard & Analytics
> **Priority:** Medium | **Status:** 📋 Planned

**Scope:**
- Persona-aware dashboard
- Activity metrics (posts, streaks, themes)
- Content pipeline overview

**Metrics to Display:**

| Metric | Description | All Personas |
|--------|-------------|--------------|
| Posts This Week | Count of scheduled/published | ✅ |
| Posts This Month | Monthly count | ✅ |
| Posting Streak | Consecutive days | ✅ |
| Theme Distribution | Posts per theme (chart) | ✅ |
| Platform Split | LinkedIn vs Twitter | ✅ |
| Content Queue | Upcoming scheduled | ✅ |

**Persona-Specific Metrics:**

| Persona | Special Metrics |
|---------|-----------------|
| Alex | "Build-in-Public updates this month", "Product updates shared" |
| Priya | "Career content performance", "Skills posts" |
| Maya | "Thought leadership reach" |

---

### 2.4 Phase 2 Data Model Changes

**New Sheets Required:**
1. `Config_Users` - User accounts
2. `Config_UserProfiles` - User profile information
3. `Config_ThemeContext` - Per-theme context for each user

**Modified Sheets:**
1. `Content_Calendar` - Add `user_id` column
2. `Config_Pillars` - Add `user_id` column
3. `Config_Schedule` - Add `user_id` column
4. `Config_Voice` - Add `user_id` column

---

### 2.5 Phase 2 API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/auth/register` | POST | User registration |
| `/api/auth/login` | POST | User login |
| `/api/auth/logout` | POST | User logout |
| `/api/auth/me` | GET | Get current user |
| `/api/onboarding/profile` | POST | Save user profile |
| `/api/onboarding/persona` | POST | Save persona selection |
| `/api/onboarding/themes` | POST | Save selected themes |
| `/api/onboarding/theme-context` | POST | Save theme-specific context |
| `/api/onboarding/schedule` | POST | Save weekly schedule |
| `/api/onboarding/voice` | POST | Save voice config |
| `/api/user/dashboard` | GET | Get dashboard analytics |

---

### 2.6 Phase 2 UI Pages

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | Email + password login |
| Register | `/register` | New user registration |
| Onboarding - Profile | `/onboarding/profile` | Collect user profile |
| Onboarding - Persona | `/onboarding/persona` | Persona selection |
| Onboarding - Themes | `/onboarding/themes` | Theme selection |
| Onboarding - Context | `/onboarding/context` | Theme-specific questions |
| Onboarding - Schedule | `/onboarding/schedule` | Weekly schedule setup |
| Onboarding - Voice | `/onboarding/voice` | Voice configuration |
| Onboarding - Complete | `/onboarding/complete` | Success + go to dashboard |

---

## Phase 2: Next Session Priorities (2026-01-19)

> **Focus:** Context in AI Prompts + E2E Testing

### Priority Tasks

| # | Task ID | Task | Description |
|---|---------|------|-------------|
| 1 | P2-2.5-07 | **Context in AI Prompts** | Inject user's onboarding context into topic generation |
| 2 | P2-TEST-08 | E2E Test Completion | Run remaining tests 1 at a time with rate limiting |
| 3 | P2-2.5-02-05 | Theme Context Questions | Add persona-specific questions |

### P2-2.5-07 Implementation Details

**Goal:** Topic generation uses user's context for personalization

**Files to Modify:**
- `app/api/generate/topics/route.ts` - Inject context into prompt
- `lib/sheets.ts` - Use `getThemeContexts()` method

**Before:**
```
Prompt: "Generate 3 topics for Build in Public theme"
```

**After:**
```
Prompt: "Generate 3 topics for Build in Public theme.
User Context:
- Building: Physics education app for students
- Target: High school teachers and students
- Metrics: Active users, lesson completions"
```

---

### 2.9 Known Issues (To Be Fixed)

> **Note:** These issues were identified during E2E testing on 2026-01-18. They need to be fixed before releasing to external users.

#### P2-ISSUE-01: User Isolation in Phase 1 APIs (P0 - Critical)

**Problem:** Phase 1 APIs don't filter data by user. All users see ALL data.

**Affected APIs:**
- `GET /api/pillars` - Returns all pillars from all users
- `GET /api/content` - Returns all content from all users
- `GET /api/schedule` - Returns all schedules
- `GET /api/voice` - Returns all voice settings
- `GET /api/angles` - Returns all angles
- `POST /api/topics/generate` - Generates without user context
- `POST /api/generate/*` - Generates without user context

**Fix Required:**
```typescript
// Example fix pattern for each API:
import { cookies } from "next/headers"
import { validateSessionToken } from "@/lib/auth"

export async function GET() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get("session_token")?.value

  if (!sessionToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const sessions = await sheetsClient.getAllValidSessions()
  const session = await validateSessionToken(sessionToken, sessions)

  if (!session) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 })
  }

  // Pass userId to filter data
  const pillars = await sheetsClient.getPillars(session.userId)
  return NextResponse.json(pillars)
}
```

---

#### P2-ISSUE-02: Typefully Per-User API Key (P0 - Critical)

**Problem:** Typefully API key is app-wide, not per-user. Publishing works only for the app owner.

**Impact:**
- Anthropic/Claude API: Shared (app pays) ✅
- Typefully API: Per-user (publishes to key owner's accounts) ❌

**Why This Matters:**
- Typefully connects to the API key owner's LinkedIn/Twitter
- Other users CANNOT publish to their own social accounts
- They would accidentally publish to YOUR accounts!

**Fix Options:**
| Option | Approach | Effort | Recommendation |
|--------|----------|--------|----------------|
| A | Add "Typefully API Key" field in Settings | Low | ✅ Phase 2 |
| B | Disable scheduling for users without key | Low | Temporary |
| C | Direct OAuth to LinkedIn/Twitter (no Typefully) | High | Phase 3 |

**Recommended Fix (Option A):**
1. Add `typefully_api_key` to Config_Settings (per user)
2. Add input field in Settings page
3. Update `/api/schedule-post` to use user's key
4. Show error if user hasn't configured their key

---

#### P2-ISSUE-04: Google Sheets API Rate Limit (P1)

**Problem:** Google Sheets allows 60 read requests/minute. Parallel E2E tests exceed this.

**Impact:** E2E tests fail with "Quota exceeded" errors.

**Fix:** Run E2E tests sequentially or add delays between tests.

---

## Phase 3: Database Migration & Security (Completed)

> **Status:** ✅ Completed
> **Goal:** Migrate from Google Sheets to Supabase PostgreSQL with RBAC

### Completed Features

| Feature ID | Feature | Status |
|------------|---------|--------|
| P3-01 | Supabase PostgreSQL migration (12 tables) | ✅ Done |
| P3-02 | Row Level Security (RLS) on all tables | ✅ Done |
| P3-03 | Role-Based Access Control (4 roles) | ✅ Done |
| P3-04 | Admin account system | ✅ Done |
| P3-05 | Rate limiting & audit logging | ✅ Done |
| P3-06 | Security headers (HSTS, CSP, etc.) | ✅ Done |

---

## Phase 4: Multi-Agent Architecture (Completed)

> **Status:** ✅ Completed
> **Goal:** LangGraph.js multi-agent system for AI content generation

### Completed Features

| Feature ID | Feature | Status |
|------------|---------|--------|
| P4A | Profile + Strategy Agents | ✅ Done |
| P4B | Creator + Optimizer Agents | ✅ Done |
| P4C | Voice Agent + E2E Tests | ✅ Done |
| P4-GUARD | LLM Guardrails (rate limits, cost tracking) | ✅ Done |

---

## Phase 5: Performance & Platform Strategy (Current)

> **Status:** 🚧 In Progress
> **Goal:** Performance optimizations and LinkedIn vs X/Twitter platform-specific content

### 5.1 Session Performance (P5-PERF)

| Task ID | Task | Priority | Status |
|---------|------|----------|--------|
| P5-PERF-01 | O(1) Session Validation | P1 | 🚧 In Progress |
| P5-PERF-02 | Session Token Index | P1 | 📋 Pending |

**Problem:** Current session validation is O(n) - fetches ALL sessions and does bcrypt comparison for each.

**Solution:** Use SHA-256 deterministic hash for session tokens, enabling direct database lookup.

**Implementation:**
```typescript
// Before (O(n) - slow)
const sessions = await supabaseDb.getAllValidSessions()
const session = await validateSessionToken(token, sessions) // bcrypt compare each

// After (O(1) - fast)
const tokenHash = sha256(token)
const session = await supabaseDb.getSessionByTokenHash(tokenHash) // direct query
```

---

### 5.2 Platform Strategy (P5-PLAT) - MAJOR FEATURE

| Task ID | Task | Priority | Status |
|---------|------|----------|--------|
| P5-PLAT-00 | Platform Split Strategy Documentation | P1 | 📋 Pending |
| P5-PLAT-01 | Strategy Choice: Same vs Different | P1 | 📋 Pending |
| P5-PLAT-02 | Platform-Specific Pillars | P1 | 📋 Pending |
| P5-PLAT-03 | Separate Posting Schedules | P1 | 📋 Pending |
| P5-PLAT-04 | Platform-Specific Content Generation | P1 | 📋 Pending |
| P5-PLAT-05 | Content Calendar Platform Filter | P2 | 📋 Pending |
| P5-PLAT-06 | Platform Strategy HLD Update | P1 | 📋 Pending |
| P5-PLAT-07 | Platform Strategy LLD Update | P1 | 📋 Pending |

**Current State (Working):**
- Same strategy for both LinkedIn and X/Twitter
- Single set of pillars, schedule, content generation
- Content outputs to both platforms from same source

**Future State (P5-PLAT Feature):**
User chooses: "Same strategy for both" OR "Different strategy per platform"

```
User Login → Strategy Choice
│
├── SAME (Current) ─────────────────────────────┐
│   └── One set of pillars, schedule, content   │
│       (What's already built and working)      │
│                                               │
└── DIFFERENT (New Feature) ────────────────────┤
    ├── LinkedIn Flow                           │
    │   ├── LinkedIn-specific Pillars           │
    │   ├── LinkedIn Schedule (3-5/week)        │
    │   ├── LinkedIn Content Generation         │
    │   └── LinkedIn Feedback/Improvement       │
    │                                           │
    └── X/Twitter Flow                          │
        ├── Twitter-specific Pillars            │
        ├── Twitter Schedule (3-5/day)          │
        ├── Twitter Content Generation          │
        └── Twitter Feedback/Improvement        │
```

**This is a major architectural change requiring:**
- Database schema changes (platform column on pillars, schedule, etc.)
- Separate onboarding flows per platform
- Dual content calendars
- Platform-specific feedback loops

---

## Phase 6: Growth & Monetization (Future)

> **Status:** 📋 Planned
> **Goal:** Public SaaS with billing, AI enhancements, and advanced features

### 3.1 Infrastructure & Auth
- [ ] P3-01: Database migration (Google Sheets → Supabase/PostgreSQL)
- [ ] P3-02: OAuth authentication (Google, GitHub)

### 3.2 Billing & Monetization
- [ ] P3-03: Stripe billing integration
- [ ] P3-04: Plan-based feature limits (Free/Pro/Team)

### 3.3 Content Features
- [ ] P3-05: Content repurposing (LinkedIn ↔ Twitter, Blog → Social)
- [ ] P3-10: Direct publishing (without Typefully)

### 3.4 AI Enhancements
- [ ] P3-06: Voice learning (train on past posts)
- [ ] P3-13: **Monthly Pillar Review** - AI recommends pillar changes based on performance
- [ ] P3-14: **Trend Analysis** - AI analyzes industry trends for content opportunities
- [ ] P3-15: **Performance Insights** - Track which pillars/topics perform best

### 3.5 Analytics & Engagement
- [ ] P3-07: Engagement metrics (from Typefully/platforms)

### 3.6 Collaboration & Scale
- [ ] P3-08: Team collaboration (invite members, roles)
- [ ] P3-09: Multi-account support (manage multiple brands)

### 3.7 Platform Expansion
- [ ] P3-11: Mobile app (React Native/Flutter)
- [ ] P3-12: Public API (for integrations/power users)

### 3.8 Performance Optimizations
- [ ] P3-16: **User Context Blob** - Store compiled user context for faster AI generation

#### P3-16 Implementation Details

**Problem:** Each content generation makes 6+ Google Sheets API calls to fetch user profile, pillars, schedule, voice, angles, and theme context. This is slow and risks hitting rate limits.

**Solution:** Store a pre-compiled "context blob" per user that's refreshed only when settings change.

**New Sheet: Config_UserContext**
| Column | Type | Description |
|--------|------|-------------|
| User_ID | String | User identifier |
| Context_JSON | Text | Compiled context blob |
| Updated_At | DateTime | Last rebuild timestamp |

**Context Blob Structure:**
```json
{
  "profile": { "profession", "industry", "product", "targetAudience", ... },
  "themes": [{ "id", "name", "context": [Q&A pairs] }],
  "voice": { "tone", "style", "avoid" },
  "schedule": { "MON": "theme-id", ... },
  "updatedAt": "ISO timestamp"
}
```

**Trigger Rebuild On:**
- Profile save (onboarding or settings)
- Theme context save
- Voice settings save
- Pillar/schedule changes

**Benefits:**
- 1 Sheet read instead of 6+ per generation
- Faster content generation
- Stay within Google Sheets rate limits
- Scales better for multi-user

---

## Decision Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-01-17 | Start with email/password auth, no OAuth | Simpler for friend testing phase |
| 2026-01-17 | Collect theme-specific context during onboarding | Improves AI content quality significantly |
| 2026-01-17 | Keep Google Sheets for Phase 2 | Avoid migration complexity, validate flow first |
| 2026-01-17 | 3 personas: Priya, Alex, Maya | Covers main user segments per PRD |
| 2026-01-18 | Dashboard route group with layout protection | Centralized auth/onboarding checks |
| 2026-01-18 | 30-second delays in E2E tests | Handle Google Sheets API rate limits (60 req/min) |
| 2026-01-18 | Prioritize Context in AI Prompts (P2-2.5-07) | Critical for personalized topic generation |
| 2026-01-18 | Add Monthly Pillar Review to Phase 3 (P3-13) | AI recommends pillar changes based on performance |
| 2026-01-18 | Run E2E tests 1 at a time | Avoid API rate limit failures |
| 2026-01-19 | Add User Context Blob to Phase 3 (P3-16) | Optimize AI generation speed, reduce API calls from 6+ to 1 |

---

## References

- [PRODUCT_REQUIREMENTS.md](./PRODUCT_REQUIREMENTS.md) - Full PRD
- [ARCHITECTURE_V2.md](./ARCHITECTURE_V2.md) - Technical architecture
- [CONVERSATIONS.md](./CONVERSATIONS.md) - Important discussion logs
- [DELIVERY_TRACKER.csv](./DELIVERY_TRACKER.csv) - Task tracking spreadsheet
