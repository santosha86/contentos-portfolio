# SM Automation (ContentOS) - Claude Code Reference

> **Purpose:** This file provides context for Claude Code to understand the project structure, current state, and where to find important documentation.

---

## Project Overview

**SM Automation (ContentOS)** is an AI-powered content automation platform that helps indie hackers, founders, and professionals create, manage, and publish strategic social media content.

**Current Phase:** Phase 2 (Multi-User & Persona-Based Experience)
**Phase 1 Status:** Completed (MVP with single-user support)

---

## Quick Reference

### Project Structure

```
/sm_automation/web/              # Next.js web application (git repo)
├── /docs                        # All documentation (version controlled)
│   ├── CLAUDE.md                # This file - quick reference
│   ├── PRODUCT_REQUIREMENTS.md  # Full PRD document (v2.0)
│   ├── HLD.md                   # High-Level Design (v2.0)
│   ├── LLD.md                   # Low-Level Design (v2.0)
│   ├── DELIVERY_PLAN.md         # Phase-wise implementation plan
│   ├── DELIVERY_TRACKER.csv     # Task tracking spreadsheet
│   ├── DATA_MODEL.md            # Complete database schema
│   ├── USER_JOURNEYS.md         # All user flows & scenarios
│   ├── CONVERSATIONS.md         # Session logs & decisions
│   ├── PHASE2_DOCUMENTATION.md  # Phase 2 implementation details
│   ├── USER_MANUAL.md           # End-user guide
│   └── /testing                 # Testing documentation
│       ├── TESTING_GUIDE.md
│       ├── UAT_TEST_SCENARIOS.md
│       ├── PHASE2_TEST_LOG.md
│       └── VALIDATION_STATUS.md
├── /app                         # App router pages
├── /components                  # React components
├── /lib                         # Utilities & API clients
├── /__tests__                   # Jest unit tests
└── /e2e                         # Playwright E2E tests
```

### Key Documentation Files

| File | Purpose | When to Read |
|------|---------|--------------|
| `docs/PRODUCT_REQUIREMENTS.md` | **PRD** - WHAT to build (personas, features, user stories) | Deep feature understanding |
| `docs/HLD.md` | **HLD** - HOW system works (architecture, flows, components) | Understanding system design |
| `docs/LLD.md` | **LLD** - HOW to implement (code patterns, data models, algorithms) | Implementing features |
| `docs/DELIVERY_PLAN.md` | Implementation plan & scope | Start of session, understanding scope |
| `docs/DELIVERY_TRACKER.csv` | Task status tracking | Checking what's done/pending |
| `docs/DATA_MODEL.md` | Database schema & relationships | Implementing data layer |
| `docs/USER_JOURNEYS.md` | User flows & UI specs | Implementing features |
| `docs/CONVERSATIONS.md` | Decisions & context | Understanding past decisions |
| `docs/testing/TESTING_GUIDE.md` | How to run tests | Before running tests |
| `docs/USER_MANUAL.md` | End-user guide | User onboarding |

---

## Current Development State

### Phase 2 Implementation Steps

| Step | Feature | Status |
|------|---------|--------|
| 2.1 | Simple Authentication | ✅ Completed |
| 2.2 | User Profile Collection | ✅ Completed |
| 2.3 | Persona Selection | ✅ Completed |
| 2.4 | Theme Selection (AI-Recommended) | ✅ Completed |
| 2.5 | Theme-Specific Context Collection | ✅ Completed |
| 2.6 | Weekly Schedule Setup | ✅ Completed |
| 2.7 | Voice Configuration | ✅ Completed |
| 2.8 | User Dashboard & Analytics | 📋 Planned |

**Phase 2 Status:** ~95% Complete (only analytics dashboard remains)

### New Database Tables (Phase 2)

| Table | Purpose |
|-------|---------|
| Config_Users | User accounts & authentication |
| Config_UserProfiles | User profile data |
| Config_Sessions | Active login sessions |
| Config_ThemeContext | Per-theme context for AI |

### Modified Tables (Add user_id)

