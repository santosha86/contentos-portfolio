# Claude Code Skills

This directory contains custom skills for Claude Code to automate common tasks.

## All Available Skills

### Development (Frontend/Backend/TypeScript)
| Skill | Command | Description |
|-------|---------|-------------|
| Generate API | `/generate-api` | Create API route with authentication |
| Generate Component | `/generate-component` | Create React component with TypeScript |
| Add Feature | `/add-feature` | Full feature implementation workflow |
| TypeCheck | `/typecheck` | Run TypeScript type checking |
| Refactor | `/refactor` | Safe code refactoring with validation |
| Debug | `/debug` | Systematic debugging assistance |
| Build | `/build` | Production build verification |
| Lint | `/lint` | ESLint + Prettier formatting |

### Database
| Skill | Command | Description |
|-------|---------|-------------|
| DB Migrate | `/db-migrate` | Supabase database migrations |

### Testing & QA
| Skill | Command | Description |
|-------|---------|-------------|
| Test | `/test` | Run Jest unit tests and Playwright E2E |
| UAT Test | `/uat-test` | Visual regression screenshot testing |

### Git & Deployment
| Skill | Command | Description |
|-------|---------|-------------|
| Commit | `/commit` | Create conventional commits |
| PR | `/pr` | Create GitHub pull requests |
| Deploy | `/deploy` | Automated deployment with pre-flight checks |

### Code Review & Security
| Skill | Command | Description |
|-------|---------|-------------|
| Architecture Review | `/architecture-review` | Comprehensive code and architecture audit |
| Architecture Review Agent | `/architecture-review-agent` | Advanced autonomous multi-agent review |
| Security Testing | `/security-testing` | Security audit following OWASP guidelines |
| Security Testing Agent | `/security-testing-agent` | Advanced parallel vulnerability scanning |

### AI Content (Phase 4)
| Skill | Command | Description |
|-------|---------|-------------|
| Content Pipeline | `/content-pipeline` | AI multi-agent content generation orchestration |

### Exploration
| Skill | Command | Description |
|-------|---------|-------------|
| Explore | `/explore` | Codebase exploration and understanding |

## Skill Categories

### Architecture & Code Quality
| Command | Type | Time | Use Case |
|---------|------|------|----------|
| `/architecture-review` | Skill | ~10 min | Regular code reviews |
| `/architecture-review-agent` | Agent | ~20 min | Pre-release audits |

### Security & Compliance
| Command | Type | Time | Use Case |
|---------|------|------|----------|
| `/security-testing` | Skill | ~10 min | Quick security checks |
| `/security-testing-agent` | Agent | ~30 min | Comprehensive security audits |

### Content Generation (Phase 4)
| Command | Type | Time | Use Case |
|---------|------|------|----------|
| `/content-pipeline` | Skill | ~5 min | Generate week's content with AI agents |

### Testing & QA
| Command | Type | Time | Use Case |
|---------|------|------|----------|
| `/uat-test` | Skill | ~3 min | Visual regression screenshot testing |

### Deployment
| Command | Type | Time | Use Case |
|---------|------|------|----------|
| `/deploy` | Skill | ~5 min | Deploy with pre-flight checks |

## Skill vs Agent

| Feature | Skill | Agent |
|---------|-------|-------|
| Execution | Sequential | Parallel sub-agents |
| Speed | ~10 min | ~15-30 min (thorough) |
| Depth | Standard | Deep analysis |
| Background | No | Yes (can run in background) |
| Use Case | Quick reviews | Comprehensive audits |

## How to Use

1. In Claude Code, type the skill command (e.g., `/security-testing`)
2. Claude will follow the instructions in the skill file
3. Output will be generated as specified in the skill

## Quick Reference

### Architecture Reviews
```
/architecture-review                       # Simple review
/architecture-review-agent                 # Full multi-agent review
/architecture-review-agent --quick         # Fast scan
/architecture-review-agent --thorough      # Deep analysis
```

### Security Testing
```
/security-testing                          # Standard security audit
/security-testing --auth                   # Authentication focus
/security-testing --api                    # API security focus
/security-testing-agent                    # Full vulnerability scan
/security-testing-agent --quick            # Fast vulnerability scan
/security-testing-agent --thorough         # Deep security analysis
/security-testing-agent --pentest          # Penetration testing mode
/security-testing-agent --compliance       # Compliance-focused audit
```

## Directory Structure

