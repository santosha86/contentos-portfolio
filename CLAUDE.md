# SM Automation (ContentOS) - Claude Code Reference

> **Purpose:** This file provides context for Claude Code to understand the project structure, current state, and where to find important documentation.

---

## Project Overview

**SM Automation (ContentOS)** is an AI-powered content automation platform that helps indie hackers, founders, and professionals create, manage, and publish strategic social media content.

**Current Phase:** Phase 3 (Database Migration + Advanced Features)
**Phase 1 Status:** Completed (MVP with single-user support)
**Phase 2 Status:** Completed (Multi-user with Google Sheets)
**Phase 3 Status:** Core Complete (Supabase migration done)

**Production URL:** https://smautomation.vercel.app
**GitHub Repo:** https://github.com/santosha86/contentos

---

## Quick Reference

### Project Structure

```
/sm_automation
├── /.claude                 # Claude Code configuration
│   ├── settings.local.json  # Permissions
│   └── /skills              # Reusable skill commands
├── /web                     # Next.js web application
│   ├── /app                 # App router pages & API routes
│   ├── /components          # React components (shadcn/ui)
│   ├── /lib                 # Utilities & clients
│   │   ├── supabase.ts      # Supabase client
│   │   ├── supabase-db.ts   # Database operations
│   │   ├── session.ts       # Session management
│   │   └── auth.ts          # Authentication helpers
│   ├── /supabase            # Database migrations
│   ├── /__tests__           # Jest unit tests
│   ├── /e2e                 # Playwright E2E tests
│   └── /docs                # Project documentation
├── /src                     # Legacy Python code (reference only)
├── PRODUCT_REQUIREMENTS.md  # Full PRD document
└── CLAUDE.md               # This file
```

### Key Documentation Files

| File | Purpose | When to Read |
|------|---------|--------------|
| `web/docs/CLAUDE_CODE_GUIDE.md` | **Claude Code features** | Using skills, hooks, agents |
| `PRODUCT_REQUIREMENTS.md` | **PRD** - WHAT to build | Deep feature understanding |
| `web/docs/HLD.md` | **HLD** - Architecture | Understanding system design |
| `web/docs/LLD.md` | **LLD** - Implementation | Implementing features |
| `web/docs/DELIVERY_TRACKER.csv` | Task tracking | Checking what's done/pending |
| `web/docs/DATA_MODEL.md` | Database schema | Implementing data layer |

---

## Claude Code Skills

### Available Commands

| Command | Description | Scope |
|---------|-------------|-------|
| `/test` | Run tests | Generic |
| `/commit` | Create conventional commit | Generic |
| `/pr` | Create pull request | Generic |
| `/explore` | Explore codebase | Generic |
| `/build` | Build for production | Generic |
| `/lint` | Run linting | Generic |
| `/generate-api` | Create API route with auth | ContentOS |
| `/generate-component` | Create React component | ContentOS |
| `/db-migrate` | Supabase migrations | ContentOS |
| `/add-feature` | Full feature implementation | ContentOS |

See `.claude/skills/README.md` for details.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| UI Components | shadcn/ui |
| **Database** | **Supabase PostgreSQL** (migrated from Google Sheets) |
| AI | Claude API (Anthropic) |
| Publishing | Typefully v2 API |
| Auth | Email/Password with bcrypt, session tokens |

---

## Database (Supabase)

### Tables (12)

| Table | Purpose |
|-------|---------|
| `users` | User accounts & authentication |
| `user_profiles` | Profile data for AI context |
| `sessions` | Active login sessions |
| `pillars` | Content themes/pillars |
| `theme_context` | Per-theme context for AI |
| `schedule` | Weekly day→pillar mapping |
| `voice` | Voice/tone configuration |
| `angles` | Content angle templates |
| `content_calendar` | Main content table |
| `templates` | Content templates |
| `settings` | App and user settings |
| `password_resets` | Password reset tokens |

### Key Files

- `lib/supabase.ts` - Supabase client (lazy-initialized)
- `lib/supabase-db.ts` - Database operations layer
- `supabase/migrations/001_initial_schema.sql` - Schema

---

## Test Accounts

| Account | Email | Password | Role | Notes |
|---------|-------|----------|------|-------|
| Admin | `admin@contentos.app` | `***REMOVED***` | Admin | System administration |
| Owner | `santosh.achanta64@gmail.com` | `***REMOVED***` | User | Full Typefully access |
| Test User | `personalbrand@test.com` | `***REMOVED***` | User | For testing Personal Brand |

**Note:** Only Admin and Owner accounts can actually post to Typefully. Other users can schedule but posts won't be sent to Typefully.

---

## Key Personas

| Persona ID | Display Name | Primary Platform |
|------------|--------------|------------------|
| `builder` | Builder | Twitter |
| `thought-leader` | Thought Leader | LinkedIn |
| `career-professional` | Career Professional | LinkedIn |

---

## Development Guidelines

### Before Starting Work

1. Check `web/docs/DELIVERY_TRACKER.csv` for task status
2. Use `/explore` skill to understand codebase areas
3. Read relevant documentation

### During Development

1. Use skills: `/generate-api`, `/generate-component`
2. Update `DELIVERY_TRACKER.csv` with progress
3. Follow existing patterns in codebase

### After Completing Work

1. Use `/test` to run tests
2. Use `/commit` to create commit
3. Update tracker with completion

---

## Common Patterns

### API Route Pattern
```typescript
import { supabaseDb } from "@/lib/supabase-db"
import { getCurrentUser } from "@/lib/session"

export async function GET(request: NextRequest) {
  const session = await getCurrentUser()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const { user } = session
  // Use supabaseDb.<method>(userId)
}
```

### Component Pattern
```typescript
"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function MyComponent() {
  return (
    <Card>
      <CardHeader><CardTitle>Title</CardTitle></CardHeader>
      <CardContent>{/* ... */}</CardContent>
    </Card>
  )
}
```

---

## Session Management

When resuming work:
1. This file provides quick context
2. `/explore` skill for codebase questions
3. `web/docs/DELIVERY_TRACKER.csv` shows progress
4. `web/docs/CONVERSATIONS.md` has past decisions

---

**Last Updated:** 2026-01-20
