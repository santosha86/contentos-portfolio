<div align="center">

# ContentOS

### A multi-agent AI system that turns a professional profile into an algorithm-aware content strategy.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with](https://img.shields.io/badge/Built%20with-Claude%20Code-7C3AED?logo=anthropic&logoColor=white)](https://claude.com/claude-code)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Anthropic](https://img.shields.io/badge/Claude-Sonnet%204-D97757?logo=anthropic&logoColor=white)](https://www.anthropic.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph.js-orchestration-1C3A57)](https://github.com/langchain-ai/langgraphjs)

**5 agents · 41 API routes · 9 SQL migrations · 48 test files · ~46k lines of TS · ~3 months of focused work**

</div>

> **⚠ Demo status —** the hosted demo is offline while the underlying database migrates to a multi-environment setup (Phase 5). The codebase runs end-to-end locally; instructions below.

---

## The pitch in 60 seconds

Most AI content tools are one prompt that tries to do everything. The output reads like it. **ContentOS treats personal-brand growth as a sequence of discrete reasoning problems**, each handled by a specialized agent that knows what its predecessor produced and what its successor needs.

A user fills in their profile, picks a persona, and optionally pastes 2–3 of their own posts. From that, the system produces:

1. **A persona analysis** — what kind of audience they should be talking to, and why
2. **Content pillars** — 4–6 themes their feed should orbit, scored against platform algorithms
3. **A weekly cadence** — which pillar gets posted on which day, sized to platform-specific best practices
4. **A voice profile** — tone, vocabulary, sentence rhythm, learned from their own writing
5. **A draft on demand** — written in that voice, against a chosen pillar, optimized to score ≥80/100 on the platform's algorithm rubric before it's queued for publishing

The user only sees one button. Behind it, five agents run in sequence, with cost tracked per token and a typed state object passed through the pipeline. ([orchestrator.ts](web/lib/agents/orchestrator.ts))

---

## How the agents collaborate

```mermaid
flowchart LR
    U([User profile +<br/>writing samples]) --> P[Profile Agent<br/>persona detection]
    P --> V[Voice Agent<br/>learn user's tone<br/><i>optional</i>]
    V --> S[Strategy Agent<br/>4–6 algorithm-aware pillars]
    P --> S
    S --> C[Creator Agent<br/>draft in user's voice]
    C --> O[Optimizer Agent<br/>score 0–100<br/>improve until ≥80]
    O --> Out([Scheduled post])

    classDef agent fill:#7C3AED,stroke:#4C1D95,color:#fff
    class P,V,S,C,O agent
```

State flows through as a single typed `ContentState` object. Each agent returns a `Partial<ContentState>`; an immutable merge function combines them, so the pipeline is **deterministic, debuggable, and resumable** — you can replay from any step by passing the prior state back in. Token usage and dollar cost are accumulated per agent invocation, not estimated globally.

<details>
<summary><b>Why custom orchestration instead of LangGraph runtime?</b> (click to expand)</summary>

LangGraph.js's `StateGraph` is excellent when the topology is highly conditional and you have many cycles. ContentOS's pipeline is mostly linear with two early-exit conditions (no persona detected → halt; no topic → return strategy only). For that shape, the runtime overhead and abstraction cost wasn't worth it — a typed `mergeState` function plus 5 sequential `await`s reads more clearly to the next engineer and keeps tracing trivial. Same applies to the LLM call itself: the project uses **`@anthropic-ai/sdk` directly** rather than LangChain's `ChatAnthropic` wrapper, so prompt caching, streaming, and beta features stay first-class.

The full reasoning is in [`web/docs/STRATEGIC_DECISIONS_2026-02-09.md`](web/docs/STRATEGIC_DECISIONS_2026-02-09.md) — written before the code, not after.
</details>

---

## The optimizer is the most interesting agent

It scores generated content against a weighted rubric distilled from current LinkedIn algorithm research, then asks Claude to rewrite if any dimension scores below threshold. The rubric isn't a vibe — it's explicit:

| Dimension | Weight | What it checks |
|---|---:|---|
| **Hook strength** | 25% | First line is a curiosity gap or pattern interrupt, ≤150 chars, doesn't start with "I" |
| **Engagement potential** | 25% | Ends with a question; comments-vs-likes is what the algorithm actually rewards |
| **Content structure** | 20% | 1–3 sentence paragraphs, line breaks, lists where appropriate, 150–300 words |
| **Dwell time signal** | 15% | Story arc; each section adds value; under 3000 chars total |
| **Hashtag discipline** | 10% | 3–5 hashtags, mix of broad + niche, end of post only |
| **Authenticity** | 5% | Personal experience or original data, not platitudes |

Source: [optimizer-agent.ts](web/lib/agents/optimizer-agent.ts) — the rules object is the source of truth, not a hidden prompt.

A separate [hook-scorer.ts](web/lib/agents/hook-scorer.ts) and [algorithm-checker.ts](web/lib/agents/algorithm-checker.ts) implement deterministic checks alongside the LLM judgment, so simple violations (e.g. "hook is 200 chars") never need a model call.

---

## What's actually been built

