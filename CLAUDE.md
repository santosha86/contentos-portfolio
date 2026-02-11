# SM Automation (ContentOS) - Claude Code Reference

> **Purpose:** This file provides context for Claude Code to understand the project structure, current state, and where to find important documentation.

---

## Project Overview

**SM Automation (ContentOS)** is an AI-powered content automation platform that helps indie hackers, founders, and professionals create, manage, and publish strategic social media content.

**Current Phase:** Phase 4A/B/C (Multi-Agent Architecture Sprint)
**Phase 1 Status:** Completed (MVP with single-user support)
**Phase 2 Status:** Completed (Multi-user with Google Sheets)
**Phase 3 Status:** Completed (Supabase migration + RBAC + Security)
**Phase 4A/B/C Status:** In Progress (Multi-Agent Architecture)

**Production URL:** https://smautomation.vercel.app
**GitHub Repo:** https://github.com/santosha86/contentos

---

## Strategic Vision (Feb 2026)

**Goal:** Build a top 1% AI-powered personal branding platform that helps users grow their network 3X-5X in 90 days.

**Architecture:** Hybrid Multi-Agent System
- **LangGraph.js** for workflow orchestration
- **Direct Claude API** for AI generation (no LangChain overhead)
- **5 Specialized Agents:** Profile, Strategy, Creator, Optimizer, Analyst

**Key Document:** `web/docs/STRATEGIC_DECISIONS_2026-02-09.md`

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
│   │   ├── auth.ts          # Authentication helpers
│   │   └── /agents          # NEW: Multi-agent system (Phase 4)
│   │       ├── state.ts     # Agent state schema (Zod)
│   │       ├── orchestrator.ts  # LangGraph workflow
│   │       ├── profile-agent.ts
│   │       ├── strategy-agent.ts
│   │       ├── creator-agent.ts
│   │       ├── optimizer-agent.ts
│   │       └── voice-agent.ts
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
| `web/docs/STRATEGIC_DECISIONS_2026-02-09.md` | **CRITICAL** - All Phase 4 decisions | Before any Phase 4 work |
| `web/docs/CLAUDE_CODE_GUIDE.md` | Claude Code features | Using skills, hooks, agents |
| `PRODUCT_REQUIREMENTS.md` | PRD - WHAT to build | Deep feature understanding |
| `web/docs/HLD.md` | HLD - Architecture (Section 27: Multi-Agent) | Understanding system design |
| `web/docs/LLD.md` | LLD - Implementation (Section 38: Multi-Agent) | Implementing features |
| `web/docs/DELIVERY_TRACKER.csv` | Task tracking (280+ tasks) | Checking what's done/pending |
| `web/docs/DATA_MODEL.md` | Database schema | Implementing data layer |

---

## Phase 4A/B/C Sprint (Feb 10-16, 2026)

### Day-by-Day Plan

| Day | Focus | Key Deliverables |
|-----|-------|------------------|
| Day 1 | Foundation | LangGraph setup, Profile + Strategy agents |
| Day 2 | Content Agents | Creator + Optimizer agents, 20 templates |
| Day 3 | Voice & Personalization | Voice agent, persona API, pillar API |
| Day 4 | Dashboard | Algorithm scoring UI, performance dashboard |
| Day 5 | Integration | Full pipeline, one-click generation |
| Day 6 | Testing | 50+ E2E tests, 100+ unit tests |
| Day 7 | Deployment | Production deploy, documentation |

### Current Task IDs

Phase 4A: `P4A-01` to `P4A-23` (Foundation + Content Agents + Voice)
Phase 4B: `P4B-01` to `P4B-12` (Dashboard + Integration)
Phase 4C: `P4C-01` to `P4C-10` (Testing + Deployment)

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| UI Components | shadcn/ui |
| Database | Supabase PostgreSQL |
| **AI Orchestration** | **LangGraph.js** (NEW) |
| **AI Generation** | **Direct Anthropic SDK** (Claude API) |
| Publishing | Typefully v2 API |
| Auth | Email/Password with bcrypt, session tokens |

### New Dependencies (Phase 4)

```json
{
  "@langchain/langgraph": "^0.2.x",
  "@langchain/core": "^0.3.x"
}
```

---

## Multi-Agent Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     CONTENT GROWTH ORCHESTRATOR                      │
│                    (LangGraph StateGraph Router)                     │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
        ┌────────────────────────┼────────────────────────────────┐
        │                        │                                │
        ▼                        ▼                                ▼
┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐
│   PROFILE AGENT   │  │  STRATEGY AGENT   │  │   CREATOR AGENT   │
├───────────────────┤  ├───────────────────┤  ├───────────────────┤
│ • Profile analysis│  │ • Algorithm-aware │  │ • Template-based  │
│ • Persona detect  │  │   pillar design   │  │   generation      │
│ • Voice learning  │  │ • Posting cadence │  │ • Voice matching  │
└───────────────────┘  └───────────────────┘  └───────────────────┘
        │                        │                                │
        └────────────────────────┼────────────────────────────────┘
                                 ▼
                  ┌───────────────────────────┐
                  │      OPTIMIZER AGENT      │
                  │   Algorithm scoring 0-100 │
                  └───────────────────────────┘
```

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

**Note:** Supabase may be paused if inactive for 7 days. Resume at [supabase.com/dashboard](https://supabase.com/dashboard).

---

## Test Accounts

| Account | Email | Password | Role | Notes |
|---------|-------|----------|------|-------|
| Admin | `admin@contentos.app` | `***REMOVED***` | Admin | System administration |
| Owner | `santosh.achanta64@gmail.com` | `***REMOVED***` | User | Full Typefully access |
| Test User | `personalbrand@test.com` | `***REMOVED***` | User | For testing Personal Brand |

**Note:** Only Admin and Owner accounts can actually post to Typefully.

---

## Key Personas

| Persona ID | Display Name | Primary Platform | Status |
|------------|--------------|------------------|--------|
| `builder` | Builder | Twitter | Complete |
| `thought-leader` | Thought Leader | LinkedIn | Complete |
| `career-professional` | Career Professional | LinkedIn | Complete |
| `personal-brand` | Personal Brand Builder | LinkedIn | **Phase 4 Focus** |

---

## Development Guidelines

### Before Starting Work

1. **Read** `web/docs/STRATEGIC_DECISIONS_2026-02-09.md` for Phase 4 context
2. Check `web/docs/DELIVERY_TRACKER.csv` for task status
3. Read relevant HLD/LLD sections

### During Development

1. Follow agent pattern in `lib/agents/` for new agents
2. Use direct Anthropic SDK (not LangChain) for AI calls
3. Update `DELIVERY_TRACKER.csv` with progress
4. Write unit tests for each agent

### After Completing Work

1. Run tests: `npm test` and `npm run test:e2e`
2. Update documentation if needed
3. Create commit with conventional format

---

## Common Patterns

### Agent Pattern (NEW)
```typescript
// lib/agents/my-agent.ts
import Anthropic from "@anthropic-ai/sdk";
import { ContentState } from "./state";

const anthropic = new Anthropic();

export async function myAgent(state: ContentState): Promise<Partial<ContentState>> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }]
  });

  return {
    newField: result,
    currentStep: "next_step",
    metadata: { ...state.metadata, agentsInvoked: [...state.metadata?.agentsInvoked, "my-agent"] }
  };
}
```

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
2. **Check session logs**: `.claude/sessions/INDEX.md` for recent work
3. `web/docs/STRATEGIC_DECISIONS_2026-02-09.md` has all Phase 4 decisions
4. `web/docs/DELIVERY_TRACKER.csv` shows progress (280+ tasks)

### Session Logs

All session contexts are saved to `.claude/sessions/`:
```
.claude/sessions/
├── INDEX.md              # List of all sessions with descriptions
├── 2026-02-11_session.md # Session logs by date
└── ...
```

### Resume Options
```bash
# Resume last session
claude --resume

# Or start fresh and read session log
Read .claude/sessions/INDEX.md
```

### Save Current Session
Use `/save-session "description"` to backup before ending work.

---

## Claude Code Skills (20 Total)

### Development
| Command | Description |
|---------|-------------|
| `/generate-api` | Create API route with auth |
| `/generate-component` | Create React component |
| `/add-feature` | Full feature implementation |
| `/typecheck` | TypeScript type checking |
| `/refactor` | Safe code refactoring |
| `/debug` | Debugging assistance |
| `/build` | Production build |
| `/lint` | ESLint + Prettier |

### Testing & QA
| Command | Description |
|---------|-------------|
| `/test` | Run Jest/Playwright tests |
| `/uat-test` | Visual regression testing |

### Git & Deployment
| Command | Description |
|---------|-------------|
| `/commit` | Conventional commits |
| `/pr` | Create pull request |
| `/deploy` | Deploy with pre-flight checks |

### Code Review & Security
| Command | Description |
|---------|-------------|
| `/architecture-review` | Code quality audit |
| `/security-testing` | Security audit |

### AI Content
| Command | Description |
|---------|-------------|
| `/content-pipeline` | AI multi-agent generation |

### Utility
| Command | Description |
|---------|-------------|
| `/explore` | Codebase exploration |
| `/db-migrate` | Database migrations |
| `/save-session` | Save session context |

See `.claude/skills/README.md` for full details.

---

**Last Updated:** 2026-02-11
