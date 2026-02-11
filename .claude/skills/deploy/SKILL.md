# Deploy Skill

Automated deployment workflow with pre-flight checks.

## Usage

```
/deploy [--env=production|staging] [--skip-tests] [--force]
```

## Arguments

- `--env`: Target environment (default: production)
- `--skip-tests`: Skip test suite (not recommended)
- `--force`: Force deploy even with warnings

## When to Use

- Deploy new features to production
- Deploy hotfixes
- Promote staging to production

## Pre-Flight Checklist

Before deploying, this skill verifies:

1. **Build Status**
   - [ ] `npm run build` succeeds
   - [ ] No TypeScript errors
   - [ ] No ESLint errors

2. **Test Status**
   - [ ] Unit tests pass (`npm test`)
   - [ ] E2E tests pass (`npm run test:e2e`)
   - [ ] Coverage above threshold

3. **Git Status**
   - [ ] Working directory clean
   - [ ] On correct branch (main for production)
   - [ ] Up to date with remote

4. **Security**
   - [ ] No secrets in code
   - [ ] Dependencies up to date
   - [ ] No critical vulnerabilities

## Instructions for Claude

When `/deploy` is invoked:

### Step 1: Pre-Flight Checks

```bash
# Check git status
git status

# Verify on main branch
git branch --show-current

# Check for uncommitted changes
git diff --stat
```

### Step 2: Run Build

```bash
npm run build
```

If build fails, stop and report errors.

### Step 3: Run Tests (unless --skip-tests)

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e
```

### Step 4: Security Check

```bash
# Check for vulnerabilities
npm audit --audit-level=high
```

### Step 5: Deploy

For Vercel (auto-deploy from git):

```bash
# Ensure latest is pushed
git push origin main
```

For manual deploy:

```bash
vercel --prod
```

### Step 6: Post-Deploy Verification

```bash
# Health check production URL
curl -s https://smautomation.vercel.app/api/health

# Verify critical pages load
curl -s -o /dev/null -w "%{http_code}" https://smautomation.vercel.app/login
```

### Step 7: Generate Release Notes

If deployment successful, generate release notes:

```markdown
## Release - [DATE]

### Changes
- [List of commits since last release]

### New Features
- [Features from commit messages]

### Bug Fixes
- [Fixes from commit messages]

### Breaking Changes
- [Any breaking changes]
```

## Output

```
> /deploy --env=production

🚀 Deploy to Production
==================================================

Pre-Flight Checks:
  ✅ Git: Clean working directory
  ✅ Git: On main branch
  ✅ Git: Up to date with origin
  ✅ Build: Successful
  ✅ Tests: 529 unit tests passing
  ✅ Tests: 155 E2E tests passing
  ✅ Security: No high vulnerabilities

Deploying...
  ✅ Pushed to origin/main
  ✅ Vercel build triggered

Post-Deploy:
  ✅ Health check: 200 OK
  ✅ Login page: 200 OK
  ✅ Dashboard: 200 OK

==================================================
✅ Deployment Successful!

Production URL: https://smautomation.vercel.app
Deployment ID: dpl_xxx
Time: 2m 34s
```

## Rollback

If issues detected post-deploy:

```bash
# Vercel instant rollback
vercel rollback

# Or revert commit
git revert HEAD
git push origin main
```

## Environment Variables

Ensure these are set in Vercel:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `CLAUDE_API_KEY`
- `TYPEFULLY_API_KEY`
- `GOOGLE_SHEET_ID`
- `GOOGLE_CREDENTIALS_FILE`
