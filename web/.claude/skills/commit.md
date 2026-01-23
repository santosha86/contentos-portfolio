# commit

Create a conventional commit for ContentOS.

## Description
Analyzes staged changes and creates a conventional commit with proper format.

## Instructions

1. **Check status**:
   ```bash
   cd /Users/santosh_work/Development/sm_automation/web
   git status --short
   git diff --staged --stat
   ```

2. **If nothing staged**, stage all:
   ```bash
   git add -A
   ```

3. **Determine commit type** from changes:
   - `feat`: New feature (new files in app/, components/)
   - `fix`: Bug fix
   - `docs`: Documentation (*.md files)
   - `refactor`: Code restructure
   - `test`: Test changes (__tests__/, e2e/)
   - `chore`: Config, dependencies

4. **Determine scope** from paths:
   - `auth`: app/api/auth/, lib/auth.ts
   - `api`: app/api/*
   - `ui`: components/, app/(dashboard)/
   - `db`: lib/supabase*, supabase/

5. **Create commit**:
   ```bash
   git commit -m "$(cat <<'EOF'
   <type>(<scope>): <description>

   <body>

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>
   EOF
   )"
   ```

## Examples
```
/commit                  # Auto-generate from changes
/commit "fix login bug"  # Use provided message
```

## ContentOS Scopes
`auth`, `api`, `ui`, `db`, `onboarding`, `content`, `pillars`, `voice`, `analytics`
