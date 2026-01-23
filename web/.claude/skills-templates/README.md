# Claude Code Skills Templates

> **Purpose:** Generic skill templates that can be copied and customized for any project.

---

## Available Templates

| Template | Purpose | Customization Level |
|----------|---------|---------------------|
| `test.md` | Run project tests | Low - change paths |
| `commit.md` | Create git commits | None - works as-is |
| `pr.md` | Create pull requests | Low - change base branch |
| `explore.md` | Explore codebase | None - works as-is |
| `build.md` | Build for production | Low - change commands |
| `lint.md` | Run linting | Low - change commands |
| `generate-api.md` | Create API route | High - change imports/patterns |

---

## How to Use

### For a New Project

```bash
# 1. Create skills folder in your project
mkdir -p /path/to/new-project/.claude/skills

# 2. Copy all templates
cp /path/to/skills-templates/*.md /path/to/new-project/.claude/skills/

# 3. Customize each skill file:
#    - Update PROJECT_DIR paths
#    - Update commands for your framework
#    - Update imports for your codebase
```

### Customization Guide

Each template has a `## Customization Points` section listing what to change:

```markdown
## Customization Points
- PROJECT_DIR: /path/to/project     ← Change this
- TEST_COMMAND: npm test            ← Change if different
- DB_IMPORT: { db } from "@/lib/db" ← Change for your DB
```

---

## Quick Setup for Common Stacks

### Next.js + Supabase (like ContentOS)
```
- API_DIR: app/api/
- DB_IMPORT: { supabaseDb } from "@/lib/supabase-db"
- AUTH_IMPORT: { getCurrentUser } from "@/lib/session"
- BUILD_COMMAND: npm run build
- TEST_COMMAND: npm test
```

### Express + PostgreSQL
```
- API_DIR: src/routes/
- DB_IMPORT: { db } from "./db"
- AUTH_IMPORT: { requireAuth } from "./middleware/auth"
- BUILD_COMMAND: npm run build
- TEST_COMMAND: npm test
```

### Django + PostgreSQL
```
- API_DIR: api/views/
- DB_IMPORT: from django.db import models
- AUTH_IMPORT: from rest_framework.permissions import IsAuthenticated
- BUILD_COMMAND: python manage.py collectstatic
- TEST_COMMAND: python manage.py test
```

---

## Template Structure

Every skill template follows this structure:

```markdown
# skill-name

Short description.

## Description
Longer description of what the skill does.

## Instructions
Step-by-step instructions for Claude to follow.

## Parameters
- `param1`: Description
- `--flag`: Description

## Examples
/skill-name arg1 --flag

## Customization Points
- VARIABLE: default_value

## Scope
GENERIC TEMPLATE - Copy and customize
```

---

## Creating New Templates

1. Start with an existing template
2. Identify what's project-specific vs generic
3. Add `## Customization Points` section
4. Test in a real project
5. Add to this folder

---

*These templates are from the ContentOS project. Copy the entire folder to reuse.*