- Content_Calendar
- Config_Pillars
- Config_Schedule
- Config_Voice
- Config_Angles
- Config_CTAs

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| UI Components | shadcn/ui |
| Data Storage | Google Sheets API (Phase 2) |
| AI | Claude API (Anthropic) |
| Publishing | Typefully v2 API |
| Auth | Email/Password with bcrypt (Phase 2) |

---

## Key Personas

| Persona ID | Display Name | Primary Platform | Default Themes | Default Voice |
|------------|--------------|------------------|----------------|---------------|
| `builder` | Builder | Twitter | Build-in-Public, Product Updates, Founder Journey, Lessons Learned | Casual, Conversational |
| `thought-leader` | Thought Leader | LinkedIn | Industry Insights, Trends, Thought Leadership, How-To Guides | Authoritative, Analytical |
| `career-professional` | Career Professional | LinkedIn | Career Advice, Industry News, Personal Stories, Networking | Professional, Friendly |

**AI Persona Recommendation:** Based on keyword matching from user profile (profession, industry, goals, bio).
See `docs/LLD.md` Section 21.2 for the complete algorithm.

---

## Important Decisions

| Decision | Rationale |
|----------|-----------|
| Simple email/password auth | Simpler for friend testing, OAuth in Phase 3 |
| Google Sheets for Phase 2 | Validate multi-user flow before migration |
| Theme-specific context collection | Significantly improves AI content quality |
| 3 personas (Builder, Thought Leader, Career Professional) | Covers main user segments per PRD |
| Dynamic prompt building (not cached) | Profile changes take effect immediately |
| User Context Blob (Phase 3) | Optimize AI generation, reduce API calls from 6+ to 1 |

---

## Documentation Hierarchy

| Document | Type | Contains |
|----------|------|----------|
| `docs/PRODUCT_REQUIREMENTS.md` | **PRD** | WHAT to build - personas, features, user stories, acceptance criteria |
| `docs/HLD.md` | **HLD** | HOW system works - architecture diagrams, component flows, data flows |
| `docs/LLD.md` | **LLD** | HOW to implement - data models, API specs, algorithms, code patterns |
| `docs/DELIVERY_PLAN.md` | Plan | Execution timeline, phases, tasks |
| `docs/DELIVERY_TRACKER.csv` | Tracker | Task status, completion tracking |
| `docs/testing/*` | Testing | Test guides, scenarios, logs |

---

## Development Guidelines

### Before Starting Work

1. Read `docs/DELIVERY_PLAN.md` to understand current phase scope
2. Check `docs/DELIVERY_TRACKER.csv` for task status
3. Read `docs/DATA_MODEL.md` if working on data layer
4. Read `docs/USER_JOURNEYS.md` if implementing UI flows

### During Development

1. Update task status in `docs/DELIVERY_TRACKER.csv`
2. Document decisions in `docs/CONVERSATIONS.md`
3. Follow existing patterns in `/web` codebase
4. Use shadcn/ui components

### After Completing Work

1. Mark tasks complete in `docs/DELIVERY_TRACKER.csv`
2. Update `docs/CONVERSATIONS.md` with session summary
3. Run tests: `npm test` and `npm run test:e2e`

---

## Common Commands

```bash
# Development
cd web && npm run dev

# Testing
npm test                    # Unit tests
npm run test:e2e           # E2E tests

# Type checking
npx tsc --noEmit

# Build
npm run build
```

---

## API Integration Notes

### Google Sheets

- Sheet ID configured in environment
- Service account authentication
- All tables in same document (Option A)

### Claude API

- Used for topic and content generation
- Include user context in prompts for quality
- Handle rate limits with retry logic

### Typefully API

- v2 API for scheduling
- Store draft IDs for status sync
- Handle API errors gracefully

---

## Session Management

When resuming work:
1. This file provides quick context
2. `docs/DELIVERY_PLAN.md` has detailed scope
3. `docs/CONVERSATIONS.md` has past decisions
4. `docs/DELIVERY_TRACKER.csv` shows progress

---

**Last Updated:** 2026-01-19
