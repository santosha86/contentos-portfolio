# SM Automation — Product Requirements Document

> **Version:** 2.0
> **Created:** January 14, 2026
> **Updated:** January 16, 2026
> **Status:** Draft
> **Author:** Santosh

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Target Users & Personas](#2-target-users--personas)
3. [Problem Statement](#3-problem-statement)
4. [Unique Value Propositions](#4-unique-value-propositions)
5. [Feature Requirements](#5-feature-requirements)
6. [MVP Scope (Phase 1)](#6-mvp-scope-phase-1)
7. [Detailed User Flows](#7-detailed-user-flows)
8. [Analytics Dashboard](#8-analytics-dashboard)
9. [Tech Stack](#9-tech-stack)
10. [UI/UX Requirements](#10-uiux-requirements)
11. [Database Schema](#11-database-schema)
12. [API Integrations](#12-api-integrations)
13. [Configuration Options](#13-configuration-options)
14. [Non-Functional Requirements](#14-non-functional-requirements)
15. [Test Scenarios & Edge Cases](#15-test-scenarios--edge-cases)
16. [Integration Testing Plan](#16-integration-testing-plan)
17. [Future Enhancements (Phase 2+)](#17-future-enhancements-phase-2)
18. [Success Metrics](#18-success-metrics)
19. [Open Questions](#19-open-questions)
20. [Changelog](#20-changelog)

---

## 1. Product Overview

### 1.1 Product Name
**[TBD]** - Candidates:
- PillarPost
- ShipContent
- PostForge
- ContentOS
- LaunchVoice

### 1.2 Vision Statement
An AI-powered content automation platform that helps indie hackers, founders, and thought leaders create, manage, and publish strategic social media content with minimal effort.

### 1.3 Mission
Replace the chaotic "what should I post today?" with a systematic, pillar-based content strategy powered by AI that learns your unique voice.

### 1.4 Product Type
- **Phase 1:** Self-hosted personal tool (Docker)
- **Phase 2:** Public SaaS product

---

## 2. Target Users & Personas

### 2.0 Persona Strategy Analysis

**Key Insight:** The product serves TWO distinct markets with different needs:

| Market | Size | Terminology | Tech Comfort | Templates |
|--------|------|-------------|--------------|-----------|
| **Mass Market** (Professionals) | 50M+ | Simple (Topics, Themes) | Low-Medium | Career, Expertise, Industry |
| **Niche Market** (Builders) | 500K | Can handle jargon | High | Build-in-public, MRR, Launch |

**Recommended Approach:**
- **Phase 1 (MVP):** Build for niche (you) - faster validation
- **Phase 2 (Public):** Position for mass market - bigger opportunity
- **Phase 3 (Growth):** Add niche "modes" as power features

**Terminology Decision:**
| Internal/PRD Term | User-Facing Term | Why |
|-------------------|------------------|-----|
| Pillars | **Themes** | "Pillars" is jargon most users won't understand |
| Hook | **Opening line** | More intuitive |
| Thread | **Tweet series** | Clearer for non-Twitter-natives |
| Content Calendar | **Schedule** | Simpler |

### 2.0.1 Naming Convention: Backend vs UI

**Decision: Keep "pillar" in backend/code, use "theme" in UI**

| Layer | Term Used | Example |
|-------|-----------|---------|
| Database (Google Sheets) | `pillar_id`, `Config_Pillars` | Keep as-is (no migration needed) |
| API responses | `pillarId` | Keep as-is |
| Backend code | `pillar`, `getPillars()` | Keep as-is |
| UI Labels | "Theme", "Themes" | User sees this |
| URL slugs | `/themes` | User-facing |
| Documentation (user-facing) | "Theme" | Help docs, tooltips |
| PRD/Internal docs | "Pillar" or "Theme (pillar)" | Can use either |

**Implementation:**

```typescript
// Backend - keeps pillar terminology
interface Pillar {
  id: string
  name: string
  description: string
}

// API route - can be either, prefer /themes for user-facing
// GET /api/themes (internally calls getPillars())

// UI - uses theme terminology
<Card>
  <CardTitle>Your Themes</CardTitle>
  <p>Pick 3-5 themes you want to be known for</p>
</Card>

// Mapping layer (optional)
const mapPillarToTheme = (pillar: Pillar) => ({
  ...pillar,
  // No actual transformation needed, just naming in UI
})
```

**Why This Approach:**
1. No database migration required
2. No breaking changes to existing code
3. Flexibility to use "pillar" for power users later
4. Clean separation of concerns

### 2.1 Primary Persona: Personal Brand Builder ("Priya")

> **This is the MAIN target for public launch - largest market**

| Attribute | Details |
|-----------|---------|
| **Profile** | Professional (any industry), 28-45 years old, wants to be known in their field |
| **Goals** | Build reputation, get opportunities (jobs, clients, speaking), share expertise |
| **Frustrations** | "I know I should post but don't know what", feels inauthentic, no strategy |
| **Tech Comfort** | Low-Medium - uses LinkedIn daily, comfortable with web apps |
| **Platforms** | LinkedIn (primary), Twitter (optional) |
| **Content Frequency** | Wants 3-5 posts/week, currently sporadic (0-2/week) |
| **Time Available** | 15-20 min/week for content |

**Priya's Journey:**
- Knows personal branding is important for career growth
- Sees others posting consistently and getting engagement
- Tried posting randomly - felt fake, got little response, gave up
- Needs a SYSTEM, not just another writing tool

**What Priya Needs:**
- "What should I post about?" → **Theme selection with guidance**
- "I don't want to sound like everyone else" → **Voice configuration**
- "I don't have time" → **AI drafts + quick review**
- "I forget to post" → **Schedule and reminders**

**Priya's Themes (Example):**
- Industry insights (what I know)
- Career journey (my story)
- Skills & tips (how I do things)
- Opinions (what I believe)

### 2.2 Secondary Persona: Indie Hacker ("Alex")

> **Niche market - good for MVP validation, word-of-mouth**

| Attribute | Details |
|-----------|---------|
| **Profile** | Solo developer building SaaS products, 28-35 years old |
| **Goals** | Build audience while shipping products, 5K followers in 6 months |
| **Frustrations** | "What should I post today?", inconsistent posting, sounds generic |
| **Tech Comfort** | High - comfortable with APIs, Docker, CLI tools |
| **Platforms** | Twitter (primary), LinkedIn (secondary) |
| **Content Frequency** | 1 post/day ideally, currently 2-3/week |
| **Time Available** | 15-30 min/week for content |

**Alex's Typical Week:**
- Monday: Share weekend project update
- Wednesday: Post technical insight
- Friday: Share learnings from the week
- **Pain Point:** Spends 2 hours brainstorming topics, often skips posting

**Alex's Themes:**
- Build in public (journey updates)
- Technical insights (what I learned)
- Product updates (what I shipped)
- Lessons & failures (transparency)
- Industry takes (opinions)

### 2.3 Secondary Persona: Solo Founder ("Maya")

| Attribute | Details |
|-----------|---------|
| **Profile** | Non-technical founder, 32-45 years old, B2B SaaS |
| **Goals** | Establish thought leadership, generate leads |
| **Frustrations** | No time for content, doesn't know best practices |
| **Tech Comfort** | Medium - uses no-code tools, learns quickly |
| **Platforms** | LinkedIn (primary), Twitter (exploring) |
| **Content Frequency** | Wants 3-5 posts/week, currently 1/week |
| **Time Available** | 10-15 min/week for content |

**Maya's Typical Challenges:**
- Stares at blank screen for 20 minutes
- Writes posts that sound too "salesy"
- Forgets to post consistently
- Doesn't know optimal posting times

### 2.4 Secondary Persona: Consultant/Freelancer ("David")

| Attribute | Details |
|-----------|---------|
| **Profile** | Independent consultant, 35-55 years old, B2B services |
| **Goals** | Attract clients, establish expertise, stay top-of-mind |
| **Frustrations** | Feast-or-famine client flow, feels like "selling" when posting |
| **Tech Comfort** | Low-Medium - prefers simple, guided experience |
| **Platforms** | LinkedIn (almost exclusively) |
| **Content Frequency** | Wants 2-3 posts/week |
| **Time Available** | 10 min/week max |

**David's Themes:**
- Client success stories (social proof)
- Industry expertise (what I know)
- Problem-solving (how I help)
- Behind the scenes (my process)

### 2.5 Secondary Persona: Thought Leader ("Raj")

| Attribute | Details |
|-----------|---------|
| **Profile** | Industry expert, speaker, 35-50 years old |
| **Goals** | Expand influence, book speaking gigs, consulting leads |
| **Frustrations** | Maintaining consistent voice, balancing topics |
| **Tech Comfort** | Low-Medium - prefers simple UI |
| **Platforms** | LinkedIn (primary), Twitter (secondary) |
| **Content Frequency** | Daily posting, sometimes multiple per day |
| **Time Available** | 30 min/day for content review |

**Raj's Content Strategy:**
- 5 content themes rotating throughout the week
- Needs to maintain authentic voice across all posts
- Often repurposes speaking content
- Wants analytics to see what resonates

### 2.6 Persona-Based Experience Differences

| Feature | Personal Brand Builder (Priya) | Indie Hacker (Alex) |
|---------|-------------------------------|---------------------|
| **Onboarding** | Guided, explains concepts | Quick, skip to action |
| **Terminology** | Themes, Opening lines | Pillars, Hooks (optional) |
| **Default themes** | Career, Expertise, Industry | Build-in-public, Tech, Product |
| **Templates** | Career wins, Industry insights | Launch, Milestone, MRR |
| **Scheduling** | "Best time" auto-suggest | Manual control |
| **Platforms** | LinkedIn first | Twitter first |
| **Complexity** | Hide advanced options | Show all options |
| **Voice setup** | Guided questionnaire | Free-form text |

### 2.7 Onboarding Paths by Persona

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PERSONA-BASED ONBOARDING                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Step 1: "What brings you here?"                                             │
│  ├─→ "I want to build my personal brand" → Personal Brand Builder path     │
│  ├─→ "I'm building a product/startup" → Indie Hacker/Founder path          │
│  ├─→ "I want to attract clients" → Consultant/Freelancer path              │
│  └─→ "I want to share my expertise" → Thought Leader path                  │
│                                                                               │
│  Personal Brand Builder Path:                                                 │
│  ├─→ "What's your profession?" (for context)                               │
│  ├─→ "Pick 3-5 themes you want to be known for" (guided selection)        │
│  ├─→ "How would you describe your style?" (simple choices)                 │
│  └─→ Generate first week of topics automatically                           │
│                                                                               │
│  Indie Hacker Path:                                                           │
│  ├─→ "What are you building?" (product context)                            │
│  ├─→ "Set up your content pillars" (more control)                          │
│  ├─→ "Configure your voice" (free-form)                                    │
│  └─→ Show all options, minimal hand-holding                                │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.8 Admin Persona ("Platform Owner")

| Attribute | Details |
|-----------|---------|
| **Profile** | You (Santosh) - platform owner/admin |
| **Goals** | Monitor system health, track usage, manage API costs |
| **Needs** | Usage analytics, API call tracking, error monitoring |
| **Views** | System dashboard, user activity, cost analysis |

**Admin Responsibilities:**
- Monitor API usage (Claude, Typefully, Google Sheets)
- Track content generation patterns
- Identify system errors and bottlenecks
- Manage user accounts (Phase 2)

### 2.9 Additional User Segments (Phase 2+)

| Persona | Description | Needs |
|---------|-------------|-------|
| **Content Creator** | Full-time creator, multiple platforms | Repurposing, analytics |
| **Small Agency** | Managing clients' social media | Multi-account, collaboration |
| **Developer Advocate** | Technical content creation | Code snippets, technical templates |

### 2.10 Detailed User Stories

#### As an Indie Hacker (Alex):
| Story ID | User Story | Acceptance Criteria |
|----------|------------|---------------------|
| US-001 | I want to generate topic ideas for a flexible date range | Can select 1-30 days of topics |
| US-002 | I want AI to write posts in my voice | Posts match configured voice settings |
| US-003 | I want templates for build-in-public updates | 5+ templates available |
| US-004 | I want to schedule posts without leaving the app | One-click schedule to Typefully |
| US-005 | I want to see my content calendar at a glance | Calendar view with all scheduled posts |
| US-006 | I want to edit AI drafts before publishing | Full editor with preview |
| US-007 | I want to regenerate content I don't like | "Regenerate" button with feedback |

#### As a Thought Leader (Raj):
| Story ID | User Story | Acceptance Criteria |
|----------|------------|---------------------|
| US-101 | I want to maintain 5 content pillars | CRUD for pillars with descriptions |
| US-102 | I want pillars auto-assigned to days | Schedule configuration |
| US-103 | I want content adapted for LinkedIn AND Twitter | Dual drafts generated |
| US-104 | I want to see which topics resonate | Analytics dashboard (Phase 2) |
| US-105 | I want to review all drafts before publishing | Approval workflow |
| US-106 | I want to bulk schedule a week's content | Batch scheduling |

#### As Platform Admin (Santosh):
| Story ID | User Story | Acceptance Criteria |
|----------|------------|---------------------|
| US-201 | I want to see API usage statistics | Dashboard with call counts |
| US-202 | I want to monitor content generation | Generation success/failure rates |
| US-203 | I want to track scheduling success | Typefully API response tracking |
| US-204 | I want to see error logs | Centralized error view |
| US-205 | I want to manage user accounts | User CRUD (Phase 2) |

---

## 3. Problem Statement

### 3.1 Current Pain Points

| Problem | Impact | Current Solutions | Gap |
|---------|--------|-------------------|-----|
| **"What should I post?"** | Inconsistent posting | Random inspiration | No strategic pillar system |
| **Generic AI content** | Posts don't sound like "me" | ChatGPT/Claude direct | No voice learning |
| **Multi-platform hassle** | Same content, manual reformatting | Copy-paste + edit | No smart repurposing |
| **Tool overload** | Idea tool + Writing tool + Scheduler | 3+ subscriptions | No unified workflow |
| **No build-in-public focus** | Founders underserved | Generic marketing tools | No milestone templates |

### 3.2 Jobs to Be Done

1. **Generate Ideas** → "Help me decide what to post this week"
2. **Create Content** → "Write a LinkedIn post about [topic] in my voice"
3. **Adapt Content** → "Convert this LinkedIn post into a Twitter thread"
4. **Review & Edit** → "Show me a preview before publishing"
5. **Schedule & Publish** → "Schedule for tomorrow 10 AM"
6. **Learn & Improve** → "What content worked best last month?"

---

## 4. Unique Value Propositions

### 4.1 Differentiators

| Feature | Competitors | Our Approach |
|---------|-------------|--------------|
| **Pillar-Based Strategy** | Random posts | Define 5 pillars, system ensures rotation |
| **Voice Learning AI** | Generic AI output | Train on YOUR past posts |
| **One-to-Many Repurposing** | Same post everywhere | Smart adaptation per platform |
| **Build-in-Public Templates** | None exist | Milestone, launch, MRR templates |
| **Keyboard-First UX** | Mouse-heavy interfaces | Vim-like shortcuts, command palette |
| **Local-First Option** | Cloud-only SaaS | Docker self-hosted option |

### 4.2 Competitive Positioning

```
                    High Price
                        │
         Hootsuite ●    │    ● Sprout Social
                        │
    ─────────────────────────────────────── Feature Rich
                        │
         Buffer ●       │
                        │    ● [OUR PRODUCT]
         Typefully ●    │      (Pillar-based +
                        │       Voice Learning +
                        │       Build in Public)
                        │
                    Low Price
```

---

## 5. Feature Requirements

### 5.1 Core Features (Full Product)

#### F1: Content Pillar Management
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F1.1 | Create Pillars | Define content pillars (e.g., AI, Leadership) | P0 |
| F1.2 | Pillar Descriptions | Add context for AI generation | P0 |
| F1.3 | Pillar Schedule | Assign pillars to days (Mon=AI, Tue=Leadership) | P0 |
| F1.4 | Pillar Analytics | See which pillars perform best | P2 |
| F1.5 | Pillar Suggestions | AI suggests new pillars based on trends | P3 |

#### F2: Topic Generation
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F2.1 | Batch Generation | Generate 7 days of topics in one click | P0 |
| F2.2 | Pillar-Aware | Topics align with scheduled pillar | P0 |
| F2.3 | Hook Generation | Each topic includes engaging hook | P0 |
| F2.4 | Topic Variants | Generate 3 options per day | P0 |
| F2.5 | Topic Selection | Swipe/click to select preferred topic | P0 |
| F2.6 | Trending Topics | Incorporate trending topics in niche | P2 |

#### F3: Content Generation
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F3.1 | LinkedIn Draft | Generate 180-220 word LinkedIn post | P0 |
| F3.2 | Twitter Thread | Generate 5-tweet thread | P0 |
| F3.3 | Voice Config | Define writing style, tone, personality | P0 |
| F3.4 | Voice Learning | Train AI on past posts for consistent voice | P1 |
| F3.5 | Regenerate | Regenerate with feedback ("more casual") | P1 |
| F3.6 | Templates | Pre-built templates (launch, milestone, etc.) | P1 |
| F3.7 | Threads Support | Generate for Threads/Bluesky/Mastodon | P2 |

#### F4: Content Repurposing
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F4.1 | LinkedIn → Twitter | Convert long post to thread | P1 |
| F4.2 | Twitter → LinkedIn | Expand thread to article | P1 |
| F4.3 | Blog → Social | Convert blog URL to social posts | P2 |
| F4.4 | Video → Posts | Extract key points from video | P3 |

#### F5: Content Editor
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F5.1 | Rich Text Editor | Edit drafts with formatting | P0 |
| F5.2 | Character Count | Show limits (LinkedIn: 3000, Twitter: 280) | P0 |
| F5.3 | Live Preview | See how post looks on platform | P0 |
| F5.4 | Emoji Picker | Quick emoji insertion | P1 |
| F5.5 | Hashtag Suggestions | AI-suggested relevant hashtags | P1 |
| F5.6 | Image Upload | Attach images to posts | P2 |
| F5.7 | Link Preview | Preview how links will appear | P2 |

#### F6: Content Calendar
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F6.1 | Calendar View | Visual monthly/weekly calendar | P0 |
| F6.2 | List View | Table view with filters | P0 |
| F6.3 | Drag & Drop | Reschedule by dragging | P1 |
| F6.4 | Color Coding | Colors by pillar/status | P1 |
| F6.5 | Bulk Actions | Select multiple, bulk schedule | P2 |

#### F7: Scheduling & Publishing
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F7.1 | Schedule Post | Pick date/time for publishing | P0 |
| F7.2 | Typefully Integration | Push to Typefully queue | P0 |
| F7.3 | Quick Schedule | "Tomorrow 10 AM" shortcuts | P1 |
| F7.4 | Optimal Time | AI suggests best posting time | P2 |
| F7.5 | Recurring Posts | Schedule evergreen content to repeat | P3 |

#### F8: Workflow Management
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F8.1 | Status Pipeline | idea → selected → draft → ready → scheduled | P0 |
| F8.2 | Status Transitions | Click to move between statuses | P0 |
| F8.3 | Batch Transitions | Move multiple items at once | P1 |
| F8.4 | Filters | Filter by status, pillar, date | P0 |
| F8.5 | Search | Search across all content | P1 |

#### F9: Build-in-Public Templates
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F9.1 | Launch Announcement | "Just launched [Product]!" template | P1 |
| F9.2 | Milestone Post | "Hit [X] users!" template | P1 |
| F9.3 | Weekly Update | "This week I..." progress template | P1 |
| F9.4 | Failure/Learning | "I failed at X, learned Y" template | P1 |
| F9.5 | MRR Update | Revenue milestone template | P1 |
| F9.6 | Feature Ship | "Just shipped [feature]" template | P1 |
| F9.7 | Custom Templates | Create your own templates | P2 |

#### F10: Analytics & Insights
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F10.1 | Post Performance | Views, likes, comments per post | P2 |
| F10.2 | Theme Performance | Which themes get most engagement | P2 |
| F10.3 | Best Time Analysis | When your posts perform best | P2 |
| F10.4 | Content Suggestions | AI suggests based on performance | P2 |
| F10.5 | Export Reports | Download analytics as CSV/PDF | P3 |

#### F11: AI-Powered Recommendations (KEY DIFFERENTIATOR)
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F11.1 | Theme Balance | "You haven't posted about [Theme] in 2 weeks" | P2 |
| F11.2 | Performance-Based Topics | "Your [Theme] posts get 3x more engagement - post more" | P2 |
| F11.3 | Trending Topic Alerts | "Trending in your industry: [Topic] - want to post about it?" | P3 |
| F11.4 | Content Gap Analysis | "Competitors are posting about X, you're not" | P3 |
| F11.5 | Optimal Posting Suggestions | "Based on your audience, post at [Time]" | P2 |
| F11.6 | Voice Consistency Check | "This draft sounds different from your usual style" | P3 |
| F11.7 | Engagement Predictions | "This post is likely to perform well because..." | P3 |
| F11.8 | Weekly AI Digest | Email/notification with personalized recommendations | P2 |

**Why This is Our Differentiator:**
```
┌─────────────────────────────────────────────────────────────────────────────┐
│                  COMPETITIVE POSITIONING                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Other Tools:          What they do:           What they DON'T do:          │
│  ─────────────────────────────────────────────────────────────────────────  │
│  Buffer/Hootsuite      Schedule posts          No AI, no strategy           │
│  Typefully             Write + schedule        No recommendations           │
│  ChatGPT               Generate content        No context, no memory        │
│  Taplio                LinkedIn + AI           Expensive ($49/mo)           │
│                                                                               │
│  ContentOS (Us):       What we do differently:                              │
│  ─────────────────────────────────────────────────────────────────────────  │
│  ✅ Theme-based strategy (not random posts)                                 │
│  ✅ Voice consistency (learns YOUR style)                                   │
│  ✅ AI recommendations (tells you WHAT to post based on YOUR data)         │
│  ✅ Affordable ($9-19/mo vs $49/mo)                                         │
│                                                                               │
│  The Key Difference:                                                         │
│  Others = "Here's content"                                                   │
│  Us = "Here's WHAT you should post, WHEN, and WHY - based on YOUR data"    │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### F12: Settings & Configuration
| ID | Feature | Description | Priority |
|----|---------|-------------|----------|
| F11.1 | Profile Setup | Name, bio, links | P0 |
| F11.2 | Voice Settings | Tone, style, personality config | P0 |
| F11.3 | API Keys | Claude, Typefully, Telegram keys | P0 |
| F11.4 | Timezone | Set local timezone | P0 |
| F11.5 | Notifications | Telegram/email notification prefs | P1 |
| F11.6 | Backup/Export | Export all data | P2 |

---

## 6. MVP Scope (Phase 1)

### 6.1 MVP Goal
**Personal-use content automation tool** running locally in Docker that can:
1. Generate strategic topic ideas based on pillars
2. Create LinkedIn and Twitter drafts with AI
3. Review and edit content
4. Schedule via Typefully

### 6.2 MVP Features (Must Have)

| Module | Features Included | Not Included |
|--------|-------------------|--------------|
| **Dashboard** | Overview stats, quick actions | Analytics charts |
| **Pillars** | Create, edit, schedule pillars | Pillar analytics |
| **Topics** | Generate, select, reject topics | Trending topics |
| **Content** | Generate LI + Twitter drafts | Voice learning, repurposing |
| **Editor** | Basic text edit, preview | Image upload, rich formatting |
| **Calendar** | Calendar + list view | Drag-drop |
| **Scheduling** | Manual schedule, Typefully push | Optimal time AI |
| **Workflow** | Status pipeline, transitions | Bulk actions |
| **Templates** | 5 build-in-public templates | Custom templates |
| **Settings** | API keys, timezone | Backup/export |

### 6.3 MVP User Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                         MVP USER FLOW                                │
└─────────────────────────────────────────────────────────────────────┘

1. SETUP (One-time)
   └─→ Configure API keys → Set pillars → Define voice

2. WEEKLY WORKFLOW (~15 min)
   │
   ├─→ [Generate Topics]
   │   └─→ Click "Generate Week" → 21 topics appear → Select 7
   │
   ├─→ [Generate Content]
   │   └─→ Click "Generate Drafts" → LI + Twitter drafts created
   │
   ├─→ [Review & Edit]
   │   └─→ Open editor → Preview → Edit if needed → Mark "Ready"
   │
   └─→ [Schedule]
       └─→ Pick time → Push to Typefully → Done!
```

### 6.4 MVP Screens

| Screen | Description | Key Components |
|--------|-------------|----------------|
| **1. Dashboard** | Home overview | Stats cards, quick actions, recent content |
| **2. Topics** | Topic generation & selection | Generate button, topic cards, select/reject |
| **3. Content** | Content list & generation | Content table, generate button, status badges |
| **4. Editor** | Edit single content item | Text editor, LI preview, Twitter preview, actions |
| **5. Calendar** | Visual calendar | Monthly view, list toggle, filter by pillar |
| **6. Templates** | Build-in-public templates | Template cards, use template button |
| **7. Pillars** | Pillar management | CRUD for pillars, schedule matrix |
| **8. Settings** | Configuration | API keys, voice config, timezone |

### 6.5 MVP Data Model

```
┌─────────────────┐     ┌─────────────────┐
│    Pillars      │     │    Schedule     │
├─────────────────┤     ├─────────────────┤
│ id              │     │ day             │
│ name            │────→│ pillar_id       │
│ description     │     │ angle_id        │
│ hashtags        │     └─────────────────┘
│ active          │
└─────────────────┘
        │
        ▼
┌─────────────────┐     ┌─────────────────┐
│    Content      │     │    Voice        │
├─────────────────┤     ├─────────────────┤
│ id              │     │ key             │
│ date            │     │ value           │
│ pillar_id       │     └─────────────────┘
│ topic           │
│ hook            │     ┌─────────────────┐
│ li_draft        │     │   Templates     │
│ x_draft         │     ├─────────────────┤
│ status          │     │ id              │
│ typefully_li_id │     │ name            │
│ typefully_x_id  │     │ category        │
│ created_at      │     │ prompt          │
│ updated_at      │     │ platform        │
└─────────────────┘     └─────────────────┘
```

### 6.6 MVP Tech Stack

```
┌─────────────────────────────────────────────────────────────────────┐
│                         MVP TECH STACK                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │   Next.js   │  │   Tailwind  │  │  shadcn/ui  │                 │
│  │     14      │  │     CSS     │  │ Components  │                 │
│  └──────┬──────┘  └─────────────┘  └─────────────┘                 │
│         │                                                           │
│         ▼                                                           │
│  ┌─────────────────────────────────────────────┐                   │
│  │           Next.js API Routes                 │                   │
│  │         (Backend-for-Frontend)               │                   │
│  └──────┬──────────────┬──────────────┬────────┘                   │
│         │              │              │                             │
│         ▼              ▼              ▼                             │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐       │
│  │  Google   │  │  Claude   │  │ Typefully │  │ Telegram  │       │
│  │  Sheets   │  │   API     │  │   API     │  │    Bot    │       │
│  │  (Data)   │  │   (AI)    │  │ (Publish) │  │ (Notify)  │       │
│  └───────────┘  └───────────┘  └───────────┘  └───────────┘       │
│                                                                      │
│  ┌─────────────────────────────────────────────┐                   │
│  │              Docker Container                │                   │
│  └─────────────────────────────────────────────┘                   │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 6.7 Feature-Based Phase Planning

#### Phase 1: MVP (Self-Use) - Validate Core Value
> Goal: Can this tool help ME post consistently?

| Feature | Priority | Complexity | Status |
|---------|----------|------------|--------|
| Theme management (CRUD) | P0 | Low | Done |
| Topic generation (AI) | P0 | Medium | Done |
| Content generation (LI + Twitter) | P0 | Medium | Done |
| Basic editor | P0 | Low | Done |
| Calendar view | P0 | Low | Done |
| Typefully scheduling | P0 | Medium | Done |
| Google Sheets backend | P0 | Medium | Done |
| Voice configuration | P1 | Low | Partial |
| **NOT in Phase 1:** Auth, Teams, Analytics, Recommendations, Sharing |

#### Phase 2: Public Beta (Free Users) - Validate Market Fit
> Goal: Will OTHERS use this tool? What do they pay for?

| Feature | Priority | Why |
|---------|----------|-----|
| User registration/login | P0 | Multi-user support |
| PostgreSQL migration | P0 | Scalability |
| Onboarding flow | P0 | First impressions |
| Template library | P1 | Quick value |
| Basic analytics (internal) | P1 | Track what's used |
| Public sharing | P2 | Viral growth |
| **NOT in Phase 2:** Paid features, AI recommendations, Teams |

#### Phase 3: Paid Launch - Monetization
> Goal: What features justify payment?

| Feature | Free Tier | Pro Tier ($X/mo) | Team Tier ($Y/mo) |
|---------|-----------|------------------|-------------------|
| Themes | 3 max | Unlimited | Unlimited |
| AI generations/month | 20 | 200 | 500 |
| Platforms | LinkedIn only | LI + Twitter | LI + Twitter + more |
| Scheduling | Manual only | Auto-schedule | Auto-schedule |
| Templates | 5 basic | All templates | All + custom |
| Voice profiles | 1 | 3 | Unlimited |
| **AI Recommendations** | ❌ | ✅ | ✅ |
| Team members | ❌ | ❌ | Up to 5 |
| Priority support | ❌ | ✅ | ✅ |

#### Phase 4: Growth - Differentiation
> Goal: What makes us UNIQUE?

| Feature | Description | Differentiator |
|---------|-------------|----------------|
| AI Recommendations | Suggest topics based on past performance | 🔥 Key differentiator |
| Performance insights | Which themes get most engagement | Data-driven |
| Trend integration | Suggest trending topics in your niche | Timely content |
| Content repurposing | Blog → Social, Video → Posts | Time saver |
| Competitor analysis | What's working for others | Strategic |

### 6.8 Pricing Strategy Analysis

#### Pricing Research (Competitors)

| Product | Free | Pro | Team | Notes |
|---------|------|-----|------|-------|
| Typefully | Yes (limited) | $15/mo | $30/mo | Scheduling only |
| Buffer | Yes (3 channels) | $6/mo/channel | $12/mo/channel | Per channel pricing |
| Hootsuite | No | $99/mo | $249/mo | Enterprise focused |
| Hypefury | No | $19/mo | $49/mo | Twitter focused |
| Taplio | No | $49/mo | $79/mo | LinkedIn + AI |
| **ContentOS (Us)** | Yes | $12-19/mo | $29-39/mo | AI + Strategy |

#### Pricing Factors

| Factor | Impact on Price |
|--------|-----------------|
| AI generation costs | Each Claude call costs ~$0.01-0.05 |
| Value delivered | Time saved = 2-4 hours/week = $50-100 value |
| Target market | Indie hackers = price sensitive, Professionals = less so |
| Competitor pricing | $15-49/mo for similar tools |

#### Recommended Pricing Tiers

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         PRICING TIERS                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  FREE                    STARTER              PRO                 TEAM       │
│  $0/mo                   $9/mo                $19/mo              $39/mo     │
│                          (or $7 yearly)       (or $15 yearly)     (or $29)   │
│                                                                               │
│  ├─ 3 themes             ├─ 5 themes          ├─ Unlimited        ├─ All Pro │
│  ├─ 10 AI gen/mo         ├─ 50 AI gen/mo      ├─ 200 AI gen/mo    ├─ 500/mo  │
│  ├─ LinkedIn only        ├─ LI + Twitter      ├─ All platforms    ├─ 5 users │
│  ├─ Manual schedule      ├─ Auto-schedule     ├─ Auto-schedule    ├─ Collab  │
│  ├─ No templates         ├─ Basic templates   ├─ All templates    ├─ Custom  │
│  └─ Community support    ├─ Email support     ├─ Priority support ├─ Slack   │
│                          └─ Basic analytics   ├─ Full analytics   │          │
│                                               └─ AI Recommendations          │
│                                                                               │
│  Target: Try before buy  Target: Hobbyists   Target: Serious     Target:    │
│                                               creators           Agencies    │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Pricing Decision Framework

| Question | Answer |
|----------|--------|
| What's the core free value? | Basic content generation (hook to try) |
| What triggers upgrade? | More AI generations, more platforms |
| What's the "aha moment"? | First week of content generated in 5 mins |
| Price sensitivity? | Indie hackers: high, Professionals: medium |
| Annual discount? | 20-25% (improves retention) |

### 6.9 MVP Milestones

| Milestone | Deliverable |
|-----------|-------------|
| M1 | Project setup, basic layout, navigation |
| M2 | Themes CRUD, Google Sheets integration |
| M3 | Topic generation with Claude API |
| M4 | Content generation (LI + Twitter) |
| M5 | Editor with preview |
| M6 | Calendar view |
| M7 | Typefully scheduling integration |
| M8 | Templates library |
| M9 | Settings page, Docker config |
| M10 | Testing, bug fixes, polish |

---

## 7. Detailed User Flows

This section documents all user journeys with happy paths and edge cases.

### 7.1 Setup Flow (One-Time)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SETUP FLOW                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. First Launch                                                              │
│     └─→ Welcome Screen → "Let's get started"                                │
│                                                                               │
│  2. API Configuration                                                         │
│     ├─→ Enter Claude API Key → Validate → ✓ Connected                       │
│     ├─→ Enter Typefully API Key → Validate → ✓ Connected                    │
│     └─→ Google Sheets → Already configured via service account              │
│                                                                               │
│  3. Voice Configuration                                                       │
│     ├─→ Select tone (Professional/Casual/Inspirational)                     │
│     ├─→ Enter personal context (industry, expertise, goals)                 │
│     └─→ Save voice settings                                                 │
│                                                                               │
│  4. Pillar Setup                                                              │
│     ├─→ "Add your first content pillar" prompt                              │
│     ├─→ Add 3-5 pillars with descriptions                                   │
│     └─→ Assign pillars to days of the week                                  │
│                                                                               │
│  5. Ready!                                                                    │
│     └─→ Redirect to Dashboard                                               │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Edge Cases - Setup:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Invalid Claude API key | Show error "Invalid API key", disable Continue |
| Invalid Typefully API key | Show error, allow skip (schedule manually later) |
| No pillars created | Show warning, allow proceed with default pillar |
| Duplicate pillar names | Show error "Pillar name already exists" |
| Empty pillar description | Show warning (impacts AI quality) |

### 7.2 Topic Generation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       TOPIC GENERATION FLOW                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Navigate to Topics Page                                                   │
│     └─→ See existing topics (if any) grouped by date                        │
│                                                                               │
│  2. Click "Generate Topics"                                                   │
│     ├─→ Modal opens with configuration                                      │
│     │   ├─→ Select date range (1-30 days) [DEFAULT: 7 days]                │
│     │   ├─→ Select start date [DEFAULT: Tomorrow]                          │
│     │   ├─→ Topics per day (1-5) [DEFAULT: 3]                              │
│     │   └─→ Include weekends? [DEFAULT: No]                                │
│     └─→ Click "Generate"                                                    │
│                                                                               │
│  3. AI Processing                                                             │
│     ├─→ Show loading state with progress                                    │
│     ├─→ "Generating topics for Day 1..." etc.                              │
│     └─→ Display results as they come in                                     │
│                                                                               │
│  4. Review Topics                                                             │
│     ├─→ Topics grouped by date with pillar badge                           │
│     ├─→ Each topic shows: Topic text, Hook preview, Pillar                 │
│     └─→ Actions per topic: Select / Reject / Edit                          │
│                                                                               │
│  5. Select Topics                                                             │
│     ├─→ Click "Select" → Topic added to Content Calendar                   │
│     ├─→ Click "Reject" → Topic hidden (can undo)                           │
│     └─→ Click "Edit" → Inline edit topic text                              │
│                                                                               │
│  6. Complete                                                                  │
│     └─→ Selected topics appear in Content page with status "idea"          │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Happy Path Example:**
1. User clicks "Generate Topics"
2. Selects 7 days starting Monday
3. AI generates 21 topics (3 per day)
4. User selects 7 topics (1 per day)
5. Topics saved to Google Sheets with status "selected"

**Edge Cases - Topic Generation:**
| Scenario | Expected Behavior |
|----------|-------------------|
| No pillars configured | Show error "Please configure pillars first" |
| Claude API rate limit | Show error, offer retry after cooldown |
| Claude API failure | Show error with retry button |
| Partial generation failure | Save successful topics, show which failed |
| Duplicate dates in calendar | Warn "Content already exists for these dates" |
| Weekend selected but no weekend pillars | Skip weekends or use any pillar |
| Generate 30 days | Batch into multiple API calls, show progress |

### 7.3 Content Generation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       CONTENT GENERATION FLOW                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Navigate to Content Page                                                  │
│     └─→ See content items sorted by date                                    │
│                                                                               │
│  2. Select Items to Generate                                                  │
│     ├─→ Checkbox to select individual items                                 │
│     ├─→ "Select All" for items with status "selected"                      │
│     └─→ Filter by status, pillar, date range                               │
│                                                                               │
│  3. Click "Generate Content"                                                  │
│     ├─→ Confirm dialog: "Generate content for X items?"                    │
│     └─→ Options:                                                            │
│         ├─→ Platforms: LinkedIn only / Twitter only / Both                 │
│         ├─→ Content type (Twitter): Single post / Thread                   │
│         └─→ Generate                                                        │
│                                                                               │
│  4. AI Processing                                                             │
│     ├─→ Show progress: "Generating 1 of 7..."                              │
│     ├─→ Each item shows individual loading state                           │
│     └─→ Items update as they complete                                       │
│                                                                               │
│  5. Review Generated Content                                                  │
│     ├─→ Click item to expand/view                                          │
│     ├─→ See LinkedIn draft and Twitter draft side-by-side                  │
│     └─→ Status automatically changes to "draft"                            │
│                                                                               │
│  6. Edit Content                                                              │
│     ├─→ Click "Edit" to open editor modal                                  │
│     ├─→ Edit LinkedIn and Twitter drafts independently                     │
│     ├─→ Character count with limits (3000 LI, 280 Twitter)                 │
│     ├─→ "Regenerate" button with optional feedback                         │
│     └─→ Save → Status stays "draft"                                        │
│                                                                               │
│  7. Mark as Ready                                                             │
│     ├─→ Click "Mark Ready" → Status changes to "ready"                     │
│     └─→ Item now available for scheduling                                   │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Edge Cases - Content Generation:**
| Scenario | Expected Behavior |
|----------|-------------------|
| No topic/hook for item | Show error "Topic required for content generation" |
| Claude API failure mid-batch | Complete remaining, show which failed |
| Regenerate with no changes | Use same prompt, get new variation |
| Regenerate with feedback | Include feedback in prompt |
| Edit exceeds character limit | Show warning, prevent save |
| Content already generated | Warn "This will overwrite existing draft" |
| Very long topic (>500 chars) | Truncate for prompt, use full in display |

### 7.4 Scheduling Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         SCHEDULING FLOW                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. From Content Page or Calendar                                             │
│     └─→ Click "Schedule" on item with status "ready"                        │
│                                                                               │
│  2. Schedule Modal                                                            │
│     ├─→ Select platform: LinkedIn / Twitter / Both                         │
│     ├─→ Select date (defaults to item's date)                              │
│     ├─→ Select time (defaults to 10:00 AM IST)                             │
│     ├─→ Quick options: "Tomorrow 10 AM", "Tomorrow 6 PM"                   │
│     └─→ Preview what will be posted                                         │
│                                                                               │
│  3. Confirm Schedule                                                          │
│     ├─→ Click "Schedule to Typefully"                                      │
│     ├─→ Show loading state                                                  │
│     └─→ API call to Typefully                                              │
│                                                                               │
│  4. Success                                                                   │
│     ├─→ Show success toast with Typefully link                             │
│     ├─→ Status changes to "scheduled"                                      │
│     ├─→ Typefully ID saved to content item                                 │
│     └─→ Calendar shows scheduled indicator                                  │
│                                                                               │
│  5. Post-Schedule                                                             │
│     ├─→ View in Typefully for final review                                 │
│     └─→ Can unschedule from Typefully if needed                            │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Edge Cases - Scheduling:**
| Scenario | Expected Behavior |
|----------|-------------------|
| No draft for selected platform | Show error "No LinkedIn/Twitter draft available" |
| Typefully API key invalid | Show error "Check Typefully connection in Settings" |
| Schedule time in past | Show error "Please select a future time" |
| Duplicate schedule (same item) | Warn "Already scheduled", offer reschedule |
| Typefully rate limit | Show error with retry option |
| Network failure | Show error, offer retry |
| Schedule both platforms different times | Create two separate Typefully drafts |
| Weekend scheduling when user prefers weekdays | Allow but show info message |

### 7.5 Calendar Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          CALENDAR FLOW                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Navigate to Calendar                                                      │
│     └─→ Default: Current month, calendar view                               │
│                                                                               │
│  2. View Options                                                              │
│     ├─→ Toggle: Calendar View / List View                                  │
│     ├─→ Navigate: Previous month / Next month                              │
│     └─→ Jump to: Today                                                      │
│                                                                               │
│  3. Calendar View                                                             │
│     ├─→ See all dates in grid                                              │
│     ├─→ Each date shows content items (max 2, "+X more")                   │
│     ├─→ Color-coded by status or pillar                                    │
│     └─→ Today highlighted                                                   │
│                                                                               │
│  4. Click on Date/Item                                                        │
│     ├─→ Shows detail modal with:                                           │
│     │   ├─→ Topic, Hook                                                    │
│     │   ├─→ Pillar badge, Status badge                                     │
│     │   ├─→ LinkedIn draft preview                                         │
│     │   ├─→ Twitter draft preview                                          │
│     │   └─→ Actions: Edit, Delete, Schedule                               │
│     └─→ Edit navigates to Content page with item selected                  │
│                                                                               │
│  5. List View                                                                 │
│     ├─→ Table format with columns: Date, Topic, Pillar, Status            │
│     ├─→ Sortable columns                                                    │
│     └─→ Inline actions: Edit, Delete, Schedule                             │
│                                                                               │
│  6. Delete Item                                                               │
│     ├─→ Confirm dialog: "Delete this content?"                             │
│     ├─→ If scheduled: Extra warning "This is scheduled in Typefully"      │
│     └─→ Confirm → Remove from Sheets, update UI                            │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Edge Cases - Calendar:**
| Scenario | Expected Behavior |
|----------|-------------------|
| No content for month | Show empty state "No content scheduled for [Month]" |
| Many items on one day (>5) | Show first 2, "+X more" link expands |
| Delete scheduled item | Warn about Typefully, option to delete there too |
| Navigate to past months | Show historical data (read-only for published) |
| Published content | Show "published" badge, disable edit/delete |

### 7.6 Pillar Management Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       PILLAR MANAGEMENT FLOW                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Navigate to Pillars Page                                                  │
│     └─→ See list of existing pillars                                        │
│                                                                               │
│  2. View Pillar                                                               │
│     └─→ Card showing: Name, Description, Hashtags, Content count           │
│                                                                               │
│  3. Add Pillar                                                                │
│     ├─→ Click "Add Pillar"                                                  │
│     ├─→ Modal with form:                                                    │
│     │   ├─→ Name (required)                                                │
│     │   ├─→ Description (recommended for AI quality)                       │
│     │   ├─→ Example topics (optional)                                      │
│     │   └─→ Default hashtags (optional)                                    │
│     └─→ Save → Pillar added to list                                        │
│                                                                               │
│  4. Edit Pillar                                                               │
│     ├─→ Click "Edit" on pillar card                                        │
│     ├─→ Same modal with existing values                                    │
│     └─→ Save → Updates Sheets, reflects in UI                              │
│                                                                               │
│  5. Delete Pillar                                                             │
│     ├─→ Click "Delete"                                                      │
│     ├─→ Warn if content exists with this pillar                            │
│     └─→ Confirm → Delete from Sheets                                       │
│                                                                               │
│  6. Schedule Configuration                                                    │
│     ├─→ Section showing day-to-pillar mapping                              │
│     ├─→ Dropdown per day to select pillar                                  │
│     └─→ Changes save automatically                                         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Edge Cases - Pillars:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Delete pillar with existing content | Warn "X content items use this pillar", require confirmation |
| Duplicate pillar name | Error "Pillar name already exists" |
| Empty name | Error "Name is required" |
| Very long description (>1000 chars) | Truncate or warn, may impact AI |
| No pillars configured | Show CTA "Add your first pillar" |
| All days unassigned | Warn on topic generation |

### 7.7 User Registration Flow (Phase 2)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      USER REGISTRATION FLOW                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Landing Page                                                              │
│     └─→ Click "Sign Up" or "Start Free Trial"                               │
│                                                                               │
│  2. Registration Options                                                      │
│     ├─→ Option A: Email + Password                                          │
│     │   ├─→ Enter email address                                             │
│     │   ├─→ Create password (min 8 chars, 1 upper, 1 number)               │
│     │   ├─→ Confirm password                                                │
│     │   └─→ Accept Terms of Service & Privacy Policy                       │
│     │                                                                        │
│     ├─→ Option B: Google OAuth                                              │
│     │   ├─→ Click "Continue with Google"                                   │
│     │   ├─→ Google consent screen                                          │
│     │   └─→ Auto-create account with Google profile                        │
│     │                                                                        │
│     └─→ Option C: GitHub OAuth                                              │
│         ├─→ Click "Continue with GitHub"                                   │
│         ├─→ GitHub authorization                                           │
│         └─→ Auto-create account with GitHub profile                        │
│                                                                               │
│  3. Email Verification (Email signup only)                                   │
│     ├─→ Send verification email                                            │
│     ├─→ Show "Check your email" screen                                     │
│     ├─→ User clicks link in email                                          │
│     └─→ Account verified, redirect to onboarding                           │
│                                                                               │
│  4. Profile Setup                                                             │
│     ├─→ Display name (pre-filled from OAuth if available)                  │
│     ├─→ Profile picture (optional, from OAuth or upload)                   │
│     └─→ Timezone selection                                                  │
│                                                                               │
│  5. Plan Selection (if paid tiers exist)                                     │
│     ├─→ Show available plans (Free, Pro, Team)                             │
│     ├─→ Free tier: Continue to app                                         │
│     └─→ Paid tier: Redirect to Stripe checkout                             │
│                                                                               │
│  6. Onboarding                                                                │
│     └─→ Continue to Setup Flow (API keys, voice, pillars)                  │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Registration Edge Cases:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Email already registered | "Email already in use. Log in or reset password" |
| Weak password | Real-time validation, show requirements |
| OAuth email exists (different provider) | "Account exists with email. Log in with [provider]" |
| Verification email not received | "Resend email" button, check spam note |
| Verification link expired (24h) | "Link expired. Request new verification email" |
| OAuth consent denied | Return to signup with message |
| Invalid email format | Inline validation error |
| Disposable email domain | Block or warn (configurable) |

### 7.8 User Login Flow (Phase 2)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          USER LOGIN FLOW                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Login Page                                                                │
│     └─→ Show login form with options                                        │
│                                                                               │
│  2. Login Options                                                             │
│     ├─→ Option A: Email + Password                                          │
│     │   ├─→ Enter email                                                     │
│     │   ├─→ Enter password                                                  │
│     │   ├─→ Optional: "Remember me" checkbox (30 days)                     │
│     │   └─→ Click "Log In"                                                  │
│     │                                                                        │
│     ├─→ Option B: Google OAuth                                              │
│     │   └─→ Click "Continue with Google" → Authenticate → Redirect        │
│     │                                                                        │
│     └─→ Option C: GitHub OAuth                                              │
│         └─→ Click "Continue with GitHub" → Authenticate → Redirect        │
│                                                                               │
│  3. Authentication                                                            │
│     ├─→ Validate credentials                                                │
│     ├─→ Create session (JWT or session cookie)                             │
│     └─→ Set secure HttpOnly cookie                                          │
│                                                                               │
│  4. Post-Login Redirect                                                       │
│     ├─→ New user: Continue onboarding if incomplete                        │
│     ├─→ Returning user: Redirect to Dashboard                              │
│     └─→ Deep link: Redirect to originally requested page                   │
│                                                                               │
│  5. Multi-Factor Authentication (Optional, Phase 3)                          │
│     ├─→ If MFA enabled: Prompt for TOTP code                               │
│     ├─→ Validate code                                                       │
│     └─→ Allow backup codes if TOTP unavailable                             │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Login Edge Cases:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Wrong password | "Invalid email or password" (don't reveal which) |
| Account not verified | "Please verify your email. Resend verification?" |
| Account locked (5 failed attempts) | "Account locked. Try again in 15 minutes or reset password" |
| Account suspended | "Account suspended. Contact support" |
| OAuth account tries email login | "This account uses Google/GitHub login" |
| Session expired | Redirect to login with "Session expired" message |
| Concurrent session limit (Phase 3) | "Logged in elsewhere. Continue here?" |
| Browser without cookies | Show error, suggest enabling cookies |

### 7.9 Password Reset Flow (Phase 2)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       PASSWORD RESET FLOW                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Forgot Password                                                           │
│     ├─→ Click "Forgot password?" on login page                              │
│     └─→ Enter email address                                                 │
│                                                                               │
│  2. Send Reset Email                                                          │
│     ├─→ Generate secure token (1 hour expiry)                               │
│     ├─→ Send email with reset link                                          │
│     └─→ Show "Check your email" (same message even if email not found)     │
│                                                                               │
│  3. Reset Password Page                                                       │
│     ├─→ Click link in email                                                 │
│     ├─→ Validate token (not expired, not used)                              │
│     ├─→ Enter new password                                                  │
│     ├─→ Confirm new password                                                │
│     └─→ Submit                                                               │
│                                                                               │
│  4. Post-Reset                                                                │
│     ├─→ Invalidate all existing sessions                                    │
│     ├─→ Send confirmation email "Password changed"                          │
│     └─→ Redirect to login with success message                              │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Password Reset Edge Cases:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Email not found | Same "Check your email" message (prevent enumeration) |
| Reset link expired | "Link expired. Request a new reset link" |
| Reset link already used | "Link already used. Request a new reset link" |
| New password same as old | "Please choose a different password" |
| Password doesn't meet requirements | Show requirements inline |
| Multiple reset requests | Only latest link valid |

### 7.10 Session Management (Phase 2)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       SESSION MANAGEMENT                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Session Lifecycle:                                                           │
│  ├─→ Created: On successful login                                           │
│  ├─→ Refreshed: On activity (sliding window)                                │
│  ├─→ Expired: After inactivity timeout                                      │
│  └─→ Revoked: On logout or security event                                   │
│                                                                               │
│  Session Settings (in Account Settings):                                     │
│  ├─→ View active sessions (device, location, last active)                  │
│  ├─→ "Log out other sessions" button                                       │
│  └─→ "Log out all sessions" button                                         │
│                                                                               │
│  Session Duration:                                                            │
│  ├─→ Default: 24 hours                                                      │
│  ├─→ "Remember me": 30 days                                                 │
│  └─→ Refresh: Extend on activity within last 1 hour                        │
│                                                                               │
│  Security Events (auto-logout all sessions):                                 │
│  ├─→ Password change                                                        │
│  ├─→ Email change                                                           │
│  ├─→ Account deletion initiated                                             │
│  └─→ Admin-triggered security reset                                         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 7.11 Account Settings Flow (Phase 2)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      ACCOUNT SETTINGS FLOW                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Account Settings Page:                                                       │
│  ├─→ Profile Tab                                                            │
│  │   ├─→ Display name                                                       │
│  │   ├─→ Profile picture (upload or remove)                                │
│  │   ├─→ Bio (optional)                                                     │
│  │   └─→ Timezone                                                           │
│  │                                                                           │
│  ├─→ Security Tab                                                           │
│  │   ├─→ Change password (if email signup)                                 │
│  │   ├─→ Connected accounts (Google, GitHub)                               │
│  │   │   ├─→ Link additional provider                                      │
│  │   │   └─→ Unlink provider (if another login method exists)             │
│  │   ├─→ Active sessions list                                              │
│  │   └─→ Enable/disable MFA (Phase 3)                                      │
│  │                                                                           │
│  ├─→ Email Tab                                                              │
│  │   ├─→ Change email address                                              │
│  │   │   ├─→ Enter new email                                               │
│  │   │   ├─→ Verify current password                                       │
│  │   │   ├─→ Send verification to new email                                │
│  │   │   └─→ Confirm via link                                              │
│  │   └─→ Email preferences (notifications)                                 │
│  │                                                                           │
│  ├─→ Billing Tab (if paid)                                                  │
│  │   ├─→ Current plan                                                       │
│  │   ├─→ Upgrade/downgrade plan                                            │
│  │   ├─→ Payment method                                                     │
│  │   ├─→ Billing history                                                    │
│  │   └─→ Cancel subscription                                               │
│  │                                                                           │
│  └─→ Danger Zone                                                            │
│      ├─→ Export all data (GDPR)                                            │
│      └─→ Delete account                                                     │
│          ├─→ Confirm with password                                         │
│          ├─→ Type "DELETE" to confirm                                      │
│          ├─→ 7-day grace period                                            │
│          └─→ Permanent deletion after grace period                         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Account Settings Edge Cases:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Change email to existing email | "Email already in use" |
| Unlink only login method | Prevent, require password set first |
| Delete account with active subscription | Cancel subscription first or warn |
| Delete account during grace period | "Cancel deletion" option |
| Upload invalid image format | "Please upload JPG, PNG, or GIF" |
| Upload image too large (>5MB) | "Image must be under 5MB" |

### 7.12 Team & Role Management (Phase 3)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    TEAM & ROLE MANAGEMENT FLOW                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Roles:                                                                       │
│  ├─→ Owner: Full access, billing, can delete workspace                      │
│  ├─→ Admin: Manage members, all content access                              │
│  ├─→ Editor: Create/edit content, cannot manage members                     │
│  └─→ Viewer: Read-only access                                               │
│                                                                               │
│  Invite Flow:                                                                 │
│  1. Owner/Admin clicks "Invite Member"                                       │
│  2. Enter email address                                                       │
│  3. Select role                                                               │
│  4. Send invitation email                                                     │
│  5. Invitee clicks link                                                       │
│     ├─→ Existing user: Add to workspace                                     │
│     └─→ New user: Register then add to workspace                            │
│                                                                               │
│  Member Management:                                                           │
│  ├─→ View all members                                                       │
│  ├─→ Change member role                                                     │
│  ├─→ Remove member                                                          │
│  └─→ Transfer ownership                                                     │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 7.13 Public Sharing Flow (Phase 2/3)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      PUBLIC SHARING FLOW                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Share Types:                                                                 │
│  ├─→ Share Draft (for feedback before publishing)                           │
│  ├─→ Share Published Post (showcase your content)                           │
│  └─→ Share Content Calendar (public portfolio)                              │
│                                                                               │
│  1. Share a Single Post                                                       │
│     ├─→ Click "Share" button on content item                               │
│     ├─→ Generate unique shareable URL                                       │
│     │   └─→ Format: app.domain.com/share/abc123xyz                         │
│     ├─→ Options:                                                            │
│     │   ├─→ Show author name: Yes/No                                       │
│     │   ├─→ Allow comments: Yes/No (Phase 3)                               │
│     │   ├─→ Expiry: Never / 24h / 7d / 30d                                 │
│     │   └─→ Password protect: Optional                                     │
│     ├─→ Copy link to clipboard                                             │
│     └─→ Direct share to: Twitter, LinkedIn, Email                          │
│                                                                               │
│  2. Public Share Page (Viewer Experience)                                    │
│     ├─→ Clean, minimal design                                               │
│     ├─→ Shows post content (formatted)                                      │
│     ├─→ Author info (if enabled)                                            │
│     ├─→ "Created with [ProductName]" footer with signup CTA                │
│     ├─→ Platform badges (LinkedIn, Twitter)                                 │
│     └─→ Engagement metrics (if published and available)                    │
│                                                                               │
│  3. Share Content Calendar (Portfolio)                                        │
│     ├─→ Generate public profile URL                                         │
│     │   └─→ Format: app.domain.com/@username                               │
│     ├─→ Settings:                                                           │
│     │   ├─→ Show only published posts                                      │
│     │   ├─→ Filter by pillar                                               │
│     │   ├─→ Custom bio                                                      │
│     │   └─→ Social links                                                    │
│     └─→ Embed widget code for personal website                             │
│                                                                               │
│  4. Share for Collaboration (Phase 3)                                        │
│     ├─→ Share draft for review                                              │
│     ├─→ Reviewer can add comments                                           │
│     ├─→ Suggest edits                                                       │
│     └─→ Approve/request changes workflow                                    │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Public Sharing Edge Cases:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Share link accessed after expiry | "This link has expired" page |
| Wrong password for protected share | "Incorrect password" with retry |
| Share deleted content | "Content no longer available" |
| Share private content without permission | 404 (don't reveal existence) |
| Viewer tries to copy content | Allow (it's public) but track |
| High traffic on shared post | CDN caching, rate limiting |
| Share to social with image | Generate OG image preview |
| Embed on external site | Responsive iframe, minimal design |

### 7.14 Settings Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          SETTINGS FLOW                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  1. Navigate to Settings                                                      │
│     └─→ Tabs: Connections | Voice | General                                 │
│                                                                               │
│  2. Connections Tab                                                           │
│     ├─→ Claude API                                                          │
│     │   ├─→ Show connection status (✓ Connected / ✗ Not connected)        │
│     │   ├─→ Input to update API key (masked)                               │
│     │   └─→ "Test Connection" button                                       │
│     ├─→ Typefully API                                                       │
│     │   ├─→ Show connection status                                         │
│     │   ├─→ Show connected accounts if connected                           │
│     │   ├─→ Input to update API key                                        │
│     │   └─→ "Test Connection" button                                       │
│     └─→ Google Sheets                                                       │
│         ├─→ Show spreadsheet name/ID                                       │
│         └─→ Connection is via service account (no user action)             │
│                                                                               │
│  3. Voice Tab                                                                 │
│     ├─→ Tone selector (Professional/Casual/Inspirational/Custom)           │
│     ├─→ Writing style description (free text)                              │
│     ├─→ Personal context (industry, expertise, audience)                   │
│     ├─→ Sample posts (for voice learning in Phase 2)                       │
│     └─→ Save button                                                         │
│                                                                               │
│  4. General Tab                                                               │
│     ├─→ Timezone selector                                                   │
│     ├─→ Default posting time                                               │
│     ├─→ Theme (Light/Dark/System)                                          │
│     └─→ Export data (download all content as JSON)                         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Edge Cases - Settings:**
| Scenario | Expected Behavior |
|----------|-------------------|
| Invalid Claude API key | "Test Connection" shows error, highlight field |
| Invalid Typefully API key | Same as above |
| Google Sheets connection lost | Show error banner, "Check service account" |
| Save with validation errors | Prevent save, highlight errors |
| Clear API key field | Warn "This will disable [feature]" |

---

## 8. Analytics Dashboard

### 8.1 Admin Analytics View (Platform Owner)

The admin dashboard provides insights for monitoring system health and usage.

#### 8.1.1 System Overview Cards

| Metric | Description | Visualization |
|--------|-------------|---------------|
| **API Calls Today** | Total API calls across all services | Number with trend |
| **Generation Success Rate** | % of successful AI generations | Percentage |
| **Active Content Items** | Total non-published content | Number |
| **Scheduled This Week** | Posts scheduled for next 7 days | Number |

#### 8.1.2 API Usage Section

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  API Usage (Last 30 Days)                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────┐            │
│  │                    API Calls Over Time                       │            │
│  │  ^                                                           │            │
│  │  │     ▄                                                     │            │
│  │  │  ▄ ▄█▄   ▄                                               │            │
│  │  │ ▄█ ███ ▄█▄ ▄                                             │            │
│  │  │▄██▄███▄███▄█▄▄▄▄▄▄▄                                     │            │
│  │  └──────────────────────────────────────────────────→       │            │
│  │   1   5   10   15   20   25   30                             │            │
│  └─────────────────────────────────────────────────────────────┘            │
│                                                                               │
│  Service Breakdown:                                                          │
│  ┌─────────────────┬────────────┬────────────┬────────────┐                │
│  │ Service         │ Calls      │ Cost Est.  │ Errors     │                │
│  ├─────────────────┼────────────┼────────────┼────────────┤                │
│  │ Claude API      │ 245        │ $4.50      │ 3 (1.2%)   │                │
│  │ Typefully API   │ 89         │ -          │ 1 (1.1%)   │                │
│  │ Google Sheets   │ 1,245      │ -          │ 0 (0%)     │                │
│  └─────────────────┴────────────┴────────────┴────────────┘                │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 8.1.3 Content Pipeline Status

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Content Pipeline                                                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│   idea  ──→  selected  ──→  draft  ──→  ready  ──→  scheduled  ──→ published│
│   (12)       (8)            (15)        (5)         (3)            (45)     │
│                                                                               │
│  ▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│  idea: 12    selected: 8    draft: 15    ready: 5    scheduled: 3           │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 8.1.4 Error Log

| Timestamp | Service | Error Type | Message | Resolved |
|-----------|---------|------------|---------|----------|
| 2026-01-16 10:23 | Claude | Rate Limit | Too many requests | Auto-retry |
| 2026-01-15 14:45 | Typefully | Auth Error | Invalid token | Manual fix needed |
| 2026-01-15 09:12 | Sheets | Quota | Read quota exceeded | Resolved |

#### 8.1.5 Admin Dashboard Metrics

| Metric ID | Metric Name | Data Source | Update Frequency |
|-----------|-------------|-------------|------------------|
| ADM-001 | Total API Calls | API logs | Real-time |
| ADM-002 | Claude API Cost | Token usage * rate | Daily |
| ADM-003 | Generation Success Rate | Success / Total | Hourly |
| ADM-004 | Average Generation Time | Response time logs | Hourly |
| ADM-005 | Error Count by Service | Error logs | Real-time |
| ADM-006 | Content by Status | Google Sheets | On load |
| ADM-007 | Scheduling Success Rate | Typefully responses | Hourly |
| ADM-008 | Active Sessions | (Phase 2 - multi-user) | Real-time |

### 8.2 User Analytics View (Content Creator)

The user dashboard shows personal content performance and activity.

#### 8.2.1 Activity Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Your Content Activity                                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  This Week   │  │  This Month  │  │  Total       │  │  Streak      │    │
│  │    7         │  │    23        │  │    156       │  │    12 days   │    │
│  │  posts       │  │  posts       │  │  posts       │  │  posting     │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 8.2.2 Pillar Distribution

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Content by Pillar (Last 30 Days)                                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  AI & Technology      ████████████████████░░░░░░░░░░  12 posts (35%)        │
│  Leadership           ██████████████░░░░░░░░░░░░░░░░   8 posts (24%)        │
│  Build in Public      ████████████░░░░░░░░░░░░░░░░░░   7 posts (21%)        │
│  Productivity         ██████░░░░░░░░░░░░░░░░░░░░░░░░   4 posts (12%)        │
│  Personal Growth      ████░░░░░░░░░░░░░░░░░░░░░░░░░░   3 posts (9%)         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 8.2.3 Publishing Calendar Heatmap

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Publishing Activity                                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│     Mon  Tue  Wed  Thu  Fri  Sat  Sun                                        │
│  W1  ██   ██   ██   ██   ██   ░░   ░░                                       │
│  W2  ██   ██   ░░   ██   ██   ░░   ░░                                       │
│  W3  ██   ██   ██   ██   ░░   ░░   ░░                                       │
│  W4  ██   ░░   ██   ██   ██   ░░   ░░                                       │
│                                                                               │
│  Legend: ██ Posted  ░░ No post  ▓▓ Scheduled                                │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 8.2.4 Recent Activity Timeline

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Recent Activity                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Today                                                                        │
│  ├─ 10:00 AM  📅 Scheduled "AI trends in 2026" for LinkedIn                │
│  ├─  9:45 AM  ✏️  Edited "Leadership lessons" draft                         │
│  └─  9:30 AM  ✨ Generated 3 topic ideas                                    │
│                                                                               │
│  Yesterday                                                                    │
│  ├─  6:00 PM  📤 Published "Build in public update" (Twitter)              │
│  └─ 10:00 AM  📤 Published "Productivity tips" (LinkedIn)                  │
│                                                                               │
│  Jan 14                                                                       │
│  └─  2:30 PM  🎯 Selected 7 topics for the week                            │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 8.2.5 User Dashboard Metrics

| Metric ID | Metric Name | Description | Visualization |
|-----------|-------------|-------------|---------------|
| USR-001 | Posts This Week | Count of scheduled/published this week | Number card |
| USR-002 | Posts This Month | Count of scheduled/published this month | Number card |
| USR-003 | Total Posts | All-time post count | Number card |
| USR-004 | Posting Streak | Consecutive days with posts | Days counter |
| USR-005 | Pillar Distribution | Posts per pillar (pie/bar chart) | Chart |
| USR-006 | Platform Split | LinkedIn vs Twitter posts | Pie chart |
| USR-007 | Status Pipeline | Items in each status | Funnel |
| USR-008 | Publishing Heatmap | Posts by day of week | Heatmap |
| USR-009 | Avg Time to Publish | Idea → Published duration | Duration |
| USR-010 | Content Queue | Upcoming scheduled posts | List |

### 8.3 Phase 2 Analytics (Performance Metrics)

When Typefully/platform analytics APIs are integrated:

| Metric | Description | Source |
|--------|-------------|--------|
| Impressions | Views per post | Typefully/Platform API |
| Engagement Rate | Likes + Comments / Impressions | Calculated |
| Top Performing Posts | Ranked by engagement | Calculated |
| Best Posting Time | Highest engagement time slots | Analyzed |
| Follower Growth | Net followers change | Platform API |
| Click-Through Rate | Link clicks / Impressions | Platform API |

---

## 9. Tech Stack

### 9.1 Phase 1 (MVP - Self-Hosted)

| Layer | Technology | Reason |
|-------|------------|--------|
| **Frontend** | Next.js 14 (App Router) | Full-stack, React ecosystem |
| **Styling** | Tailwind CSS + shadcn/ui | Fast development, professional look |
| **Icons** | Lucide Icons | Clean, consistent |
| **Database** | Google Sheets API | Free, already configured |
| **AI** | Claude API (Anthropic) | Best for writing, already working |
| **Publishing** | Typefully v2 API | Already integrated, subscription active |
| **Notifications** | Telegram Bot API | Already working |
| **Auth** | Simple PIN/password | Local use only |
| **Deployment** | Docker + docker-compose | Self-hosted, portable |

### 7.2 Phase 2 (Public SaaS)

| Layer | Technology | Reason |
|-------|------------|--------|
| **Database** | Supabase (PostgreSQL) | Real-time, auth included |
| **Auth** | Supabase Auth | Google, GitHub login |
| **Hosting** | Vercel | Easy deployment, edge functions |
| **Payments** | Stripe | Industry standard |
| **Analytics** | PostHog or Plausible | Privacy-friendly |
| **Monitoring** | Sentry | Error tracking |

---

## 10. UI/UX Requirements

### 10.1 Design Principles

1. **Minimalist** — Clean, uncluttered interface (like Linear, Notion)
2. **Keyboard-First** — Power users can navigate without mouse
3. **Fast** — Instant feedback, optimistic updates
4. **Mobile-Responsive** — Works on tablet for quick reviews
5. **Dark Mode** — Default dark, light mode option

### 10.2 Design System

| Element | Specification |
|---------|---------------|
| **Colors** | Dark theme primary, accent color TBD |
| **Typography** | Inter for UI, JetBrains Mono for content |
| **Spacing** | 4px base unit (4, 8, 12, 16, 24, 32, 48) |
| **Border Radius** | 6px default, 12px for cards |
| **Shadows** | Subtle, layered shadows |

### 10.3 Keyboard Shortcuts (MVP)

| Shortcut | Action |
|----------|--------|
| `g` then `d` | Go to Dashboard |
| `g` then `t` | Go to Topics |
| `g` then `c` | Go to Content |
| `g` then `k` | Go to Calendar |
| `g` then `s` | Go to Settings |
| `n` | New (context-aware) |
| `e` | Edit selected item |
| `Cmd/Ctrl + Enter` | Save & continue |
| `Cmd/Ctrl + K` | Command palette |
| `?` | Show shortcuts |

### 10.4 Component Library (shadcn/ui)

Required components:
- Button, Input, Textarea
- Card, Dialog, Sheet
- Table, Tabs, Badge
- Calendar, Date Picker
- Dropdown, Select, Command
- Toast, Tooltip
- Skeleton (loading states)

---

## 11. Database Schema

### 11.1 Google Sheets Structure (MVP)

**Sheet: Content_Calendar**
| Column | Type | Description |
|--------|------|-------------|
| ID | String | Unique ID (2026-01-15-P1-1) |
| Date | Date | Target publish date |
| Weekday | String | Day of week |
| Pillar_ID | String | Reference to pillar |
| Angle_ID | String | Content angle |
| Topic | String | Topic text |
| Hook | String | Opening hook |
| LI_Draft | String | LinkedIn content |
| X_Draft | String | Twitter content |
| Status | String | Workflow status |
| LI_Typefully_ID | String | Typefully draft ID |
| X_Typefully_ID | String | Typefully draft ID |
| Created_At | DateTime | Creation timestamp |
| Updated_At | DateTime | Update timestamp |

**Sheet: Config_Pillars**
| Column | Type | Description |
|--------|------|-------------|
| Pillar_ID | String | Unique ID (P1, P2...) |
| Name | String | Pillar name |
| Description | String | For AI context |
| Example_Topics | String | Sample topics |
| Hashtags | String | Related hashtags |

**Sheet: Config_Schedule**
| Column | Type | Description |
|--------|------|-------------|
| Day | String | SUN, MON, TUE... |
| Pillar_ID | String | Assigned pillar |
| Angle_ID | String | Content angle |

**Sheet: Config_Voice**
| Column | Type | Description |
|--------|------|-------------|
| Key | String | Config key |
| Value | String | Config value |

**Sheet: Config_Angles**
| Column | Type | Description |
|--------|------|-------------|
| Angle_ID | String | Unique ID |
| Name | String | Display name |
| Guidelines | String | Writing guidelines |

**Sheet: Templates**
| Column | Type | Description |
|--------|------|-------------|
| ID | String | Unique ID |
| Name | String | Template name |
| Category | String | build-in-public, launch, etc. |
| Platform | String | linkedin, twitter, both |
| Prompt | String | AI prompt template |

---

## 12. API Integrations

### 12.1 Google Sheets API

**Endpoints Used:**
- `spreadsheets.values.get` — Read data
- `spreadsheets.values.append` — Add rows
- `spreadsheets.values.update` — Update cells

**Authentication:** Service Account (JSON key)

### 12.2 Claude API (Anthropic)

**Model:** claude-sonnet-4-20250514 (or latest)

**Use Cases:**
- Topic generation
- Content generation
- Content repurposing
- Hashtag suggestions

**Rate Limits:** Monitor usage, implement retry logic

### 12.3 Typefully API v2

**Base URL:** `https://api.typefully.com/v2`

**Endpoints:**
| Endpoint | Method | Use |
|----------|--------|-----|
| `/social-sets` | GET | Get connected accounts |
| `/social-sets/{id}/drafts` | POST | Create draft |
| `/social-sets/{id}/drafts/{id}` | PATCH | Update/schedule draft |
| `/social-sets/{id}/drafts/{id}` | DELETE | Delete draft |

**Authentication:** Bearer token

**Scheduling:** Use `publish_at` parameter (ISO 8601 format)

### 12.4 Telegram Bot API

**Use Cases:**
- Workflow completion notifications
- Daily digest
- Error alerts

**Endpoints:**
- `sendMessage` — Send text message

---

## 13. Configuration Options

This section defines flexible configuration options to support SaaS deployment.

### 13.1 Topic Generation Settings

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| `days_to_generate` | 7 | 1-30 | Number of days to generate topics for |
| `topics_per_day` | 3 | 1-5 | Number of topic options per day |
| `start_date` | Tomorrow | Today+1 to Today+90 | First day for topic generation |
| `include_weekends` | false | true/false | Generate topics for Sat/Sun |
| `regenerate_existing` | false | true/false | Overwrite existing topics for dates |

### 13.2 Content Generation Settings

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| `platforms` | both | linkedin, twitter, both | Which platforms to generate for |
| `twitter_format` | single | single, thread | Twitter post format |
| `linkedin_length` | 200 | 100-500 | Target word count for LinkedIn |
| `twitter_thread_size` | 5 | 3-10 | Number of tweets in thread |
| `include_hashtags` | true | true/false | Add hashtags to content |
| `hashtag_count` | 3 | 1-5 | Max hashtags to include |

### 13.3 Scheduling Settings

| Setting | Default | Range | Description |
|---------|---------|-------|-------------|
| `default_time` | 10:00 | 00:00-23:59 | Default posting time |
| `timezone` | IST (+05:30) | Any valid TZ | User timezone |
| `buffer_days` | 1 | 0-7 | Minimum days before scheduled date |
| `allow_past_dates` | false | true/false | Allow scheduling past dates |

### 13.4 Voice Configuration

| Setting | Default | Options | Description |
|---------|---------|---------|-------------|
| `tone` | Professional | Professional, Casual, Inspirational, Witty, Educational | Writing tone |
| `personality` | - | Free text | Personality traits to embody |
| `audience` | - | Free text | Target audience description |
| `avoid_topics` | - | Comma-separated | Topics to avoid |
| `key_phrases` | - | Comma-separated | Signature phrases to use |

### 13.5 UI Preferences

| Setting | Default | Options | Description |
|---------|---------|---------|-------------|
| `theme` | system | light, dark, system | UI theme preference |
| `calendar_start_day` | Monday | Sunday, Monday | First day of week in calendar |
| `default_view` | calendar | calendar, list | Calendar page default view |
| `items_per_page` | 10 | 10, 25, 50 | Items shown in list views |

### 13.6 API Configuration

| Setting | Required | Description |
|---------|----------|-------------|
| `CLAUDE_API_KEY` | Yes | Anthropic API key for AI generation |
| `TYPEFULLY_API_KEY` | Yes* | Typefully API key (* can skip for manual scheduling) |
| `GOOGLE_SHEET_ID` | Yes | Google Sheets document ID |
| `TELEGRAM_BOT_TOKEN` | No | Telegram bot for notifications |
| `TELEGRAM_CHAT_ID` | No | Telegram chat for notifications |

### 13.7 Rate Limiting

| API | Default Limit | User Configurable |
|-----|---------------|-------------------|
| Topic Generation | 10/hour | No (API limit) |
| Content Generation | 20/hour | No (API limit) |
| Scheduling | 50/hour | No (Typefully limit) |
| Sheets Read | 100/minute | No (quota) |
| Sheets Write | 60/minute | No (quota) |

---

## 14. Non-Functional Requirements

### 14.1 Performance

| Metric | Target |
|--------|--------|
| Page Load | < 2 seconds |
| API Response | < 500ms (excluding AI) |
| AI Generation | < 30 seconds |
| Time to Interactive | < 3 seconds |

### 14.2 Security

| Requirement | Implementation |
|-------------|----------------|
| API Keys | Environment variables, never in code |
| Authentication | PIN/password for MVP, OAuth for public |
| HTTPS | Required for production |
| Data Privacy | No third-party tracking in MVP |

### 14.3 Reliability

| Requirement | Implementation |
|-------------|----------------|
| Error Handling | Graceful degradation, user-friendly messages |
| Retry Logic | 3 retries for API calls |
| Backup | Google Sheets = automatic backup |
| Logging | Structured logs for debugging |

### 14.4 Scalability (Phase 2)

| Requirement | Implementation |
|-------------|----------------|
| Multi-tenancy | User isolation in database |
| Rate Limiting | Per-user API limits |
| Caching | Redis for frequently accessed data |

---

## 15. Test Scenarios & Edge Cases

This section documents all test scenarios for quality assurance.

### 15.1 Positive Test Scenarios (Happy Paths)

#### 15.1.1 Authentication & Setup

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-001 | First time setup | Launch app, enter API keys, configure pillars | Setup complete, redirect to dashboard |
| TS-002 | Valid Claude API key | Enter valid key, click Test | "Connected" status shown |
| TS-003 | Valid Typefully API key | Enter valid key, click Test | "Connected" with account list |
| TS-004 | Save voice settings | Enter tone, style, save | Settings persisted, shown on reload |

#### 15.1.2 Pillar Management

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-101 | Create pillar | Click Add, fill form, save | Pillar appears in list |
| TS-102 | Edit pillar | Click Edit, modify, save | Changes reflected |
| TS-103 | Delete pillar (no content) | Click Delete, confirm | Pillar removed |
| TS-104 | Assign pillar to day | Select pillar in schedule dropdown | Schedule saved |
| TS-105 | View pillar content count | Navigate to pillars | Shows accurate count |

#### 15.1.3 Topic Generation

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-201 | Generate 7 days of topics | Click Generate, select 7 days | 21 topics generated (3/day) |
| TS-202 | Generate with custom date range | Select 14 days | 42 topics generated |
| TS-203 | Generate with weekends | Enable "Include weekends" | Topics for Sat/Sun included |
| TS-204 | Select a topic | Click "Select" on topic | Topic moves to Content with status "selected" |
| TS-205 | Reject a topic | Click "Reject" | Topic hidden from view |
| TS-206 | Edit topic inline | Click Edit, modify text, save | Topic text updated |
| TS-207 | Generate single day | Select 1 day | 3 topics generated |

#### 15.1.4 Content Generation

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-301 | Generate LinkedIn draft | Select item, generate LinkedIn only | LinkedIn draft populated |
| TS-302 | Generate Twitter draft | Select item, generate Twitter only | Twitter draft populated |
| TS-303 | Generate both platforms | Select item, generate both | Both drafts populated |
| TS-304 | Generate multiple items | Select 5 items, generate | All 5 items have drafts |
| TS-305 | Regenerate content | Click Regenerate | New draft generated |
| TS-306 | Regenerate with feedback | Enter feedback, regenerate | Feedback incorporated |
| TS-307 | Edit content | Open editor, modify, save | Changes saved |
| TS-308 | Mark as ready | Click "Mark Ready" | Status changes to "ready" |

#### 15.1.5 Scheduling

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-401 | Schedule LinkedIn post | Click Schedule, select LinkedIn, confirm | Post scheduled, status = "scheduled" |
| TS-402 | Schedule Twitter post | Click Schedule, select Twitter, confirm | Post scheduled |
| TS-403 | Schedule both platforms | Select both, different times | Two drafts created in Typefully |
| TS-404 | Quick schedule (Tomorrow 10AM) | Use quick option | Scheduled for next day 10:00 |
| TS-405 | Custom date/time | Select custom date/time | Scheduled for specified time |
| TS-406 | View in Typefully | Click Typefully link after schedule | Opens Typefully with draft |

#### 15.1.6 Calendar

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-501 | View calendar | Navigate to Calendar | Current month displayed |
| TS-502 | Navigate months | Click next/prev arrows | Different month shown |
| TS-503 | Click on content item | Click item in calendar | Detail modal opens |
| TS-504 | Switch to list view | Click list icon | List view displayed |
| TS-505 | Delete from calendar | Open item, click Delete, confirm | Item removed |
| TS-506 | Edit from calendar | Open item, click Edit | Navigates to Content editor |

#### 15.1.7 Dashboard

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-601 | View stats | Load dashboard | Accurate counts displayed |
| TS-602 | Quick action: Generate Topics | Click quick action | Navigates to Topics with modal open |
| TS-603 | View recent content | Load dashboard | Last 5 items shown |
| TS-604 | Status breakdown | View status cards | Accurate per-status counts |

#### 15.1.8 User Registration (Phase 2)

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-701 | Email signup | Enter email, password, confirm | Account created, verification email sent |
| TS-702 | Google OAuth signup | Click Google, authorize | Account created with Google profile |
| TS-703 | GitHub OAuth signup | Click GitHub, authorize | Account created with GitHub profile |
| TS-704 | Email verification | Click link in email | Account verified, redirect to onboarding |
| TS-705 | Resend verification | Click "Resend email" | New email sent |
| TS-706 | Complete profile setup | Enter name, timezone | Profile saved |

#### 15.1.9 User Login (Phase 2)

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-801 | Email login | Enter valid email/password | Logged in, redirect to dashboard |
| TS-802 | Google OAuth login | Click Google, authorize | Logged in |
| TS-803 | Remember me | Check "Remember me", login | Session lasts 30 days |
| TS-804 | Logout | Click logout | Session ended, redirect to login |
| TS-805 | Password reset request | Enter email, submit | Reset email sent |
| TS-806 | Password reset complete | Click link, set new password | Password changed, can login |

#### 15.1.10 Account Management (Phase 2)

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-901 | Change display name | Edit name, save | Name updated |
| TS-902 | Change password | Enter old, new, confirm | Password changed |
| TS-903 | Change email | Enter new email, verify | Email updated after verification |
| TS-904 | Link Google account | Click link, authorize | Google added as login option |
| TS-905 | View active sessions | Go to security tab | All sessions listed |
| TS-906 | Logout other sessions | Click "Log out other sessions" | Only current session remains |
| TS-907 | Export data | Click export | JSON file downloads |
| TS-908 | Delete account | Confirm twice, enter password | Account scheduled for deletion |

#### 15.1.11 Public Sharing (Phase 2/3)

| ID | Scenario | Steps | Expected Result |
|----|----------|-------|-----------------|
| TS-1001 | Share single post | Click Share, copy link | Shareable URL generated |
| TS-1002 | View shared post | Open share link | Post content displayed |
| TS-1003 | Share with expiry | Set 24h expiry | Link works for 24h only |
| TS-1004 | Password protect share | Enable password | Viewer must enter password |
| TS-1005 | Share to Twitter | Click Twitter icon | Opens Twitter with pre-filled post |
| TS-1006 | Disable share | Toggle off sharing | Link no longer works |
| TS-1007 | Create public profile | Enable public calendar | Profile accessible at /@username |

### 15.2 Edge Cases & Error Scenarios

#### 15.2.1 API & Connection Errors

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-001 | Invalid Claude API key | Error toast, "Invalid API key" |
| EC-002 | Claude rate limit exceeded | Error with retry countdown |
| EC-003 | Claude API timeout | Retry automatically, show error after 3 attempts |
| EC-004 | Invalid Typefully API key | Error, suggest checking Settings |
| EC-005 | Typefully connection lost during schedule | Error toast, offer retry |
| EC-006 | Google Sheets quota exceeded | Error banner, "Try again later" |
| EC-007 | Network disconnection | Offline indicator, queue actions |
| EC-008 | Slow API response (>10s) | Loading indicator, no timeout |

#### 15.2.2 Data Validation Errors

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-101 | Empty pillar name | Validation error, prevent save |
| EC-102 | Duplicate pillar name | Error "Pillar already exists" |
| EC-103 | Schedule time in past | Error "Select a future time" |
| EC-104 | LinkedIn content >3000 chars | Warning with character count |
| EC-105 | Twitter content >280 chars | Prevent save until fixed |
| EC-106 | Empty topic text | Prevent generate |
| EC-107 | Very long topic (>1000 chars) | Truncate in prompt, full in display |

#### 15.2.3 State & Workflow Errors

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-201 | Generate with no pillars | Error "Configure pillars first" |
| EC-202 | Schedule with no draft | Error "Generate content first" |
| EC-203 | Delete pillar with content | Warning with count, require confirmation |
| EC-204 | Reschedule already scheduled | Confirm dialog, update Typefully |
| EC-205 | Edit published content | Read-only mode, disable edit |
| EC-206 | Generate for dates with content | Warning, option to skip or overwrite |
| EC-207 | Delete scheduled item | Extra warning about Typefully |

#### 15.2.4 UI Edge Cases

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-301 | Empty calendar month | "No content for [Month]" message |
| EC-302 | >5 items on one day | Show 2 + "+X more" link |
| EC-303 | Empty content list | "No content yet" with CTA |
| EC-304 | Empty topics list | CTA to generate topics |
| EC-305 | Very long content in preview | Truncate with "Read more" |
| EC-306 | Rapid button clicks | Debounce, prevent duplicate actions |
| EC-307 | Browser back during generation | Confirm dialog, cancel generation |

#### 15.2.5 Concurrent & Race Conditions

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-401 | Two users edit same content | Last write wins with warning |
| EC-402 | Generate while previous in progress | Queue or reject with message |
| EC-403 | Delete while editing | Show "Item deleted" on save |
| EC-404 | Schedule during Sheets update | Wait for write, then schedule |

#### 15.2.6 Authentication Errors (Phase 2)

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-501 | Wrong password | "Invalid email or password" (generic) |
| EC-502 | 5 failed login attempts | Account locked for 15 minutes |
| EC-503 | Unverified email login | "Please verify your email first" |
| EC-504 | Expired verification link | "Link expired. Request new one" |
| EC-505 | OAuth provider down | Show error, suggest email login |
| EC-506 | OAuth email already exists | "Use [provider] to log in" |
| EC-507 | Session expired mid-action | Prompt re-login, preserve draft |
| EC-508 | Password reset for OAuth user | "This account uses Google/GitHub" |
| EC-509 | Delete only login provider | "Set password first" |
| EC-510 | Weak password on signup | Show requirements, prevent submit |
| EC-511 | Email change to existing | "Email already in use" |
| EC-512 | Cancel during OAuth flow | Return to login with message |

#### 15.2.7 Public Sharing Errors (Phase 2/3)

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-601 | Access expired share link | "This link has expired" |
| EC-602 | Wrong password on protected share | "Incorrect password" with retry |
| EC-603 | Access deleted content share | "Content no longer available" |
| EC-604 | Share revoked by owner | "This share has been disabled" |
| EC-605 | High traffic on share | Rate limit viewers, show wait |
| EC-606 | Embed blocked by CSP | Show fallback link |
| EC-607 | Share link guessing (brute force) | Rate limit by IP |
| EC-608 | Public profile disabled | 404 for /@username |

#### 15.2.8 Team & Permission Errors (Phase 3)

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-701 | Viewer tries to edit | "You don't have edit permission" |
| EC-702 | Editor tries to delete user | "Only admins can manage members" |
| EC-703 | Remove last owner | "Transfer ownership first" |
| EC-704 | Invite existing team member | "User is already a member" |
| EC-705 | Accept expired invite | "Invitation expired. Request new" |
| EC-706 | Access after removal | "You no longer have access" |

### 15.3 Boundary Testing

| ID | Scenario | Input | Expected |
|----|----------|-------|----------|
| BT-001 | Minimum topics | 1 day, 1 topic | 1 topic generated |
| BT-002 | Maximum topics | 30 days, 5 topics | 150 topics generated |
| BT-003 | Pillar name length | 1 character | Valid |
| BT-004 | Pillar name max | 100 characters | Valid, truncate in UI |
| BT-005 | Content at char limit | Exactly 3000 (LI) | Valid |
| BT-006 | Zero scheduled items | Empty schedule | Empty state shown |
| BT-007 | 100+ items in month | Full calendar | Scroll/pagination works |

---

## 16. Integration Testing Plan

### 16.1 API Integration Tests

#### 16.1.1 Claude API Tests

| Test ID | Description | Method | Expected |
|---------|-------------|--------|----------|
| INT-C-001 | Topic generation API call | POST /api/generate/topics | 200, topics array |
| INT-C-002 | Content generation API call | POST /api/generate/content | 200, drafts returned |
| INT-C-003 | Error handling - invalid key | POST with bad key | 401, error message |
| INT-C-004 | Error handling - rate limit | Exceed rate limit | 429, retry-after header |
| INT-C-005 | Long content handling | Generate >500 word topic | 200, content truncated appropriately |

#### 16.1.2 Typefully API Tests

| Test ID | Description | Method | Expected |
|---------|-------------|--------|----------|
| INT-T-001 | Get social sets | GET /api/schedule-post | 200, accounts list |
| INT-T-002 | Create draft (LinkedIn) | POST /api/schedule-post | 200, draft ID returned |
| INT-T-003 | Create draft (Twitter) | POST /api/schedule-post | 200, draft ID returned |
| INT-T-004 | Schedule with publish_at | POST with time | 200, scheduled time confirmed |
| INT-T-005 | Error - invalid token | POST with bad token | 401, clear error |
| INT-T-006 | Error - missing draft | Schedule empty content | 400, validation error |

#### 16.1.3 Google Sheets API Tests

| Test ID | Description | Method | Expected |
|---------|-------------|--------|----------|
| INT-S-001 | Read content calendar | GET /api/content | 200, array of content |
| INT-S-002 | Add content item | POST /api/content | 200, item added |
| INT-S-003 | Update content item | PUT /api/content | 200, item updated |
| INT-S-004 | Delete content item | DELETE /api/content | 200, item removed |
| INT-S-005 | Read pillars | GET /api/pillars | 200, array of pillars |
| INT-S-006 | CRUD pillars | POST/PUT/DELETE | All operations work |
| INT-S-007 | Error - quota exceeded | Flood with requests | 429, graceful handling |

### 16.2 End-to-End Test Flows

#### 16.2.1 Complete Content Lifecycle

```
Test: E2E-001 - Full Content Lifecycle

Steps:
1. Create a new pillar "Test Pillar"
   → Verify: Pillar appears in list

2. Assign pillar to Monday
   → Verify: Schedule shows assignment

3. Generate topics for 1 day (Monday)
   → Verify: 3 topics generated for Monday

4. Select 1 topic
   → Verify: Topic in Content with status "selected"

5. Generate LinkedIn content
   → Verify: LinkedIn draft populated, status "draft"

6. Edit content (add a word)
   → Verify: Edit saved and reflected

7. Mark as ready
   → Verify: Status changes to "ready"

8. Schedule to Typefully
   → Verify: Status "scheduled", Typefully ID saved

9. Verify in calendar
   → Verify: Item shows in correct date with "scheduled" badge

10. Delete the item
    → Verify: Item removed from all views

Cleanup: Delete test pillar
```

#### 16.2.2 Bulk Operations Flow

```
Test: E2E-002 - Bulk Topic and Content Generation

Steps:
1. Configure 3 pillars (P1, P2, P3)
2. Assign pillars to Mon/Wed/Fri
3. Generate topics for 1 week (5 days, exclude weekends)
   → Verify: 15 topics (3 per day × 5 days)

4. Select 5 topics (1 per day)
   → Verify: 5 items in Content

5. Select all 5, generate content for both platforms
   → Verify: All 5 have LinkedIn and Twitter drafts

6. Mark all as ready
   → Verify: All status = "ready"

7. Bulk schedule (each to its content date at 10:00 AM)
   → Verify: All scheduled, calendar shows all 5

Cleanup: Delete all test content and pillars
```

#### 16.2.3 Error Recovery Flow

```
Test: E2E-003 - Error Recovery

Steps:
1. Generate topics with valid setup
2. Disconnect network mid-generation
   → Verify: Error shown, partial results saved

3. Reconnect and retry
   → Verify: Remaining topics generated

4. Try to schedule with invalid Typefully key
   → Verify: Error message, item stays "ready"

5. Fix key in Settings, retry schedule
   → Verify: Now schedules successfully
```

### 16.3 Performance Tests

| Test ID | Scenario | Target | Pass Criteria |
|---------|----------|--------|---------------|
| PERF-001 | Dashboard load | < 2s | LCP < 2s |
| PERF-002 | Content page with 100 items | < 3s | List renders < 3s |
| PERF-003 | Calendar with 50 items | < 2s | No visible lag |
| PERF-004 | Topic generation (7 days) | < 30s | Complete < 30s |
| PERF-005 | Content generation (5 items) | < 60s | Complete < 60s |
| PERF-006 | Schedule to Typefully | < 5s | Response < 5s |

### 16.4 Regression Test Suite

| Priority | Area | Tests | Frequency |
|----------|------|-------|-----------|
| P0 | Authentication | 4 tests | Every build |
| P0 | Content CRUD | 8 tests | Every build |
| P0 | Scheduling | 6 tests | Every build |
| P1 | Topic generation | 7 tests | Daily |
| P1 | Content generation | 8 tests | Daily |
| P1 | Calendar views | 6 tests | Daily |
| P2 | UI edge cases | 7 tests | Weekly |
| P2 | Performance | 6 tests | Weekly |

### 16.5 Test Data Requirements

| Data Type | Quantity | Notes |
|-----------|----------|-------|
| Test Pillars | 5 | Cover all day assignments |
| Test Topics | 50 | Various status combinations |
| Test Content | 30 | Various stages of lifecycle |
| Test Users (Phase 2) | 10 | Different permission levels |

### 16.6 Test Environment

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       TEST ENVIRONMENT SETUP                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  Local Development                                                            │
│  └─→ npm run dev (http://localhost:3000)                                    │
│                                                                               │
│  Test Environment                                                             │
│  └─→ Docker container with test Google Sheet                               │
│  └─→ Separate Typefully account for testing                                │
│  └─→ Claude API with usage monitoring                                       │
│                                                                               │
│  Mock Services (for unit tests)                                              │
│  └─→ Mock Claude API responses                                              │
│  └─→ Mock Typefully API responses                                           │
│  └─→ In-memory Sheets data                                                  │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 16.7 Cross-Browser Testing

| Browser | Version | Priority | Notes |
|---------|---------|----------|-------|
| Chrome | Latest, Latest-1 | P0 | Primary browser |
| Firefox | Latest | P1 | Secondary |
| Safari | Latest (macOS/iOS) | P1 | Important for Mac users |
| Edge | Latest | P2 | Windows users |
| Mobile Safari | iOS 15+ | P1 | Mobile review use case |
| Chrome Mobile | Android 10+ | P2 | Mobile review use case |

**Browser-Specific Tests:**
| ID | Test | Browsers | Expected |
|----|------|----------|----------|
| BRW-001 | Page rendering | All | No layout breaks |
| BRW-002 | JavaScript functionality | All | All features work |
| BRW-003 | CSS animations | All | Smooth transitions |
| BRW-004 | LocalStorage | All | Data persists |
| BRW-005 | Date picker | All | Native/fallback works |
| BRW-006 | Copy to clipboard | All | Works or shows fallback |

### 16.8 Responsive & Device Testing

| Breakpoint | Width | Device Type | Priority |
|------------|-------|-------------|----------|
| Mobile S | 320px | iPhone SE | P2 |
| Mobile M | 375px | iPhone 12/13 | P1 |
| Mobile L | 425px | Large phones | P1 |
| Tablet | 768px | iPad | P1 |
| Laptop | 1024px | Small laptop | P0 |
| Desktop | 1440px | Standard desktop | P0 |
| 4K | 2560px | Large monitor | P2 |

**Responsive Tests:**
| ID | Test | Expected |
|----|------|----------|
| RES-001 | Navigation collapses on mobile | Hamburger menu appears |
| RES-002 | Calendar view on mobile | Switches to compact/list view |
| RES-003 | Content editor on tablet | Full functionality |
| RES-004 | Touch interactions | All buttons tappable (44px min) |
| RES-005 | Text readability | No horizontal scroll |
| RES-006 | Modal dialogs | Full-screen on mobile |
| RES-007 | Table views | Horizontal scroll or stack |

### 16.9 Accessibility Testing (WCAG 2.1 AA)

| Category | Requirement | Test Method |
|----------|-------------|-------------|
| **Perceivable** | | |
| Color contrast | 4.5:1 minimum for text | Lighthouse, axe |
| Alt text | Images have descriptions | Manual + axe |
| Focus visible | Keyboard focus indicator | Manual |
| **Operable** | | |
| Keyboard navigation | All features keyboard accessible | Tab through app |
| No keyboard traps | Can escape all modals | Manual |
| Skip links | Skip to main content | Manual |
| **Understandable** | | |
| Form labels | All inputs labeled | axe audit |
| Error messages | Clear, specific errors | Manual |
| Consistent navigation | Same nav across pages | Manual |
| **Robust** | | |
| Valid HTML | No parsing errors | W3C validator |
| ARIA usage | Correct ARIA roles | axe audit |

**Accessibility Tests:**
| ID | Test | Tool | Expected |
|----|------|------|----------|
| A11Y-001 | Lighthouse accessibility score | Lighthouse | >90 |
| A11Y-002 | Screen reader navigation | VoiceOver/NVDA | All content readable |
| A11Y-003 | Keyboard-only usage | Manual | Complete workflow possible |
| A11Y-004 | Color blind modes | Sim Daltonism | UI usable |
| A11Y-005 | 200% zoom | Browser zoom | No content loss |
| A11Y-006 | Reduced motion | prefers-reduced-motion | Animations disabled |

### 16.10 Security Testing

| Category | Tests | Priority |
|----------|-------|----------|
| **Authentication** | | |
| API key exposure | Keys not in client bundle | P0 |
| Environment variables | .env not in git | P0 |
| Session security | HttpOnly cookies (Phase 2) | P1 |
| **Input Validation** | | |
| XSS prevention | Sanitize all user input | P0 |
| SQL/NoSQL injection | Parameterized queries | P0 |
| Content injection | Escape markdown rendering | P0 |
| **API Security** | | |
| Rate limiting | Prevent abuse | P1 |
| CORS configuration | Restrict origins | P1 |
| Request validation | Validate all payloads | P0 |
| **Data Protection** | | |
| HTTPS only | No HTTP in production | P0 |
| Sensitive data logging | No API keys in logs | P0 |
| Error messages | No stack traces to client | P1 |

**Security Tests:**
| ID | Test | Method | Expected |
|----|------|--------|----------|
| SEC-001 | API key in client JS | Browser DevTools | Not found |
| SEC-002 | XSS in content editor | Inject `<script>` tag | Escaped/blocked |
| SEC-003 | HTTPS redirect | Access HTTP URL | Redirects to HTTPS |
| SEC-004 | Error page info leak | Trigger 500 error | Generic message |
| SEC-005 | Rate limit abuse | 100 rapid requests | 429 after threshold |
| SEC-006 | CORS bypass | Cross-origin request | Blocked |

### 16.11 Third-Party Service Resilience

| Service | Failure Scenario | Expected Behavior |
|---------|------------------|-------------------|
| **Claude API** | | |
| API down | Service unavailable | Show error, allow manual content |
| Slow response | >30s response time | Timeout with retry option |
| Rate limited | 429 response | Queue requests, show countdown |
| Invalid response | Malformed JSON | Error handling, don't crash |
| **Typefully API** | | |
| API down | Service unavailable | Save locally, retry later |
| Account disconnected | 401 response | Prompt to re-authenticate |
| Scheduling failed | Post rejected | Show error, keep status "ready" |
| **Google Sheets** | | |
| Quota exceeded | 429 response | Cache data, queue writes |
| Sheet deleted | 404 response | Error banner, recovery instructions |
| Permission revoked | 403 response | Re-auth prompt |
| **Network** | | |
| Offline | No connection | Offline indicator, local queue |
| Intermittent | Flaky connection | Auto-retry with backoff |

### 16.12 Internationalization & Localization

| Aspect | MVP Scope | Phase 2 |
|--------|-----------|---------|
| **Date/Time** | | |
| Timezone support | IST default, configurable | Full TZ database |
| Date format | YYYY-MM-DD (ISO) | Locale-aware |
| Time format | 24-hour | 12/24 option |
| **Content** | | |
| UI language | English only | Multi-language |
| RTL support | Not supported | Arabic, Hebrew |
| Unicode content | Full support | Full support |
| **Numbers** | | |
| Number format | Standard | Locale-aware |
| Currency | Not applicable | If pricing added |

**i18n Tests:**
| ID | Test | Expected |
|----|------|----------|
| I18N-001 | Schedule in IST timezone | Correct time in Typefully |
| I18N-002 | Content with emojis | Render correctly |
| I18N-003 | Content with special chars | No encoding issues |
| I18N-004 | Long content in other languages | Word wrap works |
| I18N-005 | Date across DST boundary | Correct scheduling |

### 16.13 Data Privacy & Compliance

| Requirement | Implementation | Priority |
|-------------|----------------|----------|
| **Data Ownership** | | |
| User data export | JSON export in Settings | P1 |
| Data deletion | Clear all user data | P1 |
| Data portability | Export in standard format | P2 |
| **Privacy** | | |
| No tracking (MVP) | No analytics scripts | P0 |
| Cookie consent (Phase 2) | Banner for EU users | P1 |
| Privacy policy | Document on site | P1 |
| **Third-Party Data** | | |
| API data handling | Don't store beyond session | P0 |
| Logging policy | No PII in logs | P0 |

### 16.14 Backup & Disaster Recovery

| Scenario | Recovery Method | RTO | RPO |
|----------|-----------------|-----|-----|
| Google Sheet corrupted | Version history restore | 1 hour | 0 (Sheets auto-saves) |
| Accidental deletion | Trash recovery (30 days) | 15 min | 0 |
| API key compromised | Revoke and regenerate | 5 min | N/A |
| Docker container crash | Restart container | 2 min | 0 |
| Server failure | Redeploy from image | 30 min | 0 |

**Backup Tests:**
| ID | Test | Expected |
|----|------|----------|
| BAK-001 | Export all data | JSON file downloads |
| BAK-002 | Sheet version history | Can restore previous state |
| BAK-003 | Docker restart | App recovers state |
| BAK-004 | Re-import data | Data loads correctly |

### 16.15 Monitoring & Alerting (Production)

| Metric | Tool | Alert Threshold |
|--------|------|-----------------|
| **Uptime** | | |
| App availability | UptimeRobot (free) | Down > 1 min |
| API endpoint health | Health check endpoint | Unhealthy > 30s |
| **Errors** | | |
| Error rate | Console logs / Sentry | >5 errors/hour |
| API failures | Response logging | >3 failures/min |
| **Performance** | | |
| Response time | Built-in timing | P95 > 2s |
| Generation time | Claude response time | >60s |
| **Usage** | | |
| API call volume | Counter in app | Approaching limits |
| Sheet quota | Google dashboard | >80% used |

### 16.16 Usability Testing Checklist

| Test | Method | Participants | When |
|------|--------|--------------|------|
| First-time setup | Think-aloud | 3 users | Before launch |
| Topic generation | Task completion | 3 users | Before launch |
| Content workflow | End-to-end task | 3 users | Before launch |
| Mobile review | Device testing | 2 users | Before launch |
| Expert review | Heuristic evaluation | 1 UX expert | Before launch |

**Usability Metrics:**
| Metric | Target | Measurement |
|--------|--------|-------------|
| Task success rate | >90% | Can complete core tasks |
| Time to first content | <10 min | From signup to first draft |
| Error recovery | 100% | Can recover from any error |
| Learnability | <5 min | Understand main features |
| Satisfaction (SUS) | >70 | System Usability Scale |

### 16.17 Documentation & Help

| Document | Audience | Priority | Status |
|----------|----------|----------|--------|
| README | Developers | P0 | Done |
| Setup Guide | Self-hosters | P0 | Needed |
| User Guide | End users | P1 | Needed |
| API Reference | Developers (Phase 2) | P2 | Future |
| FAQ | All | P1 | Needed |
| Troubleshooting | All | P1 | Needed |
| Video Tutorials | End users | P2 | Future |

### 16.18 Onboarding & Empty States

| Screen | Empty State | CTA |
|--------|-------------|-----|
| Dashboard (new user) | Welcome message | "Set up your first pillar" |
| Pillars (empty) | Explanation of pillars | "Add your first pillar" |
| Topics (empty) | No topics yet | "Generate topics" |
| Content (empty) | No content yet | "Start with topics" |
| Calendar (empty) | Nothing scheduled | "Create your first content" |

**Onboarding Flow:**
```
1. Welcome → Brief product intro
2. API Setup → Enter keys (with help links)
3. Voice → Configure writing style
4. First Pillar → Create with template
5. First Topic → Auto-generate as demo
6. Dashboard → Highlight key actions
```

---

## 17. Future Enhancements (Phase 2+)

### 17.1 Phase 2 — Public Launch

| Feature | Description | Priority |
|---------|-------------|----------|
| User Authentication | Supabase Auth (Google, GitHub) | P0 |
| Multi-User | Multiple accounts, user isolation | P0 |
| Stripe Payments | Subscription billing | P0 |
| PostgreSQL Migration | Move from Sheets to Supabase | P0 |
| Voice Learning | Train AI on user's past posts | P1 |
| Analytics Dashboard | Post performance metrics | P1 |

### 17.2 Phase 3 — Growth

| Feature | Description | Priority |
|---------|-------------|----------|
| Team Collaboration | Invite team members, roles | P1 |
| Multi-Account | Manage multiple brands | P1 |
| Content Repurposing | Blog → Social, Video → Posts | P1 |
| Direct Publishing | Publish without Typefully | P2 |
| Mobile App | React Native / Flutter | P2 |
| API for Integrations | Public API for power users | P3 |

### 17.3 Phase 4 — Expansion

| Feature | Description | Priority |
|---------|-------------|----------|
| More Platforms | Threads, Bluesky, Mastodon | P2 |
| AI Image Generation | Auto-generate post images | P2 |
| Competitor Analysis | Track competitors' content | P3 |
| Viral Post Prediction | AI predicts post performance | P3 |
| White Label | Agencies can rebrand | P3 |

---

## 18. Success Metrics

### 18.1 MVP Success Criteria

| Metric | Target |
|--------|--------|
| Personal Usage | Use daily for 30 days |
| Content Generated | 50+ posts created |
| Time Saved | < 15 min/week on content |
| Bugs | < 5 critical bugs |

### 18.2 Public Launch Metrics

| Metric | Target |
|--------|--------|
| Signups | 100 users in first month |
| Activation | 50% create first content |
| Retention | 30% weekly active users |
| NPS | > 40 |
| MRR | $500 in 3 months |

---

## 19. Open Questions

| # | Question | Status | Decision |
|---|----------|--------|----------|
| 1 | Product name? | Open | TBD |
| 2 | Free tier limits for public launch? | Open | TBD |
| 3 | Pricing tiers? | Open | TBD |
| 4 | Direct LinkedIn/Twitter posting vs Typefully-only? | Open | TBD |
| 5 | Support Threads/Bluesky in MVP? | Decided | No, Phase 2 |

---

## 20. Changelog

| Version | Date | Changes |
|---------|------|---------|
| 2.4 | 2026-01-16 | Added feature-based phase planning, pricing strategy, AI Recommendations as key differentiator, backend vs UI naming convention (pillar→theme) |
| 2.3 | 2026-01-16 | Expanded personas to include Personal Brand Builder (mass market), added persona-based onboarding paths, terminology recommendations (Pillars→Themes), experience differences by persona |
| 2.2 | 2026-01-16 | Added user registration, login, password reset, session management, account settings, team management flows, and public sharing feature |
| 2.1 | 2026-01-16 | Added browser testing, responsive testing, accessibility, security, resilience, i18n, privacy, backup, monitoring, usability, documentation, onboarding |
| 2.0 | 2026-01-16 | Added detailed personas, user flows, analytics specs, test scenarios, configuration options, integration testing plan |
| 1.0 | 2026-01-14 | Initial draft with full requirements and MVP scope |

---

## Appendix A: Build-in-Public Templates

### A.1 Launch Announcement
```
🚀 Just launched [PRODUCT_NAME]!

[ONE_LINE_DESCRIPTION]

After [X] weeks of building, it's finally live.

Here's what it does:
→ [FEATURE_1]
→ [FEATURE_2]
→ [FEATURE_3]

Try it free: [LINK]

Would love your feedback! 🙏

#buildinpublic #launch #[NICHE]
```

### A.2 Milestone Post
```
🎉 [PRODUCT_NAME] just hit [MILESTONE]!

[X] [users/customers/downloads] in [Y] days.

What worked:
→ [TACTIC_1]
→ [TACTIC_2]

What didn't:
→ [FAILED_TACTIC]

Next goal: [NEXT_MILESTONE]

Thanks to everyone who believed early 🙏

#buildinpublic #milestone
```

### A.3 Weekly Update
```
Week [X] of building [PRODUCT_NAME]:

✅ Shipped:
- [FEATURE_1]
- [FEATURE_2]

📊 Numbers:
- [METRIC_1]
- [METRIC_2]

🎯 Next week:
- [GOAL_1]
- [GOAL_2]

Biggest learning: [LEARNING]

#buildinpublic #weeklyupdate
```

### A.4 Failure/Learning Post
```
I messed up.

[WHAT_HAPPENED]

The impact: [IMPACT]

What I learned:
1. [LESSON_1]
2. [LESSON_2]
3. [LESSON_3]

How I'm fixing it: [SOLUTION]

Sharing because someone else might avoid this mistake.

#buildinpublic #failure #learning
```

### A.5 MRR Update
```
📈 [PRODUCT_NAME] MRR Update:

$[PREVIOUS] → $[CURRENT] (+[PERCENT]%)

What moved the needle:
→ [FACTOR_1]
→ [FACTOR_2]

Challenges:
→ [CHALLENGE]

Goal for next month: $[TARGET]

Full transparency in the replies 👇

#buildinpublic #mrr #revenue
```

---

*End of Document*
