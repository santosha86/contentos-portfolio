# Architecture Review Agent

An advanced autonomous agent for comprehensive architecture and security reviews.

## Usage

```
/architecture-review-agent
/architecture-review-agent --quick      # Fast scan (5-10 min)
/architecture-review-agent --thorough   # Deep analysis (15-20 min)
/architecture-review-agent --security   # Security-focused review
```

## Agent Overview

This agent spawns multiple parallel sub-agents to analyze different aspects of the codebase simultaneously, then consolidates findings into a comprehensive report.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                 Architecture Review Agent                    │
│                    (Orchestrator)                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Structure   │  │   Security   │  │    Code      │      │
│  │   Agent      │  │    Agent     │  │   Quality    │      │
│  │              │  │              │  │    Agent     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                 │                 │               │
│         ▼                 ▼                 ▼               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │    Test      │  │    API       │  │   Database   │      │
│  │   Coverage   │  │   Review     │  │    Review    │      │
│  │    Agent     │  │    Agent     │  │    Agent     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                             │
│                    ┌──────────────┐                        │
│                    │   Report     │                        │
│                    │  Generator   │                        │
│                    └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
```

## Agent Execution Instructions

When this agent is invoked, Claude should execute the following orchestration:

### Phase 1: Launch Parallel Analysis Agents (Background)

Launch these agents simultaneously using `run_in_background: true`:

**Agent 1: Structure Analysis**
```
Task: Analyze project structure and architecture patterns
- Explore directory organization
- Identify architectural patterns (MVC, layered, etc.)
- Review component relationships
- Check for circular dependencies
- Assess modularity and separation of concerns

Output: Structure findings with scores
```

**Agent 2: Security Analysis**
```
Task: Comprehensive security audit
- Review authentication implementation (lib/auth.ts, lib/session.ts)
- Check authorization patterns in API routes
- Scan for common vulnerabilities (OWASP Top 10)
- Review input validation
- Check for hardcoded secrets
- Assess session management
- Review database security (RLS, queries)

Output: Security findings with severity ratings
```

**Agent 3: Code Quality Analysis**
```
Task: Analyze code quality and patterns
- Check TypeScript strict mode usage
- Identify 'any' type usage
- Review error handling patterns
- Check for code duplication
- Assess naming conventions
- Review async/await patterns

Output: Code quality findings with examples
```

**Agent 4: Test Coverage Analysis**
```
Task: Analyze test infrastructure
- Count and categorize test files
- Identify untested critical paths
- Review test quality and patterns
- Check E2E test coverage
- Identify missing test scenarios

Output: Test coverage report with gaps
```

**Agent 5: API Review**
```
Task: Review all API routes
- Check authentication on all endpoints
- Review request validation
- Assess error response consistency
- Check for rate limiting
- Review response formats

Output: API audit findings
```

**Agent 6: Database Review**
```
Task: Analyze database layer
- Review schema design
- Check indexes and performance
- Assess query patterns
- Review migrations
- Check for N+1 queries

Output: Database findings
```

### Phase 2: Collect Results

Wait for all background agents to complete using `TaskOutput` with `block: true`.

### Phase 3: Generate Consolidated Report

Combine all agent findings into a single comprehensive report:

1. Calculate overall scores from each agent's findings
2. Consolidate security issues with severity ratings
3. Prioritize recommendations (P0-P3)
4. Generate action items
5. Create executive summary

### Phase 4: Output

1. Save full report to `web/docs/ARCHITECTURE_REVIEW_REPORT.md`
2. Display summary in chat with:
   - Overall score
   - Critical issues (P0)
   - Top 5 recommendations
   - Next steps

## Agent Prompts

### Structure Agent Prompt
```
You are analyzing the project structure of a Next.js application.

