# ContentOS

> **AI-powered personal-branding platform that helps founders, indie hackers, and professionals grow their network 3-5× in 90 days through strategic, algorithm-aware content automation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![LangGraph](https://img.shields.io/badge/LangGraph.js-orchestration-orange)](https://github.com/langchain-ai/langgraphjs)
[![Anthropic](https://img.shields.io/badge/Claude-Sonnet%204-purple)](https://www.anthropic.com/)

> **⚠ Demo status:** The hosted demo is temporarily offline while the underlying database migrates to a multi-environment setup (Phase 5). The codebase is fully runnable locally — see [Run it locally](#run-it-locally) below.

---

## What this is

ContentOS is a multi-agent AI system that takes a user's professional profile and turns it into a complete content strategy: pillars, posting schedule, voice configuration, and per-post drafts that score against platform algorithms before being scheduled to LinkedIn or X via Typefully.

The interesting engineering is **how the AI is structured**. Five specialized agents collaborate via a LangGraph state machine, each owning a clear part of the strategy. Generation calls go to the Anthropic SDK directly (no LangChain abstraction over the LLM call itself) so prompt engineering stays first-class.

```
┌────────────────────────────────────────────────────────────────┐
│              Content Growth Orchestrator                       │
│              (LangGraph StateGraph Router)                     │
└──────┬─────────────────┬────────────────┬───────────────┬──────┘
       │                 │                │               │
       ▼                 ▼                ▼               ▼
  ┌─────────┐      ┌──────────┐     ┌──────────┐   ┌──────────┐
  │ PROFILE │ ───▶ │ STRATEGY │ ──▶ │ CREATOR  │ ─▶│ OPTIMIZER│
  │  agent  │      │  agent   │     │  agent   │   │  agent   │
  └─────────┘      └──────────┘     └──────────┘   └──────────┘
       │                 │                │               │
       ▼                 ▼                ▼               ▼
   profile +         pillars +       drafts in        algorithm
   persona           cadence         user's voice     score 0-100
                                          ▲
                                          │
                                    ┌──────────┐
                                    │  VOICE   │
                                    │  agent   │
                                    └──────────┘
```

Source: [`web/lib/agents/`](web/lib/agents/)

---

## Why this exists

Most content tools generate generic posts. ContentOS treats personal-brand growth as an **optimization problem** with clear inputs (profession, persona, voice) and clear feedback signals (algorithm score, post performance), and uses agents that reason about each stage rather than one prompt that does everything. The architecture decisions are documented in [`web/docs/STRATEGIC_DECISIONS_2026-02-09.md`](web/docs/STRATEGIC_DECISIONS_2026-02-09.md).

## What's been built (Phases 1–4 complete)

| Phase | Highlights |
|---|---|
| **Phase 1** | MVP single-user content scheduler with Claude generation + Typefully publishing |
| **Phase 2** | Multi-user with Google Sheets backend |
| **Phase 3** | Migration to Supabase Postgres + Role-Based Access Control + audit logging + rate limiting |
| **Phase 4** | Multi-agent architecture (5 agents), Personal Brand Builder persona, end-to-end Priya journey covered by Playwright (25-screenshot E2E) |
| **Phase 5** *(in progress)* | Performance (O(1) session validation), LLM guardrails, environment split (dev / staging / prod), platform-specific strategy |

Detailed task tracking: [`web/docs/DELIVERY_TRACKER.csv`](web/docs/DELIVERY_TRACKER.csv) (280+ tasks).

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| **Frontend** | Next.js 14 (App Router) + React + TypeScript + Tailwind + shadcn/ui | Server actions, type safety end-to-end, accessible components out of the box |
| **AI orchestration** | LangGraph.js | State machine fits the "5 collaborating agents" model better than chains |
| **AI generation** | Direct `@anthropic-ai/sdk` — Claude Sonnet 4 | Skipping LangChain wrappers keeps prompts and token control first-class |
| **Database** | Supabase Postgres | Row-Level Security, realtime, auth, all in one — fast to ship |
| **Auth** | Email/password (bcrypt) + session tokens | Predictable; OAuth deferred to Phase 5 |
| **Publishing** | Typefully v2 API | Schedules to LinkedIn + X without re-implementing platform APIs |
| **Tests** | Jest (unit) + Playwright (E2E) | Real DB integration tests over mocks (caught a migration bug in prod once) |

## Repo layout

```
sm_automation/
├── web/                          ← Next.js application (the live thing)
│   ├── app/                      ← App router pages + API routes
│   ├── components/               ← React components (shadcn-based)
│   ├── lib/
│   │   ├── agents/               ← The 5-agent system (LangGraph + Anthropic SDK)
│   │   │   ├── orchestrator.ts   ← StateGraph wiring
│   │   │   ├── profile-agent.ts
│   │   │   ├── strategy-agent.ts
│   │   │   ├── creator-agent.ts
│   │   │   ├── optimizer-agent.ts
│   │   │   └── voice-agent.ts
│   │   ├── supabase-db.ts        ← Database access layer
│   │   └── session.ts            ← O(1) session validation
│   ├── supabase/migrations/      ← Schema as versioned SQL
│   ├── e2e/                      ← Playwright tests (full Priya journey, 25 screenshots)
│   └── docs/                     ← HLD, LLD, strategic decisions, delivery tracker
├── src/                          ← Legacy Phase 1 Python (reference only)
└── CLAUDE.md                     ← Project context for Claude Code
```

## Run it locally

```bash
# 1. Clone
git clone https://github.com/santosha86/contentos-portfolio.git
cd contentos-portfolio/web

# 2. Install
npm install

# 3. Configure environment
cp .env.example .env.local
# Then fill in: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
# CLAUDE_API_KEY, TYPEFULLY_API_KEY (optional for read-only use)

# 4. Apply schema to your Supabase project
# Run each file in supabase/migrations/ in order via the Supabase SQL editor

# 5. Run
npm run dev
# → http://localhost:3000
```

To run the E2E suite (Playwright will spin up its own server):

```bash
npm run test:e2e
```

## Highlights worth opening directly

| Want to see... | Open |
|---|---|
| **The 5-agent orchestration** | [`web/lib/agents/orchestrator.ts`](web/lib/agents/orchestrator.ts) |
| **Algorithm-aware optimizer** | [`web/lib/agents/optimizer-agent.ts`](web/lib/agents/optimizer-agent.ts) |
| **End-to-end persona journey** | [`web/e2e/priya-personal-brand.spec.ts`](web/e2e/priya-personal-brand.spec.ts) |
| **Architecture decisions** | [`web/docs/STRATEGIC_DECISIONS_2026-02-09.md`](web/docs/STRATEGIC_DECISIONS_2026-02-09.md) |
| **High-Level Design** | [`web/docs/HLD.md`](web/docs/HLD.md) (Section 27 covers multi-agent) |
| **Low-Level Design** | [`web/docs/LLD.md`](web/docs/LLD.md) (Section 38 covers multi-agent) |
| **Database schema** | [`web/supabase/migrations/`](web/supabase/migrations/) |
| **Delivery tracker** | [`web/docs/DELIVERY_TRACKER.csv`](web/docs/DELIVERY_TRACKER.csv) (280+ tasks) |

## Built with Claude Code

This project was built collaboratively with [Claude Code](https://claude.com/claude-code) — Anthropic's terminal-native coding agent — pairing on architecture, implementation, testing, and review. Co-authorship is preserved in the commit log; you can see the working pattern by running `git log --grep "Co-Authored-By: Claude"`.

## License

[MIT](LICENSE) — feel free to learn from, fork, or build on top of this.
