# Running the Architecture Review Agent

This document shows how Claude Code executes the architecture review agent.

## Quick Start

Simply type in Claude Code:
```
/architecture-review-agent
```

## What Happens Behind the Scenes

When you invoke `/architecture-review-agent`, Claude Code orchestrates the review like this:

### Step 1: Launch Parallel Agents

Claude uses the Task tool to spawn multiple agents simultaneously:

```
[Claude launches 6 agents in parallel]

Agent 1 (Structure):     ████████░░ Analyzing project structure...
Agent 2 (Security):      ██████░░░░ Scanning for vulnerabilities...
Agent 3 (Code Quality):  █████░░░░░ Checking code patterns...
Agent 4 (Test Coverage): ███░░░░░░░ Analyzing test files...
Agent 5 (API Review):    ████░░░░░░ Auditing API routes...
Agent 6 (Database):      ██████░░░░ Reviewing schema...
```

### Step 2: Collect Results

Each agent returns structured findings:

```json
// Security Agent Result
{
  "score": 6,
  "criticalIssues": [
    {
      "title": "Session validation performance",
      "severity": "HIGH",
      "location": "lib/session.ts:37",
      "description": "Fetches all sessions on every request"
    }
  ],
  "passedChecks": ["Password hashing", "Cookie security"]
}
```

### Step 3: Consolidate & Score

Claude combines all agent results:

```
Calculating scores...
├── Structure:     8/10 (from Agent 1)
├── Security:      6/10 (from Agent 2)
├── Code Quality:  7/10 (from Agent 3)
├── Test Coverage: 7/10 (from Agent 4)
├── API Design:    8/10 (from Agent 5)
└── Database:      8/10 (from Agent 6)

Overall: 44/60 = 73% (GOOD)
```

### Step 4: Generate Report

Final report saved to `web/docs/ARCHITECTURE_REVIEW_REPORT.md`

## Manual Agent Invocation

You can also run individual agents manually:

### Security-Only Review
```
Launch a security analysis agent to:
1. Review lib/auth.ts and lib/session.ts
2. Check all API routes for auth
3. Scan for OWASP Top 10 vulnerabilities
4. Check database RLS policies

Generate a security-focused report.
```

### API-Only Review
```
Launch an API review agent to:
1. Find all routes in app/api/
2. Check authentication on each
3. Review input validation
4. Assess error handling consistency

Generate an API audit report.
```

## Scheduling Regular Reviews

### Weekly Quick Scan
Add to your workflow:
```
Every Monday:
/architecture-review-agent --quick
```

### Monthly Deep Review
```
First of each month:
/architecture-review-agent --thorough
```

### Pre-Release Security Check
```
Before any release:
/architecture-review-agent --security
```

## Interpreting Results

### Score Meanings

| Score | Rating | Action |
|-------|--------|--------|
| 9-10 | Excellent | Maintain standards |
| 7-8 | Good | Minor improvements |
| 5-6 | Satisfactory | Address issues soon |
| 3-4 | Needs Work | Prioritize fixes |
| 1-2 | Critical | Immediate action |

### Priority Levels

| Level | Meaning | Timeline |
|-------|---------|----------|
| P0 | Critical | Fix immediately |
| P1 | High | This sprint |
| P2 | Medium | Next sprint |
| P3 | Low | Backlog |

## Customizing the Review

To focus on specific areas, tell Claude:

```
Run architecture review focusing on:
- Security only
- Skip test coverage analysis
- Extra attention on API authentication
```

Or:

```
Run architecture review but:
- Include dependency vulnerability check
- Check for unused dependencies
- Review environment variable usage
```

## Sample Interaction

```
You: /architecture-review-agent --thorough

Claude: Starting comprehensive architecture review...

Launching 6 parallel analysis agents:
✓ Structure Agent started
✓ Security Agent started
✓ Code Quality Agent started
✓ Test Coverage Agent started
✓ API Review Agent started
✓ Database Review Agent started

[Running in background - will take ~15 minutes]

... (agents working) ...

Review Complete!

╔══════════════════════════════════════════════════╗
║  Overall Score: 72/100 (GOOD)                   ║
╠══════════════════════════════════════════════════╣
║  Critical Issues: 3                             ║
║  1. Session validation O(n) - lib/session.ts    ║
║  2. No rate limiting - app/api/auth/login       ║
║  3. Missing CSRF - all mutation endpoints       ║
╠══════════════════════════════════════════════════╣
║  Top Recommendations:                           ║
║  1. Implement indexed session lookup            ║
║  2. Add rate-limiter middleware                 ║
║  3. Add zod input validation                    ║
╠══════════════════════════════════════════════════╣
║  Full report: docs/ARCHITECTURE_REVIEW_REPORT.md║
╚══════════════════════════════════════════════════╝
```