Tasks:
1. Use Glob to find all directories: **/*
2. Read package.json for dependencies
3. Read tsconfig.json for configuration
4. Analyze /app directory structure
5. Analyze /lib directory for utilities
6. Analyze /components directory

Evaluate:
- Is there clear separation of concerns?
- Are components organized logically?
- Is the lib folder well-structured?
- Are there any anti-patterns?

Return a JSON structure:
{
  "score": 1-10,
  "strengths": ["..."],
  "issues": [{"title": "...", "severity": "high|medium|low", "recommendation": "..."}],
  "summary": "..."
}
```

### Security Agent Prompt
```
You are a security auditor analyzing a Next.js application.

Critical files to review:
- lib/auth.ts - Authentication logic
- lib/session.ts - Session management
- middleware.ts - Route protection
- app/api/auth/* - Auth endpoints
- supabase/migrations/*.sql - Database schema

Security Checklist:
1. Password hashing (must be bcrypt 10+ rounds)
2. Session tokens (must be cryptographically random)
3. Cookie settings (httpOnly, secure, sameSite)
4. Rate limiting (check for brute-force protection)
5. CSRF protection (check for tokens)
6. Input validation (check all API routes)
7. SQL injection (check query patterns)
8. XSS prevention (check output encoding)
9. Authorization (check user isolation)
10. Secrets management (no hardcoded secrets)

For each issue found, rate severity:
- CRITICAL: Exploitable vulnerability
- HIGH: Security weakness
- MEDIUM: Best practice violation
- LOW: Minor improvement

Return a JSON structure:
{
  "score": 1-10,
  "criticalIssues": [...],
  "highIssues": [...],
  "mediumIssues": [...],
  "lowIssues": [...],
  "passedChecks": [...],
  "summary": "..."
}
```

### Code Quality Agent Prompt
```
You are analyzing code quality in a TypeScript Next.js application.

Tasks:
1. Search for 'any' type usage: Grep for ": any"
2. Check error handling: Grep for "catch" and review patterns
3. Look for console.log in production code
4. Check for TODO/FIXME comments
5. Review naming conventions
6. Check for magic strings/numbers

Evaluate each API route for:
- Consistent error responses
- Proper typing
- Error handling

Return a JSON structure:
{
  "score": 1-10,
  "typeIssues": [...],
  "errorHandlingIssues": [...],
  "styleIssues": [...],
  "summary": "..."
}
```

### Test Coverage Agent Prompt
```
You are analyzing test coverage in a Next.js application.

Tasks:
1. Find all test files: Glob **/*.test.ts, **/*.spec.ts
2. Categorize tests (unit, integration, e2e)
3. List tested modules vs untested
4. Review test quality (assertions, mocks)

Critical paths that MUST be tested:
- Authentication flow
- Authorization checks
- API CRUD operations
- Session management
- Password reset flow

Return a JSON structure:
{
  "score": 1-10,
  "unitTestCount": X,
  "e2eTestCount": X,
  "testedModules": [...],
  "untestedModules": [...],
  "coverageGaps": [...],
  "summary": "..."
}
```

### API Review Agent Prompt
```
You are auditing all API routes in a Next.js application.

Tasks:
1. Find all API routes: Glob app/api/**/*.ts
2. For each route, check:
   - Authentication check present?
   - Input validation present?
   - Error handling consistent?
   - Response format standardized?

Common issues to flag:
- Missing auth check
- No input validation
- Generic error messages
- Inconsistent response format
- No rate limiting

Return a JSON structure:
{
  "score": 1-10,
  "totalRoutes": X,
  "protectedRoutes": X,
  "unprotectedRoutes": [...],
  "validationIssues": [...],
  "recommendations": [...],
  "summary": "..."
}
```

### Database Review Agent Prompt
```
You are reviewing the database layer of a Next.js + Supabase application.

Tasks:
1. Read migration files: supabase/migrations/*.sql
2. Review database client: lib/supabase.ts, lib/supabase-db.ts
3. Check for:
   - Proper indexes
   - Foreign key constraints
   - RLS policies
   - Query efficiency

Issues to flag:
- Missing indexes on frequently queried columns
- N+1 query patterns
- Missing RLS policies
- Unparameterized queries

Return a JSON structure:
{
  "score": 1-10,
  "tables": X,
  "indexes": [...],
  "rlsPolicies": [...],
  "performanceIssues": [...],
  "securityIssues": [...],
  "summary": "..."
}
```

## Execution Modes

### Quick Mode (--quick)
- Run only: Security Agent, API Review Agent
- Skip: Deep code analysis, test coverage details
- Time: ~5-10 minutes

### Thorough Mode (--thorough) [Default]
- Run all 6 agents in parallel
- Deep analysis of each area
- Time: ~15-20 minutes

### Security Mode (--security)
- Run: Security Agent (enhanced), API Review Agent, Database Review Agent
- Focus on vulnerabilities and compliance
- Time: ~10-15 minutes

## Output Files

| File | Description |
|------|-------------|
| `web/docs/ARCHITECTURE_REVIEW_REPORT.md` | Full consolidated report |
| `web/docs/reviews/security-audit-[date].md` | Security-specific findings |
| `web/docs/reviews/api-audit-[date].md` | API audit details |

## Scheduling Recommendations

| Review Type | Frequency | Trigger |
|-------------|-----------|---------|
| Quick | Weekly | Before sprint planning |
| Thorough | Monthly | Before releases |
| Security | Quarterly | Compliance requirements |
| Ad-hoc | As needed | After major changes |

## Integration with CI/CD

This agent can be triggered in CI pipelines:

```yaml
# .github/workflows/architecture-review.yml
name: Architecture Review
on:
  schedule:
    - cron: '0 0 * * 0'  # Weekly on Sunday
  workflow_dispatch:

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Architecture Review
        run: |
          # Trigger Claude Code review
          claude-code --skill architecture-review-agent --quick
```

## Sample Output Summary

```
╔══════════════════════════════════════════════════════════════╗
║           ARCHITECTURE REVIEW COMPLETE                       ║
╠══════════════════════════════════════════════════════════════╣
║  Overall Score: 72/100 (GOOD)                               ║
║                                                              ║
║  Category Scores:                                           ║
║  ├── Architecture Design:  8/10  ████████░░                 ║
║  ├── Security:             6/10  ██████░░░░  ⚠️              ║
║  ├── Code Quality:         7/10  ███████░░░                 ║
║  ├── Test Coverage:        7/10  ███████░░░                 ║
║  ├── API Design:           8/10  ████████░░                 ║
║  └── Database:             8/10  ████████░░                 ║
║                                                              ║
║  Critical Issues (P0): 3                                    ║
║  ├── Session validation O(n) performance                    ║
║  ├── No rate limiting on login                              ║
║  └── Missing CSRF protection                                ║
║                                                              ║
║  Report: web/docs/ARCHITECTURE_REVIEW_REPORT.md             ║
╚══════════════════════════════════════════════════════════════╝
```