```
.claude/
├── hooks.json                       # Auto-triggers for formatting, linting
├── settings.local.json              # Permissions configuration
└── skills/
    ├── README.md                    # This file
    ├── architecture-review.md       # Simple architecture review skill
    ├── architecture-review-agent.md # Multi-agent architecture review
    ├── security-testing.md          # Simple security testing skill
    ├── security-testing-agent.md    # Multi-agent security testing
    ├── content-pipeline/            # AI content generation
    │   └── SKILL.md
    ├── uat-test/                    # Visual regression testing
    │   └── SKILL.md
    ├── deploy/                      # Deployment automation
    │   └── SKILL.md
    ├── typecheck/                   # TypeScript type checking
    │   └── SKILL.md
    ├── refactor/                    # Code refactoring
    │   └── SKILL.md
    ├── debug/                       # Debugging assistance
    │   └── SKILL.md
    └── examples/
        └── run-architecture-review.md

web/.claude/skills/                  # Development skills (in web directory)
├── generate-api.md                  # API route generation
├── generate-component.md            # React component generation
├── add-feature.md                   # Full feature workflow
├── db-migrate.md                    # Database migrations
├── test.md                          # Testing
├── commit.md                        # Git commits
├── pr.md                            # Pull requests
├── build.md                         # Production build
├── lint.md                          # Linting
└── explore.md                       # Codebase exploration
```

## Hooks (Auto-Triggers)

Hooks in `.claude/hooks.json` run automatically:

| Hook | Event | Action |
|------|-------|--------|
| `auto-format-typescript` | After editing .ts/.tsx | Runs Prettier |
| `auto-lint-typescript` | After editing .ts/.tsx | Runs ESLint --fix |
| `block-env-file-edits` | Before editing .env* | Blocks with warning |
| `block-credentials-edits` | Before editing credentials*.json | Blocks edit |
| `warn-on-migration-edit` | Before editing migrations | Shows warning |

## MCP Servers

Configured in `.mcp.json`:

| Server | Purpose |
|--------|---------|
| `github` | PR reviews, issue tracking |
| `postgres` | Direct Supabase database queries |
| `filesystem` | Enhanced file operations |

## Report Templates

Located in `web/docs/templates/`:

| Template | Used By |
|----------|---------|
| `ARCHITECTURE_REVIEW_TEMPLATE.md` | Architecture review skills |
| `SECURITY_AUDIT_TEMPLATE.md` | Security testing skills |

## Generated Reports

Reports are saved to `web/docs/`:

| Report | Description |
|--------|-------------|
| `ARCHITECTURE_REVIEW_REPORT.md` | Latest architecture review |
| `SECURITY_AUDIT_REPORT.md` | Latest security audit |

## Adding New Skills

1. Create a new `.md` file in this directory
2. Follow the structure:
   - Title and description
   - Usage instructions
   - Step-by-step process
   - Output specifications

### Skill Structure Template

```markdown
# Skill Name

Brief description of what this skill does.

## Usage

\`\`\`
/skill-name [optional-args]
\`\`\`

## When to Use

- Scenario 1
- Scenario 2

## Instructions for Claude

1. Step 1
2. Step 2
3. Step 3

## Output

- What files are created
- What is displayed in chat
```

### Agent Structure Template

```markdown
# Agent Name

Description of the autonomous agent.

## Usage

\`\`\`
/agent-name [--mode]
\`\`\`

## Agent Architecture

[Diagram of sub-agents and flow]

## Sub-Agent Definitions

### Agent 1: Name
- Purpose
- Files to analyze
- Output format

### Agent 2: Name
...

## Execution Modes

### Quick Mode
...

### Thorough Mode
...

## Output Files

| File | Description |
|------|-------------|
```

## Scheduling Recommendations

| Review Type | Frequency | Command |
|-------------|-----------|---------|
| Quick Security | Daily | `/security-testing-agent --quick` |
| Full Security | Weekly | `/security-testing-agent --thorough` |
| Architecture | Monthly | `/architecture-review-agent` |
| Compliance | Quarterly | `/security-testing-agent --compliance` |

## CI/CD Integration

```yaml
# Example GitHub Actions workflow
name: Security & Architecture Review

on:
  schedule:
    - cron: '0 0 * * 0'  # Weekly
  workflow_dispatch:

jobs:
  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Security Audit
        run: claude-code --skill security-testing-agent --thorough

  architecture-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Architecture Review
        run: claude-code --skill architecture-review-agent
```
