# ContentOS Claude Code Skills

Skills customized for the ContentOS project.

---

## Available Skills

| Skill | Command | Description |
|-------|---------|-------------|
| Test | `/test` | Run Jest/Playwright tests |
| Commit | `/commit` | Create conventional commit |
| PR | `/pr` | Create GitHub pull request |
| Explore | `/explore` | Explore codebase with AI |
| Build | `/build` | Production build |
| Lint | `/lint` | ESLint + Prettier |
| Generate API | `/generate-api` | Create API route |
| Generate Component | `/generate-component` | Create React component |
| DB Migrate | `/db-migrate` | Supabase migrations |
| Add Feature | `/add-feature` | Full feature implementation |

---

## Quick Reference

```bash
# Testing
/test                    # All unit tests
/test auth               # Auth tests only
/test --e2e              # E2E tests

# Git
/commit                  # Auto-commit
/pr                      # Create PR

# Code Quality
/build                   # Production build
/lint                    # Fix code style

# Development
/generate-api users      # New API route
/generate-component Card # New component
/explore "How does X?"   # Understand codebase
```

---

## Project Paths

| What | Path |
|------|------|
| Project Root | `/Users/santosh_work/Development/sm_automation` |
| Web App | `/Users/santosh_work/Development/sm_automation/web` |
| API Routes | `web/app/api/` |
| Components | `web/components/` |
| Database | `web/lib/supabase-db.ts` |
| Tests | `web/__tests__/`, `web/e2e/` |

---

## Generic Templates

For new projects, copy templates from:
```
.claude/skills-templates/
```

See `skills-templates/README.md` for customization guide.
