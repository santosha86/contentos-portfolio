# Claude Code Advanced Features Guide

> **Purpose:** This guide explains advanced Claude Code features (Skills, Hooks, Agents, MCP) and how to use them effectively for faster development with less token consumption.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Skills](#2-skills)
3. [Hooks](#3-hooks)
4. [Agents & Subagents](#4-agents--subagents)
5. [MCP Servers](#5-mcp-servers)
6. [Project Structure](#6-project-structure)
7. [Generic vs Project-Specific](#7-generic-vs-project-specific)
8. [Reusing Across Projects](#8-reusing-across-projects)
9. [Best Practices](#9-best-practices)

---

## 1. Overview

### What Are These Features?

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLAUDE CODE ARCHITECTURE                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │  SKILLS  │    │  HOOKS   │    │  AGENTS  │    │   MCP    │  │
│  │          │    │          │    │          │    │          │  │
│  │ Reusable │    │  Auto-   │    │ Parallel │    │ External │  │
│  │ Commands │    │ triggers │    │  Workers │    │  Tools   │  │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘    └────┬─────┘  │
│       │               │               │               │         │
│       └───────────────┴───────────────┴───────────────┘         │
│                           │                                      │
│                    ┌──────▼──────┐                               │
│                    │ CLAUDE CODE │                               │
│                    │   (Main)    │                               │
│                    └─────────────┘                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Benefits

| Feature | Saves | How |
|---------|-------|-----|
| **Skills** | Time + Tokens | Pre-defined workflows, no re-explaining |
| **Hooks** | Manual effort | Auto-run tasks on events |
| **Agents** | Time | Parallel execution |
| **MCP** | Context switches | Direct tool integration |

---

## 2. Skills

### What Are Skills?

Skills are **reusable command workflows** that Claude can execute. Instead of explaining a task every time, you invoke it with `/skillname`.

### How Skills Work

```
┌─────────────────────────────────────────────────────────────────┐
│                      SKILL EXECUTION FLOW                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  User types: /test                                               │
│       │                                                          │
│       ▼                                                          │
│  ┌─────────────────────┐                                         │
│  │ Claude reads skill  │◄── .claude/skills/test.md               │
│  │ definition file     │                                         │
│  └──────────┬──────────┘                                         │
│             │                                                    │
│             ▼                                                    │
│  ┌─────────────────────┐                                         │
│  │ Claude follows the  │                                         │
│  │ instructions in the │                                         │
│  │ skill file          │                                         │
│  └──────────┬──────────┘                                         │
│             │                                                    │
│             ▼                                                    │
│  ┌─────────────────────┐                                         │
│  │ Executes commands,  │                                         │
│  │ reports results     │                                         │
│  └─────────────────────┘                                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Skill File Structure

```markdown
# Skill Name

## Description
What this skill does (1-2 sentences)

## Instructions
Step-by-step instructions for Claude to follow

## Parameters (optional)
- `param1`: Description
- `param2`: Description

## Examples
Example invocations
```

### Where Skills Are Stored

```
project/
├── .claude/
│   └── skills/           # Project-specific skills
│       ├── test.md
│       ├── deploy.md
│       └── generate-api.md
│
~/.claude/
└── skills/               # Global skills (all projects)
    ├── commit.md
    └── pr.md
```

### Invoking Skills

```bash
# Simple invocation
/test

# With arguments
/generate-api users

# With options
/deploy --env=production
```

---

## 3. Hooks

### What Are Hooks?

Hooks are **automatic triggers** that run shell commands when certain events occur.

### Hook Events

| Event | When It Fires |
|-------|---------------|
| `pre-tool-use` | Before any tool is used |
| `post-tool-use` | After any tool is used |
| `pre-edit` | Before file is edited |
| `post-edit` | After file is edited |
| `notification` | When Claude wants to notify |

### How Hooks Work

```
┌─────────────────────────────────────────────────────────────────┐
│                       HOOK EXECUTION FLOW                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Claude edits file.ts                                            │
│       │                                                          │
│       ▼                                                          │
│  ┌─────────────────────┐                                         │
│  │ post-edit hook      │                                         │
│  │ triggers            │                                         │
│  └──────────┬──────────┘                                         │
│             │                                                    │
│             ▼                                                    │
│  ┌─────────────────────┐                                         │
│  │ npx prettier        │◄── Defined in settings.json             │
│  │ --write file.ts     │                                         │
│  └──────────┬──────────┘                                         │
│             │                                                    │
│             ▼                                                    │
│  ┌─────────────────────┐                                         │
│  │ File is auto-       │                                         │
│  │ formatted           │                                         │
│  └─────────────────────┘                                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Hook Configuration

Hooks are configured in `.claude/settings.local.json`:

```json
{
  "hooks": {
    "post-edit": [
      {
        "pattern": "*.ts",
        "command": "npx prettier --write $FILE"
      },
      {
        "pattern": "*.tsx",
        "command": "npx prettier --write $FILE"
      }
    ],
    "pre-tool-use": [
      {
        "tool": "Bash",
        "pattern": "git commit*",
        "command": "npm run lint"
      }
    ]
  }
}
```

### Available Variables in Hooks

| Variable | Description |
|----------|-------------|
| `$FILE` | The file being operated on |
| `$TOOL` | The tool being used |
| `$CWD` | Current working directory |

---

## 4. Agents & Subagents

### What Are Agents?

Agents are **specialized workers** that Claude can spawn to handle specific tasks. They run in parallel and return results.

### Agent Types

| Agent Type | Use Case | Tools Available |
|------------|----------|-----------------|
| `general-purpose` | Complex multi-step tasks | All tools |
| `Explore` | Codebase exploration | Glob, Grep, Read |
| `Plan` | Architecture planning | All tools |
| `claude-code-guide` | Claude Code questions | Read, WebFetch |

### How Agents Work

```
┌─────────────────────────────────────────────────────────────────┐
│                    PARALLEL AGENT EXECUTION                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  User: "Find all API routes and check for auth"                  │
│       │                                                          │
│       ▼                                                          │
│  ┌─────────────────────┐                                         │
│  │   MAIN CLAUDE       │                                         │
│  │   (Orchestrator)    │                                         │
│  └──────────┬──────────┘                                         │
│             │                                                    │
│     ┌───────┴───────┐                                            │
│     │ Spawns agents │                                            │
│     └───────┬───────┘                                            │
│             │                                                    │
│    ┌────────┼────────┐                                           │
│    ▼        ▼        ▼                                           │
│ ┌──────┐ ┌──────┐ ┌──────┐                                       │
│ │Agent1│ │Agent2│ │Agent3│  ◄── Running in PARALLEL              │
│ │Find  │ │Find  │ │Check │                                       │
│ │routes│ │auth  │ │tests │                                       │
│ └──┬───┘ └──┬───┘ └──┬───┘                                       │
│    │        │        │                                           │
│    └────────┼────────┘                                           │
│             ▼                                                    │
│  ┌─────────────────────┐                                         │
│  │ Results combined    │                                         │
│  │ by main Claude      │                                         │
│  └─────────────────────┘                                         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### When to Use Agents

```
┌─────────────────────────────────────────────────────────────────┐
│                    AGENT DECISION TREE                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Is the task...                                                  │
│       │                                                          │
│       ├── Simple file read/edit? ──► DO NOT use agent            │
│       │                                                          │
│       ├── Open-ended exploration? ──► USE Explore agent          │
│       │   "How does auth work?"                                  │
│       │                                                          │
│       ├── Architecture planning? ──► USE Plan agent              │
│       │   "Design user system"                                   │
│       │                                                          │
│       ├── Multiple independent tasks? ──► USE parallel agents    │
│       │   "Check 5 different APIs"                               │
│       │                                                          │
│       └── Claude Code question? ──► USE claude-code-guide        │
│           "How do hooks work?"                                   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Agent Invocation Example

```typescript
// Claude internally uses Task tool like this:
Task({
  subagent_type: "Explore",
  prompt: "Find all API routes that handle authentication",
  description: "Find auth API routes"
})
```

---

## 5. MCP Servers

### What Are MCP Servers?

MCP (Model Context Protocol) servers are **external integrations** that extend Claude's capabilities.

### Common MCP Servers

| Server | Capability |
|--------|------------|
| `mcp-github` | GitHub API access |
| `mcp-postgres` | Direct database queries |
| `mcp-slack` | Slack messaging |
| `mcp-filesystem` | Enhanced file operations |

### MCP Configuration

```json
// .claude/mcp.json
{
  "servers": {
    "github": {
      "command": "npx",
      "args": ["@anthropic/mcp-github"],
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    },
    "postgres": {
      "command": "npx",
      "args": ["@anthropic/mcp-postgres"],
      "env": {
        "DATABASE_URL": "${DATABASE_URL}"
      }
    }
  }
}
```

---

## 6. Project Structure

### Recommended Claude Code Setup

```
project/
├── .claude/
│   ├── settings.local.json    # Permissions, hooks
│   ├── mcp.json               # MCP server config (if needed)
│   └── skills/                # Project-specific skills
│       ├── test.md
│       ├── deploy.md
│       ├── generate-api.md
│       └── generate-component.md
│
├── CLAUDE.md                  # Project context for Claude
│
└── docs/
    ├── CLAUDE_CODE_GUIDE.md   # This file
    └── ...
```

### Global Setup (Reusable)

```
~/.claude/
├── settings.json              # Global permissions
└── skills/                    # Global skills (all projects)
    ├── commit.md
    ├── pr.md
    ├── explore.md
    └── lint.md
```

---

## 7. Generic vs Project-Specific

### Generic Skills (Reusable Across All Projects)

| Skill | Purpose | Location |
|-------|---------|----------|
| `/commit` | Create conventional commit | `~/.claude/skills/` |
| `/pr` | Create pull request | `~/.claude/skills/` |
| `/explore` | Explore any codebase | `~/.claude/skills/` |
| `/test` | Run tests (auto-detects framework) | `~/.claude/skills/` |
| `/lint` | Run linting | `~/.claude/skills/` |
| `/build` | Build project | `~/.claude/skills/` |

### Project-Specific Skills (ContentOS)

| Skill | Purpose | Location |
|-------|---------|----------|
| `/generate-api` | Create API route with auth | `.claude/skills/` |
| `/generate-component` | Create UI component | `.claude/skills/` |
| `/db-migrate` | Run Supabase migrations | `.claude/skills/` |
| `/add-pillar` | Add content pillar | `.claude/skills/` |

---

## 8. Reusing Across Projects

### Step 1: Identify Reusable Patterns

```
┌─────────────────────────────────────────────────────────────────┐
│                  REUSABILITY DECISION MATRIX                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Is this skill/hook...                                           │
│       │                                                          │
│       ├── Technology agnostic?                                   │
│       │   ✓ Git operations ──────────────► GENERIC               │
│       │   ✓ Code exploration ────────────► GENERIC               │
│       │   ✗ Next.js specific ────────────► PROJECT-SPECIFIC      │
│       │                                                          │
│       ├── Framework specific?                                    │
│       │   ✓ React components ────────────► TEMPLATE (customize)  │
│       │   ✓ API routes ──────────────────► TEMPLATE (customize)  │
│       │                                                          │
│       └── Business logic specific?                               │
│           ✓ Content pillars ─────────────► PROJECT-SPECIFIC      │
│           ✓ User onboarding ─────────────► PROJECT-SPECIFIC      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Step 2: Create Template Skills

For semi-reusable skills, create templates with placeholders:

```markdown
# Generate API Route

## Parameters
- `name`: Route name (e.g., "users")
- `methods`: HTTP methods (default: GET, POST)

## Instructions
1. Create route at `app/api/{name}/route.ts`
2. Add authentication check using project's auth pattern
3. Follow project's error handling conventions

## Template Variables (Customize per project)
- Auth import: `@/lib/session`
- DB import: `@/lib/supabase-db`
- Error format: `{ error: string }`
```

### Step 3: Copy and Customize

When starting a new project:

```bash
# Copy generic skills
cp -r ~/.claude/skills/ new-project/.claude/skills/

# Copy template skills and customize
cp template-skills/generate-api.md new-project/.claude/skills/
# Edit to match project structure
```

---

## 9. Best Practices

### DO's

| Practice | Benefit |
|----------|---------|
| Use skills for repeated tasks | Saves tokens, ensures consistency |
| Use Explore agent for codebase questions | Thorough search, less back-and-forth |
| Use parallel agents for independent tasks | Faster execution |
| Keep CLAUDE.md updated | Better context for Claude |
| Use hooks for formatting | Auto-clean code |

### DON'Ts

| Anti-Pattern | Why |
|--------------|-----|
| Agent for simple file reads | Overhead not worth it |
| Complex hooks that can fail | Blocks Claude's work |
| Too many project-specific skills | Hard to maintain |
| Forgetting to update CLAUDE.md | Claude loses context |

### Token Optimization

```
┌─────────────────────────────────────────────────────────────────┐
│                    TOKEN OPTIMIZATION TIPS                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. SKILLS save re-explaining tasks                              │
│     ┌─────────────────────────────────────────────┐              │
│     │ Without: "Please run tests, make sure to    │              │
│     │          use --coverage flag and ignore     │ ~50 tokens   │
│     │          e2e tests..."                      │              │
│     ├─────────────────────────────────────────────┤              │
│     │ With:    /test                              │ ~2 tokens    │
│     └─────────────────────────────────────────────┘              │
│                                                                  │
│  2. EXPLORE AGENT reduces back-and-forth                         │
│     ┌─────────────────────────────────────────────┐              │
│     │ Without: Multiple Grep/Read calls,          │              │
│     │          asking follow-up questions         │ ~500 tokens  │
│     ├─────────────────────────────────────────────┤              │
│     │ With:    Single Explore agent call          │ ~100 tokens  │
│     └─────────────────────────────────────────────┘              │
│                                                                  │
│  3. CLAUDE.md provides instant context                           │
│     ┌─────────────────────────────────────────────┐              │
│     │ Without: Explaining project structure       │              │
│     │          every session                      │ ~200 tokens  │
│     ├─────────────────────────────────────────────┤              │
│     │ With:    Claude reads CLAUDE.md auto        │ ~0 tokens    │
│     └─────────────────────────────────────────────┘              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Reference Card

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLAUDE CODE QUICK REFERENCE                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  SKILLS                                                          │
│  ───────                                                         │
│  /test          Run project tests                                │
│  /commit        Create conventional commit                       │
│  /pr            Create pull request                              │
│  /explore       Explore codebase                                 │
│  /generate-api  Create new API route (project-specific)          │
│                                                                  │
│  AGENTS (Claude uses internally)                                 │
│  ──────                                                          │
│  Explore        Codebase exploration                             │
│  Plan           Architecture planning                            │
│  general-purpose Complex tasks                                   │
│                                                                  │
│  COMMANDS                                                        │
│  ────────                                                        │
│  /help          Show help                                        │
│  /clear         Clear conversation                               │
│  /compact       Summarize and compact context                    │
│  /config        Edit settings                                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Next Steps

1. Review the skills in `.claude/skills/`
2. Try invoking them with `/skillname`
3. Customize for your workflow
4. Create new skills as patterns emerge

---

*Last Updated: 2026-01-20*
