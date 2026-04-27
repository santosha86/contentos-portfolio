<div align="center">

# ContentOS

### A multi-tenant AI platform that turns a professional profile into an algorithm-aware content strategy for LinkedIn and X.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with](https://img.shields.io/badge/Built%20with-Claude%20Code-7C3AED?logo=anthropic&logoColor=white)](https://claude.com/claude-code)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Anthropic](https://img.shields.io/badge/Claude-Sonnet%204-D97757?logo=anthropic&logoColor=white)](https://www.anthropic.com/)

</div>

> **⚠ Demo status —** the hosted demo is offline while the underlying database migrates to a multi-environment setup. The codebase runs end-to-end locally.

---

Most professionals want to build a personal brand on LinkedIn or X, but generic AI writers produce content that ignores platform algorithms and feels off-voice. ContentOS turns each user's profile into a personalized strategy through a **five-agent system** (LangGraph + Claude Sonnet 4) — pillars, cadence, voice, and scored drafts.

## Stack

- **Frontend:** Next.js + Tailwind
- **Backend:** Supabase (Postgres, Auth, RLS, Storage)
- **AI:** LangGraph orchestration, Claude Sonnet 4 for generation
- **Multi-tenant:** RBAC, row-level security, per-user content isolation
- **Quality:** Full test coverage, CI/CD, production deployment

## What's different

- **Algorithm awareness** — content is scored against platform-specific signals before draft, not after
- **Voice alignment** — agents read past posts and calibrate tone, not just topic
- **Multi-agent decomposition** — pillars, cadence, voice, scoring are separate concerns with separate agents

## Run locally

```bash
git clone https://github.com/santosha86/contentos-portfolio.git
cd contentos-portfolio/web
npm install
cp .env.example .env.local      # fill in Supabase + Claude keys
npm run dev                     # http://localhost:3000
```

## Worth opening directly

- [`web/lib/agents/orchestrator.ts`](web/lib/agents/orchestrator.ts) — the 5-agent pipeline
- [`web/lib/agents/optimizer-agent.ts`](web/lib/agents/optimizer-agent.ts) — algorithm scoring rubric
- [`web/docs/STRATEGIC_DECISIONS_2026-02-09.md`](web/docs/STRATEGIC_DECISIONS_2026-02-09.md) — architecture decisions
- [`web/e2e/priya-personal-brand.spec.ts`](web/e2e/priya-personal-brand.spec.ts) — full user-journey test

---

Built side-by-side with [Claude Code](https://claude.com/claude-code) · [MIT License](LICENSE)

<sub>Santosh Achanta · [github.com/santosha86](https://github.com/santosha86)</sub>