| Phase | Shipped | Highlights |
|---|---|---|
| **1** | ✅ | Single-user CLI: Claude → Typefully publishing pipeline (legacy Python in [`src/`](src/)) |
| **2** | ✅ | Multi-user web app on Google Sheets backend |
| **3** | ✅ | Migrated to Supabase Postgres, RBAC with 4 roles, audit logging, login rate limiting |
| **4** | ✅ | The 5-agent system, Personal Brand Builder persona, full Playwright E2E covering registration → onboarding → pillars → voice → first generated post (25-screenshot capture) |
| **5** | 🚧 | O(1) session validation (shipped), LLM cost guardrails (shipped), platform-specific strategy (in flight), dev/staging/prod environment split (in flight) |

Numbers as of HEAD:

```
5 agents · 3,892 LOC of agent code
41 API routes · 20 UI pages · 25 React components
9 SQL migrations · 12 production tables
48 test files (Jest + Playwright)
46,742 LOC TypeScript / TSX total
280+ tracked tasks across 5 phases
```

A full task-by-task breakdown lives in [`web/docs/DELIVERY_TRACKER.csv`](web/docs/DELIVERY_TRACKER.csv).

---

## Tech stack & why each piece was chosen

| Layer | Choice | Reason for picking it (not just *that* it's used) |
|---|---|---|
| **Frontend** | Next.js 14 App Router | Server Components keep AI calls off the client. Server Actions remove a layer of API plumbing for form-driven flows like onboarding. |
| **UI components** | shadcn/ui + Tailwind | Owned source, not a dependency. Easy to customize the persona-selection UX without fighting a library. |
| **AI orchestration** | LangGraph.js (state schemas) + custom runner | Used `StateGraph` typing patterns; runtime is hand-rolled for the linear pipeline (see decision doc). |
| **AI generation** | `@anthropic-ai/sdk` direct | Prompt caching, streaming, and tool-use stay first-class. No chain abstraction over the LLM call. |
| **Database** | Supabase Postgres | RLS is the auth model — you write the rules in SQL once, not in every API route. |
| **Auth** | Email + bcrypt + opaque session tokens | Predictable. OAuth deferred to Phase 5 to keep MVP scope honest. |
| **Publishing** | Typefully v2 API | Don't want to re-implement LinkedIn + X posting; Typefully already handles platform quirks. |
| **Tests** | Jest (unit) + Playwright (E2E with real DB) | Mocked DB tests once let a broken migration ship. Now integration tests hit a real schema. |

---

## Run it locally

```bash
git clone https://github.com/santosha86/contentos-portfolio.git
cd contentos-portfolio/web
npm install
cp .env.example .env.local      # fill in Supabase + Claude keys
# Apply each file in supabase/migrations/ via the Supabase SQL editor (in order)
npm run dev                     # → http://localhost:3000
```

Run the full test suite:

```bash
npm test                        # Jest — unit + integration
npm run test:e2e                # Playwright — full Priya journey, 25 screenshots
```

---

## Open these files to see specific work

| Want to see... | Open |
|---|---|
| **The 5-agent pipeline** | [`web/lib/agents/orchestrator.ts`](web/lib/agents/orchestrator.ts) |
| **The typed state schema** | [`web/lib/agents/state.ts`](web/lib/agents/state.ts) |
| **Algorithm scoring rubric** | [`web/lib/agents/optimizer-agent.ts`](web/lib/agents/optimizer-agent.ts) |
| **Voice learning from samples** | [`web/lib/agents/voice-agent.ts`](web/lib/agents/voice-agent.ts) |
| **End-to-end Priya journey** | [`web/e2e/priya-personal-brand.spec.ts`](web/e2e/priya-personal-brand.spec.ts) |
| **Architecture decisions (written before the code)** | [`web/docs/STRATEGIC_DECISIONS_2026-02-09.md`](web/docs/STRATEGIC_DECISIONS_2026-02-09.md) |
| **High-Level Design** | [`web/docs/HLD.md`](web/docs/HLD.md) — Section 27 covers multi-agent |
| **Low-Level Design** | [`web/docs/LLD.md`](web/docs/LLD.md) — Section 38 covers multi-agent |
| **Database schema (versioned SQL)** | [`web/supabase/migrations/`](web/supabase/migrations/) |
| **Delivery tracker** | [`web/docs/DELIVERY_TRACKER.csv`](web/docs/DELIVERY_TRACKER.csv) |

---

## What's next (Phase 5 in flight)

- **Multi-environment setup** — separate dev / staging / prod Supabase projects, branch-based deploys
- **LLM cost guardrails** — per-user token budgets with tiered rate limits (already partially shipped)
- **Platform-aware strategy** — LinkedIn and X get separate pillar trees and cadences from the same profile
- **Voice learning v2** — fine-tune the voice agent on a user's last 50 posts, not just 2–3 samples
- **Performance dashboard** — surface algorithm score trends and per-pillar engagement back into the strategy loop

---

## Built with Claude Code

This project was built side-by-side with [Claude Code](https://claude.com/claude-code), Anthropic's terminal coding agent. Architecture, implementation, tests, and code review all happened in long-running pair sessions. Co-authorship is preserved in the commit history — `git log --grep "Co-Authored-By: Claude"` shows the working pattern.

The agentic AI capability you see in this repo (orchestrating Claude across many specialized roles) is the same pattern Claude Code uses on itself. Building this *with* an agent meaningfully changed how I think about *building* agents — the strategic decisions doc captures the most important reflections.

---

## License

[MIT](LICENSE) — fork, learn from, build on.

<sub>Built by [Santosh Achanta](https://github.com/santosha86). Reach out: santosh.achanta86@gmail.com</sub>
