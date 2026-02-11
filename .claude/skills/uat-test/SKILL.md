# UAT Test Skill

Capture screenshots and perform visual regression testing for User Acceptance Testing.

## Usage

```
/uat-test [--pages=all|auth|dashboard] [--viewports=desktop,mobile,tablet] [--compare]
```

## Arguments

- `--pages`: Which pages to test
  - `all` (default): All pages
  - `auth`: Login, register only
  - `dashboard`: Authenticated pages only
  - `onboarding`: 7-step onboarding flow
- `--viewports`: Screen sizes to capture
  - `desktop` (1440x900)
  - `mobile` (375x667)
  - `tablet` (768x1024)
- `--compare`: Compare with previous screenshots

## When to Use

- Before production deployments
- After UI changes
- During QA review cycles
- After major feature implementations

## Instructions for Claude

When `/uat-test` is invoked:

### Step 1: Ensure Dev Server Running

```bash
# Check if dev server is running
curl -s http://localhost:3000 > /dev/null || npm run dev &
```

### Step 2: Run Screenshot Capture Script

```bash
npx tsx scripts/capture-uat-screenshots.ts
```

### Step 3: Analyze Screenshots

For each captured screenshot:

1. **Load the image** using the Read tool
2. **Visual inspection** - Check for:
   - Layout issues (overlapping elements, misalignment)
   - Responsive design problems
   - Missing or broken images
   - Text truncation
   - Color/contrast issues
   - Card height inconsistencies
   - Button alignment

### Step 4: Generate Report

Create a UAT report with:

| Page | Desktop | Mobile | Tablet | Issues |
|------|---------|--------|--------|--------|
| Login | ✅ | ✅ | ✅ | None |
| Dashboard | ✅ | ⚠️ | ✅ | Sidebar overlap on mobile |

### Step 5: Compare (if --compare)

If previous screenshots exist:
1. Compare pixel differences
2. Highlight changed areas
3. Flag unexpected changes

## Pages Tested

### Public Pages
- `/login` - Login page
- `/register` - Registration page

### Authenticated Pages
- `/` - Dashboard
- `/topics` - Topic management
- `/content` - Content calendar
- `/calendar` - Calendar view
- `/analytics` - Analytics dashboard
- `/templates` - Content templates
- `/pillars` - Theme/pillar management
- `/settings` - User settings

### Onboarding Pages
- `/onboarding/profile` - Step 1
- `/onboarding/persona` - Step 2
- `/onboarding/themes` - Step 3
- `/onboarding/context` - Step 4
- `/onboarding/schedule` - Step 5
- `/onboarding/voice` - Step 6
- `/onboarding/complete` - Step 7

## Output

Screenshots saved to: `./test-results/uat-screenshots/`

Files:
- `01-login.png`
- `02-register.png`
- `10-dashboard.png`
- `mobile-10-dashboard.png`
- `tablet-10-dashboard.png`
- etc.

## Example

```
> /uat-test --pages=dashboard --viewports=desktop,mobile

🎯 UAT Screenshot Capture
==================================================

📸 Capturing Dashboard Pages...
  ✓ Desktop: / (dashboard)
  ✓ Desktop: /topics
  ✓ Desktop: /content
  ✓ Mobile: / (dashboard)
  ✓ Mobile: /content

📊 Visual Analysis:
  ✅ Dashboard: No issues found
  ✅ Topics: No issues found
  ⚠️ Content (mobile): Filter buttons wrap unexpectedly

📁 Screenshots saved to: ./test-results/uat-screenshots/
   Total: 5 screenshots

Issues Found: 1
- Content page (mobile): Filter buttons need responsive adjustment
```
