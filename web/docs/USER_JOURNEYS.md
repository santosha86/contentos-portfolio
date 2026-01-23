# User Journeys - SM Automation (ContentOS)

> **Objective:** This document maps all user journeys from start to end, covering happy paths, edge cases, and error scenarios. It serves as a reference for implementation and testing.

**Last Updated:** 2026-01-17
**Version:** 2.0 (Phase 2)

---

## Table of Contents

1. [Journey Overview](#1-journey-overview)
2. [Authentication Journeys](#2-authentication-journeys)
3. [Onboarding Journeys](#3-onboarding-journeys)
4. [Content Journeys](#4-content-journeys)
5. [Analytics Journeys](#5-analytics-journeys)
6. [Settings Journeys](#6-settings-journeys)
7. [Error Scenarios](#7-error-scenarios)

---

## 1. Journey Overview

### 1.1 High-Level User Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         COMPLETE USER JOURNEY MAP                                │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌─────────┐     ┌─────────┐     ┌─────────────────────────────────────────┐   │
│  │  VISIT  │────▶│ REGISTER│────▶│              ONBOARDING                  │   │
│  │  SITE   │     │         │     │  Profile → Persona → Themes → Context   │   │
│  └─────────┘     └─────────┘     │  → Schedule → Voice → Complete          │   │
│       │                          └──────────────────┬──────────────────────┘   │
│       │                                             │                           │
│       │          ┌─────────┐                        ▼                           │
│       └─────────▶│  LOGIN  │───────────────▶ ┌───────────┐                     │
│                  └─────────┘                 │ DASHBOARD │                     │
│                       ▲                      └─────┬─────┘                     │
│                       │                            │                           │
│                       │         ┌──────────────────┼──────────────────┐       │
│                       │         ▼                  ▼                  ▼       │
│                       │   ┌──────────┐      ┌──────────┐      ┌──────────┐   │
│                       │   │  TOPICS  │      │ CONTENT  │      │ CALENDAR │   │
│                       │   │ Generate │      │ Generate │      │   View   │   │
│                       │   └──────────┘      └──────────┘      └──────────┘   │
│                       │         │                  │                  │       │
│                       │         ▼                  ▼                  ▼       │
│                       │   ┌──────────┐      ┌──────────┐      ┌──────────┐   │
│                       │   │  SELECT  │      │   EDIT   │      │ SCHEDULE │   │
│                       │   │  Topics  │      │  Drafts  │      │  Posts   │   │
│                       │   └──────────┘      └──────────┘      └──────────┘   │
│                       │                            │                           │
│                       │                            ▼                           │
│                       │                     ┌──────────┐                       │
│                       │                     │ PUBLISH  │                       │
│                       │                     │ Typefully│                       │
│                       │                     └──────────┘                       │
│                       │                            │                           │
│                  ┌────┴────┐                       ▼                           │
│                  │ LOGOUT  │◀───────────── ┌──────────┐                       │
│                  └─────────┘               │ ANALYTICS│                       │
│                                            └──────────┘                       │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Persona-Specific Paths

| Step | Priya (Personal Brand) | Alex (Indie Hacker) | Maya (Solo Founder) |
|------|------------------------|---------------------|---------------------|
| Platform Priority | LinkedIn | Twitter | LinkedIn |
| Default Themes | Career, Skills, Industry, Opinions | BIP, Technical, Product, Lessons | Thought Leadership, Trends, Problem-Solving |
| Onboarding Tone | Guided, explains concepts | Quick, minimal handholding | Moderate guidance |
| Terminology | Themes, Opening Lines | Pillars, Hooks | Themes, Thought Pieces |
| Templates Shown | Career wins, Industry insights | Launch, Milestone, MRR, Failure | Leadership, Framework |

---

## 2. Authentication Journeys

### 2.1 Registration Journey

**Trigger:** User visits `/register`

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  REGISTRATION JOURNEY                                                            │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: /register                                                               │
│                                                                                  │
│  ┌────────────────────────────────────────────────────────────────────┐        │
│  │  REGISTRATION FORM                                                  │        │
│  │  ┌─────────────────────────────────────────────────────────────┐  │        │
│  │  │  Name:     [_______________________]                         │  │        │
│  │  │  Email:    [_______________________]                         │  │        │
│  │  │  Password: [_______________________]                         │  │        │
│  │  │  Confirm:  [_______________________]                         │  │        │
│  │  │                                                               │  │        │
│  │  │  [  Create Account  ]                                        │  │        │
│  │  │                                                               │  │        │
│  │  │  Already have an account? [Login]                            │  │        │
│  │  └─────────────────────────────────────────────────────────────┘  │        │
│  └────────────────────────────────────────────────────────────────────┘        │
│                                                                                  │
│  VALIDATION:                                                                    │
│  ├─ Name: Required, 2-100 characters                                           │
│  ├─ Email: Required, valid format, not already registered                      │
│  ├─ Password: Required, min 8 chars, at least 1 number                         │
│  └─ Confirm: Must match password                                               │
│                                                                                  │
│  ON SUCCESS:                                                                    │
│  ├─ Create user record (status: active, onboarding: pending)                  │
│  ├─ Create session                                                             │
│  ├─ Set session cookie                                                         │
│  └─ Redirect to /onboarding/profile                                           │
│                                                                                  │
│  ON ERROR:                                                                      │
│  ├─ Email exists → "An account with this email already exists"                │
│  ├─ Weak password → "Password must be at least 8 characters with 1 number"   │
│  └─ Server error → "Something went wrong. Please try again."                  │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**API Calls:**
1. `POST /api/auth/register` - Create account
2. Session cookie set automatically

**Database Changes:**
1. INSERT into `Config_Users`
2. INSERT into `Config_Sessions`

---

### 2.2 Login Journey

**Trigger:** User visits `/login`

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  LOGIN JOURNEY                                                                   │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: /login                                                                  │
│                                                                                  │
│  ┌────────────────────────────────────────────────────────────────────┐        │
│  │  LOGIN FORM                                                         │        │
│  │  ┌─────────────────────────────────────────────────────────────┐  │        │
│  │  │  Email:    [_______________________]                         │  │        │
│  │  │  Password: [_______________________]                         │  │        │
│  │  │                                                               │  │        │
│  │  │  [  Sign In  ]                                               │  │        │
│  │  │                                                               │  │        │
│  │  │  [Forgot password?]                                          │  │        │
│  │  │  Don't have an account? [Register]                           │  │        │
│  │  └─────────────────────────────────────────────────────────────┘  │        │
│  └────────────────────────────────────────────────────────────────────┘        │
│                                                                                  │
│  ON SUCCESS:                                                                    │
│  ├─ Verify credentials                                                         │
│  ├─ Create new session                                                         │
│  ├─ Update last_login_at                                                       │
│  ├─ Check onboarding_completed:                                                │
│  │   ├─ TRUE → Redirect to /dashboard                                         │
│  │   └─ FALSE → Redirect to /onboarding/{current_step}                        │
│  └─ Set session cookie                                                         │
│                                                                                  │
│  ON ERROR:                                                                      │
│  ├─ User not found → "Invalid email or password"                              │
│  ├─ Wrong password → "Invalid email or password" (same message for security) │
│  ├─ Account inactive → "Your account has been deactivated"                    │
│  └─ Server error → "Something went wrong. Please try again."                  │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**API Calls:**
1. `POST /api/auth/login` - Verify & create session

**Database Changes:**
1. INSERT into `Config_Sessions`
2. UPDATE `Config_Users.last_login_at`

---

### 2.3 Logout Journey

**Trigger:** User clicks "Logout"

```
ON LOGOUT:
├─ Call POST /api/auth/logout
├─ Invalidate session (is_valid = FALSE)
├─ Clear session cookie
└─ Redirect to /login
```

---

### 2.4 Password Reset Journey (Basic)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  PASSWORD RESET JOURNEY                                                          │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  STEP 1: Request Reset                                                          │
│  ├─ User enters email on /forgot-password                                      │
│  ├─ System generates reset token (expires in 1 hour)                           │
│  ├─ Store token_hash in Config_Users.reset_token                               │
│  └─ Send email with reset link (or show token for Phase 2 testing)            │
│                                                                                  │
│  STEP 2: Reset Password                                                         │
│  ├─ User clicks link /reset-password?token=xxx                                 │
│  ├─ System validates token (exists, not expired)                               │
│  ├─ User enters new password                                                    │
│  ├─ System updates password_hash                                               │
│  ├─ Clear reset_token                                                          │
│  ├─ Invalidate all existing sessions                                           │
│  └─ Redirect to /login with success message                                    │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

### 2.5 Session Management

**Session Lifecycle:**
```
CREATE (Login/Register)
    ↓
ACTIVE (Valid, not expired)
    ↓
    ├─→ UPDATE last_active_at (on each request)
    │
    ├─→ EXPIRE (expires_at < now)
    │       └─→ Force re-login
    │
    └─→ INVALIDATE (logout, password change)
            └─→ is_valid = FALSE
```

**Session Validation (Every Protected Request):**
```
1. Extract token from cookie/header
2. Hash token and lookup in Config_Sessions
3. Check: is_valid = TRUE AND expires_at > now
4. If valid: Update last_active_at, attach user to request
5. If invalid: Return 401, redirect to /login
```

---

## 3. Onboarding Journeys

### 3.1 Complete Onboarding Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         ONBOARDING JOURNEY                                       │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  Progress: [●───────────────────────────────────────────────────────────────]  │
│            Profile  Persona  Themes  Context  Schedule  Voice  Complete        │
│                                                                                  │
│  Step 1: PROFILE (/onboarding/profile)                                         │
│  ┌────────────────────────────────────────────────────────────────────┐        │
│  │  Tell us about yourself                                             │        │
│  │                                                                      │        │
│  │  What's your profession/role? *                                     │        │
│  │  [Software Engineer              ▼]                                 │        │
│  │                                                                      │        │
│  │  What industry are you in? *                                        │        │
│  │  [SaaS / Technology              ▼]                                 │        │
│  │                                                                      │        │
│  │  Years of experience *                                              │        │
│  │  [8                               ]                                 │        │
│  │                                                                      │        │
│  │  What are you building? (optional)                                  │        │
│  │  [ContentOS - AI content automation tool    ]                       │        │
│  │                                                                      │        │
│  │  Who do you want to reach? *                                        │        │
│  │  [Founders, indie hackers, and developers   ]                       │        │
│  │                                                                      │        │
│  │  Short bio (helps AI understand your voice)                         │        │
│  │  [I'm a founder building AI tools for creators...]                  │        │
│  │                                                                      │        │
│  │                                         [Continue →]                │        │
│  └────────────────────────────────────────────────────────────────────┘        │
│                                                                                  │
│  → Saves to: Config_UserProfiles                                               │
│  → Updates: Config_Users.onboarding_step = 'profile'                           │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Step 2: PERSONA (/onboarding/persona)                                          │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  What's your primary goal?                                                      │
│                                                                                  │
│  Based on your profile, we recommend: [Indie Hacker] ⭐                        │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ○  Build my personal brand                                          │       │
│  │      Perfect for professionals who want to establish expertise       │       │
│  │      and grow their career through content.                          │       │
│  │      → LinkedIn focused, career themes                               │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ●  Share my building journey                              ⭐ Recommended  │
│  │      Perfect for founders and makers who want to build in public,   │       │
│  │      share learnings, and connect with other builders.              │       │
│  │      → Twitter focused, build-in-public themes                      │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ○  Establish thought leadership                                     │       │
│  │      Perfect for founders and executives who want to share          │       │
│  │      industry insights and attract business opportunities.          │       │
│  │      → LinkedIn focused, leadership themes                          │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  [← Back]                                              [Continue →]            │
│                                                                                  │
│  → Saves to: Config_Users.persona                                              │
│  → Updates: Config_Users.onboarding_step = 'persona'                           │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Step 3: THEMES (/onboarding/themes)                                            │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  Select your content themes (3-5 recommended)                                   │
│                                                                                  │
│  Based on "Indie Hacker" path, we recommend:                                   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ☑  Build in Public                                    ⭐ Recommended │       │
│  │      Share your journey - wins, losses, metrics, learnings          │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ☑  Technical Insights                                 ⭐ Recommended │       │
│  │      Share what you're learning technically - code, architecture    │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ☑  Product Updates                                    ⭐ Recommended │       │
│  │      Share feature launches, roadmap updates, user feedback        │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ☑  Lessons & Failures                                 ⭐ Recommended │       │
│  │      Share mistakes, pivots, what you'd do differently             │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  ☐  Industry Takes                                     Optional      │       │
│  │      Hot takes, trends, predictions in your industry               │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  [+ Add custom theme]                                                          │
│                                                                                  │
│  [← Back]                                              [Continue →]            │
│                                                                                  │
│  → Creates: Config_Pillars rows for each selected theme                       │
│  → Updates: Config_Users.onboarding_step = 'themes'                           │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Step 4: THEME CONTEXT (/onboarding/context)                                    │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  Help AI create better content for each theme                                   │
│                                                                                  │
│  Theme 1 of 4: Build in Public                                                 │
│  ┌────────────────────────────────────────────────────────────────────┐        │
│  │                                                                      │        │
│  │  What's your product name? *                                        │        │
│  │  [ContentOS                        ]                                │        │
│  │                                                                      │        │
│  │  What type of product is it?                                        │        │
│  │  [AI-powered content automation SaaS]                               │        │
│  │                                                                      │        │
│  │  Current stage? *                                                   │        │
│  │  [○ Idea  ○ Building  ● MVP  ○ Launched  ○ Scaling]                │        │
│  │                                                                      │        │
│  │  Key metrics you track/share?                                       │        │
│  │  [☑ Users  ☑ MRR  ☐ ARR  ☑ Features shipped  ☐ Other]             │        │
│  │                                                                      │        │
│  │  Recent milestone or update?                                        │        │
│  │  [Launched MVP, got first 10 users]                                │        │
│  │                                                                      │        │
│  └────────────────────────────────────────────────────────────────────┘        │
│                                                                                  │
│  [← Back]    [Skip this theme]                         [Next Theme →]          │
│                                                                                  │
│  → Saves to: Config_ThemeContext (multiple rows per theme)                    │
│  → After last theme: Updates Config_Users.onboarding_step = 'context'         │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Step 5: SCHEDULE (/onboarding/schedule)                                        │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  Set your weekly posting schedule                                               │
│                                                                                  │
│  AI-suggested schedule based on your themes:                                   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐       │
│  │  Day        │ Theme                    │ Why                        │       │
│  │─────────────│──────────────────────────│────────────────────────────│       │
│  │  Monday     │ [Build in Public    ▼]  │ Start week with momentum   │       │
│  │  Tuesday    │ [Technical Insights ▼]  │ Deep content mid-week      │       │
│  │  Wednesday  │ [Product Updates    ▼]  │ Share what you shipped     │       │
│  │  Thursday   │ [Lessons & Failures ▼]  │ Reflection day             │       │
│  │  Friday     │ [Build in Public    ▼]  │ Week recap                 │       │
│  │  Saturday   │ [Skip               ▼]  │ Optional                   │       │
│  │  Sunday     │ [Skip               ▼]  │ Optional                   │       │
│  └─────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│  [← Back]                                              [Continue →]            │
│                                                                                  │
│  → Saves to: Config_Schedule                                                   │
│  → Updates: Config_Users.onboarding_step = 'schedule'                          │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Step 6: VOICE (/onboarding/voice)                                              │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  Configure your writing style                                                   │
│                                                                                  │
│  Based on "Indie Hacker" path, we suggest casual & authentic.                  │
│                                                                                  │
│  ┌────────────────────────────────────────────────────────────────────┐        │
│  │                                                                      │        │
│  │  Tone *                                                             │        │
│  │  [○ Professional  ● Casual  ○ Inspirational  ○ Witty]              │        │
│  │                                                                      │        │
│  │  Post length preference                                             │        │
│  │  [○ Concise  ● Standard  ○ Detailed]                               │        │
│  │                                                                      │        │
│  │  Emoji usage                                                        │        │
│  │  [○ None  ○ Minimal  ● Moderate]                                   │        │
│  │                                                                      │        │
│  │  Hashtags per post                                                  │        │
│  │  [○ None  ● 1-3  ○ 3-5]                                            │        │
│  │                                                                      │        │
│  │  Anything to avoid in your posts?                                   │        │
│  │  [Politics, controversial opinions                ]                 │        │
│  │                                                                      │        │
│  │  Signature phrases you use? (optional)                              │        │
│  │  [Ship fast, learn faster                         ]                 │        │
│  │                                                                      │        │
│  └────────────────────────────────────────────────────────────────────┘        │
│                                                                                  │
│  [← Back]                                              [Complete Setup →]      │
│                                                                                  │
│  → Saves to: Config_Voice                                                      │
│  → Updates: Config_Users.onboarding_step = 'voice'                             │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Step 7: COMPLETE (/onboarding/complete)                                        │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│                           🎉                                                    │
│                                                                                  │
│                  You're all set!                                               │
│                                                                                  │
│     Your content engine is ready. Here's what we set up:                       │
│                                                                                  │
│     ✓ 4 content themes configured                                              │
│     ✓ 5 posting days scheduled                                                 │
│     ✓ Casual, authentic voice style                                            │
│                                                                                  │
│     Ready to generate your first week of topics?                               │
│                                                                                  │
│     [Go to Dashboard]     [Generate Topics Now]                                │
│                                                                                  │
│  → Updates: Config_Users.onboarding_completed = TRUE                           │
│  → Updates: Config_Users.onboarding_step = 'completed'                         │
│  → Redirects to: /dashboard or /topics (based on button)                      │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Onboarding Resume Logic

**When user logs in with incomplete onboarding:**
```
IF onboarding_completed = FALSE:
    SWITCH onboarding_step:
        'pending' → /onboarding/profile
        'profile' → /onboarding/persona
        'persona' → /onboarding/themes
        'themes'  → /onboarding/context
        'context' → /onboarding/schedule
        'schedule'→ /onboarding/voice
        'voice'   → /onboarding/complete
```

---

## 4. Content Journeys

### 4.1 Topic Generation Journey

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  TOPIC GENERATION JOURNEY                                                        │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: /topics page, click "Generate Topics"                                  │
│                                                                                  │
│  Step 1: PRE-GENERATION CHECK                                                   │
│  ├─ Check existing topics in date range                                        │
│  ├─ Calculate start date (tomorrow or last topic date + 1)                     │
│  ├─ Enforce 3-week limit (max 21 days ahead)                                   │
│  └─ If limit reached → Show warning, prevent generation                        │
│                                                                                  │
│  Step 2: GATHER CONTEXT (automatic)                                            │
│  ├─ User profile (profession, industry, audience)                              │
│  ├─ Schedule (which pillars on which days)                                     │
│  ├─ For each pillar: Theme context (product, tech stack, etc.)                │
│  └─ Voice settings (tone, style)                                               │
│                                                                                  │
│  Step 3: AI GENERATION                                                          │
│  ├─ Build prompt with all context                                              │
│  ├─ Request: 7 days × 3 topics per day = 21 topics                            │
│  ├─ Each topic includes: title, hook, why_this_works                          │
│  └─ Show loading state with progress                                           │
│                                                                                  │
│  Step 4: SAVE & DISPLAY                                                         │
│  ├─ Save all topics to Content_Calendar (status: idea)                        │
│  ├─ Display topics grouped by day                                              │
│  └─ User can select/reject topics                                              │
│                                                                                  │
│  TOPIC CARD ACTIONS:                                                            │
│  ├─ [Select] → status = 'selected', proceed to content generation             │
│  ├─ [Reject] → status = 'archived' (or delete)                                │
│  ├─ [Edit] → Edit topic text inline                                           │
│  └─ [Regenerate] → Generate new topic for this slot                           │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Content Generation Journey

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  CONTENT GENERATION JOURNEY                                                      │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: Select topic → Click "Generate Content"                                │
│                                                                                  │
│  Step 1: GATHER CONTEXT (automatic)                                            │
│  ├─ Topic details (topic, hook, pillar)                                        │
│  ├─ User profile                                                                │
│  ├─ Theme context for this pillar                                              │
│  ├─ Voice settings                                                              │
│  └─ Platform preferences (LinkedIn, Twitter, or both)                          │
│                                                                                  │
│  Step 2: AI GENERATION                                                          │
│  ├─ Build platform-specific prompts                                            │
│  ├─ LinkedIn: 180-220 word post                                                │
│  ├─ Twitter: 5-tweet thread                                                    │
│  └─ Show loading state                                                          │
│                                                                                  │
│  Step 3: DISPLAY IN EDITOR                                                      │
│  ├─ Show LinkedIn draft with preview                                           │
│  ├─ Show Twitter thread with preview                                           │
│  ├─ User can edit both                                                         │
│  └─ Status updated to 'draft'                                                  │
│                                                                                  │
│  EDITOR ACTIONS:                                                                │
│  ├─ [Save Draft] → Save changes, stay on page                                 │
│  ├─ [Mark Ready] → status = 'ready', can schedule                             │
│  ├─ [Regenerate] → Generate new content (optional feedback)                   │
│  └─ [Delete] → Remove content, keep topic                                     │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 4.3 Scheduling & Publishing Journey

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  SCHEDULING & PUBLISHING JOURNEY                                                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: Content with status 'ready' → Click "Schedule"                         │
│                                                                                  │
│  Step 1: SELECT SCHEDULE OPTIONS                                                │
│  ├─ Select platform: LinkedIn / Twitter / Both                                 │
│  ├─ Select date (default: content's target date)                               │
│  ├─ Select time (default: 10:00 AM user timezone)                              │
│  └─ Preview content                                                             │
│                                                                                  │
│  Step 2: PUSH TO TYPEFULLY                                                      │
│  ├─ Create draft in Typefully via API                                          │
│  ├─ Set scheduled time                                                          │
│  ├─ Store Typefully draft ID                                                   │
│  └─ Update status = 'scheduled'                                                │
│                                                                                  │
│  Step 3: CONFIRMATION                                                           │
│  ├─ Show success message with scheduled time                                   │
│  ├─ Link to Typefully to view/edit                                            │
│  └─ Show in Calendar view                                                      │
│                                                                                  │
│  POST-PUBLISH (Typefully handles actual publishing):                           │
│  ├─ Typefully publishes at scheduled time                                      │
│  ├─ Our system can sync status via Typefully API (optional)                   │
│  └─ Update status = 'published' when confirmed                                │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 4.4 Calendar View Journey

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  CALENDAR VIEW JOURNEY                                                           │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: /calendar                                                               │
│                                                                                  │
│  VIEW OPTIONS:                                                                  │
│  ├─ [Calendar View] - Monthly grid with dots/previews                         │
│  └─ [List View] - Chronological list by week/month                            │
│                                                                                  │
│  FILTERS:                                                                       │
│  ├─ Status: All / Ideas / Selected / Drafts / Ready / Scheduled / Published  │
│  ├─ Theme: All / P1 / P2 / P3 / P4                                            │
│  └─ Platform: All / LinkedIn / Twitter                                        │
│                                                                                  │
│  CALENDAR INTERACTIONS:                                                         │
│  ├─ Click date → Open Day Detail Modal                                        │
│  ├─ See color-coded dots by status                                            │
│  ├─ Navigate months with arrows                                                │
│  └─ Today highlighted                                                           │
│                                                                                  │
│  DAY DETAIL MODAL:                                                              │
│  ├─ Show all content for that day                                             │
│  ├─ Quick actions: Select, Edit, Schedule, Delete                             │
│  ├─ Generate topics if empty                                                   │
│  └─ Generate content for selected topics                                       │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Analytics Journeys

### 5.1 Dashboard Analytics Journey

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  DASHBOARD ANALYTICS                                                             │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ENTRY: /dashboard (after login)                                               │
│                                                                                  │
│  METRICS DISPLAYED:                                                             │
│                                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  This Week   │  │  This Month  │  │    Total     │  │   Streak     │       │
│  │     5        │  │     18       │  │     156      │  │   12 days    │       │
│  │   posts      │  │    posts     │  │    posts     │  │   posting    │       │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘       │
│                                                                                  │
│  THEME DISTRIBUTION (pie chart):                                               │
│  ├─ Build in Public: 35%                                                       │
│  ├─ Technical: 25%                                                             │
│  ├─ Product Updates: 20%                                                       │
│  └─ Lessons: 20%                                                               │
│                                                                                  │
│  CONTENT PIPELINE (funnel):                                                    │
│  ├─ Ideas: 15                                                                  │
│  ├─ Selected: 7                                                                │
│  ├─ Drafts: 5                                                                  │
│  ├─ Ready: 3                                                                   │
│  └─ Scheduled: 10                                                              │
│                                                                                  │
│  UPCOMING QUEUE:                                                                │
│  ├─ Tomorrow 10:00 AM - "Week 12 building update" (LinkedIn)                  │
│  ├─ Jan 19 10:00 AM - "API optimization learnings" (Twitter)                  │
│  └─ Jan 20 10:00 AM - "New feature: Analytics" (Both)                         │
│                                                                                  │
│  RECENT ACTIVITY:                                                               │
│  ├─ Today 10:00 AM - Scheduled "AI automation tips"                           │
│  ├─ Today 9:30 AM - Generated 5 content drafts                                │
│  └─ Yesterday - Published "Build in public week 11"                           │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Persona-Specific Analytics

**Alex (Indie Hacker) sees:**
- Build-in-public posts this month
- Product updates shared
- Shipping streak (days with product updates)
- Technical content count

**Priya (Personal Brand) sees:**
- Career content performance
- Skills posts shared
- Industry insights count
- Professional streak

**Maya (Solo Founder) sees:**
- Thought leadership posts
- Framework/methodology shares
- Business content count

---

## 6. Settings Journeys

### 6.1 Profile Settings

```
/settings/profile
├─ View/edit profession, industry, goals
├─ Update target audience
├─ Change primary platform
└─ Update bio
```

### 6.2 Theme Settings

```
/settings/themes (or /pillars)
├─ View all themes
├─ Edit theme name/description
├─ Add new theme
├─ Delete theme (archive content first)
└─ Edit theme context (product_name, tech_stack, etc.)
```

### 6.3 Schedule Settings

```
/settings/schedule
├─ View weekly schedule matrix
├─ Change day → theme mapping
├─ Enable/disable posting days
└─ Set default posting time
```

### 6.4 Voice Settings

```
/settings/voice
├─ Change tone
├─ Update style preferences
├─ Modify emoji/hashtag settings
└─ Update avoid topics / signature phrases
```

### 6.5 Account Settings

```
/settings/account
├─ Change name
├─ Change email (requires verification)
├─ Change password
├─ View sessions (logout from other devices)
└─ Delete account (with confirmation)
```

---

## 7. Error Scenarios

### 7.1 Authentication Errors

| Scenario | User Sees | System Action |
|----------|-----------|---------------|
| Email already registered | "An account with this email already exists" | Link to login |
| Wrong password | "Invalid email or password" | Track failed attempts |
| Account inactive | "Your account has been deactivated" | Contact support link |
| Session expired | Redirect to /login | Clear cookie |
| Invalid session | Redirect to /login | Clear cookie |

### 7.2 API Errors

| Scenario | User Sees | System Action |
|----------|-----------|---------------|
| Claude API down | "AI service unavailable. Please try again." | Retry with backoff |
| Claude rate limit | "Too many requests. Please wait a moment." | Queue request |
| Typefully API error | "Scheduling failed. Please try again." | Show retry button |
| Google Sheets error | "Data service error. Please refresh." | Retry silently |

### 7.3 Validation Errors

| Scenario | User Sees | System Action |
|----------|-----------|---------------|
| Required field missing | "This field is required" | Highlight field |
| Email invalid format | "Please enter a valid email" | Prevent submit |
| Password too weak | "Password must be at least 8 characters with 1 number" | Show requirements |
| Topic limit reached | "You've reached the 3-week topic limit" | Explain limit |

### 7.4 Edge Cases

| Scenario | Handling |
|----------|----------|
| User closes browser mid-onboarding | Resume from last completed step |
| User has no themes selected | Prompt to complete onboarding |
| User has no scheduled content | Show empty state with CTA |
| Content date in past | Auto-archive or warn user |
| Duplicate login | New session, old session remains valid |

---

## 8. API Endpoint Summary

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/auth/register` | POST | Create account | No |
| `/api/auth/login` | POST | Login | No |
| `/api/auth/logout` | POST | Logout | Yes |
| `/api/auth/me` | GET | Get current user | Yes |
| `/api/auth/reset-password` | POST | Request reset | No |
| `/api/onboarding/profile` | POST | Save profile | Yes |
| `/api/onboarding/persona` | POST | Save persona | Yes |
| `/api/onboarding/themes` | POST | Save themes | Yes |
| `/api/onboarding/context` | POST | Save theme context | Yes |
| `/api/onboarding/schedule` | POST | Save schedule | Yes |
| `/api/onboarding/voice` | POST | Save voice | Yes |
| `/api/topics/generate` | POST | Generate topics | Yes |
| `/api/content/generate` | POST | Generate content | Yes |
| `/api/content/[id]` | PATCH | Update content | Yes |
| `/api/schedule` | POST | Schedule to Typefully | Yes |
| `/api/dashboard` | GET | Get analytics | Yes |

---

**Document End**
