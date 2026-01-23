# ContentOS Testing Guide

## Table of Contents

1. [Test Overview](#test-overview)
2. [Running Tests](#running-tests)
3. [Unit Tests](#unit-tests)
4. [E2E Tests](#e2e-tests)
5. [User Journey Tests](#user-journey-tests)
6. [Rate Limiting Considerations](#rate-limiting-considerations)
7. [Test Coverage](#test-coverage)

---

## Test Overview

ContentOS uses a comprehensive testing strategy:

| Test Type | Framework | Location | Purpose |
|-----------|-----------|----------|---------|
| Unit Tests | Jest | `__tests__/` | Test individual functions/modules |
| Integration Tests | Jest | `__tests__/api/` | Test API route logic |
| E2E Tests | Playwright | `e2e/` | Test full user workflows |
| User Journey Tests | Playwright | `e2e/phase2/user-journeys.spec.ts` | Test complete user experiences |

### Current Test Counts

- **Unit/Integration Tests**: 304 tests
- **E2E Auth Tests**: 21 tests
- **E2E Onboarding Tests**: 47 tests
- **User Journey Tests**: 18 tests

---

## Running Tests

### Quick Commands

```bash
# Run all unit tests
npm test

# Run unit tests with coverage
npm run test:coverage

# Run all E2E tests
npm run test:e2e

# Run E2E tests with single worker (recommended for API rate limits)
npx playwright test --workers=1

# Run specific test file
npx playwright test e2e/phase2/auth.spec.ts --workers=1

# Run tests in headed mode (see browser)
npx playwright test --headed --workers=1
```

### CI Pipeline

```bash
# Full test suite
npm run test:ci
```

---

## Unit Tests

### Structure

```
__tests__/
├── api/                          # API route tests
│   ├── content.test.ts
│   ├── pillars.test.ts
│   ├── schedule.test.ts
│   ├── stats.test.ts
│   └── voice.test.ts
├── lib/                          # Library tests
│   ├── sheets.test.ts
│   └── typefully.test.ts
└── phase2/                       # Phase 2 tests
    ├── api/
    │   ├── auth/
    │   │   ├── login.test.ts
    │   │   ├── logout.test.ts
    │   │   ├── me.test.ts
    │   │   └── register.test.ts
    │   └── onboarding/
    │       ├── complete.test.ts
    │       ├── persona.test.ts
    │       ├── profile.test.ts
    │       └── themes.test.ts
    └── lib/
        ├── auth.test.ts
        ├── onboarding.test.ts
        ├── sheets-auth.test.ts
        └── sheets-user-isolation.test.ts
```

### Key Test Files

**Auth Tests** (`__tests__/phase2/lib/auth.test.ts`)
- Password hashing and validation
- Session token generation
- Token validation logic

**Onboarding Tests** (`__tests__/phase2/lib/onboarding.test.ts`)
- Step navigation helpers
- Persona and theme validation
- Progress calculation

**User Isolation Tests** (`__tests__/phase2/lib/sheets-user-isolation.test.ts`)
- Multi-tenant data filtering
- User ID validation
- Cross-user data protection

---

## E2E Tests

### Structure

```
e2e/
├── fixtures/
│   └── auth.ts                   # Authentication fixtures
├── global-setup.ts               # Test user creation
└── phase2/
    ├── auth.spec.ts              # Authentication flow tests
    ├── onboarding.spec.ts        # Onboarding wizard tests
    └── user-journeys.spec.ts     # Complete user journey tests
```

### Authentication Fixtures

Tests use pre-authenticated state for efficiency:

```typescript
// e2e/fixtures/auth.ts
export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: AUTH_STATE_PATH,
    })
    const page = await context.newPage()
    await use(page)
    await context.close()
  },
})
```

### Global Setup

Creates a test user before E2E tests run:

```typescript
// e2e/global-setup.ts
async function globalSetup() {
  // Register test user
  // Save auth state to disk
  // Used by all authenticated tests
}
```

---

## User Journey Tests

These tests simulate complete user experiences:

### Journey 1: New User Complete Flow

```
Register → Profile → Persona → Themes → Context →
Schedule (skip) → Voice (skip) → Complete → Dashboard
```

Tests:
- Registration form submission
- Progress indicator visibility
- Navigation between steps
- Skip functionality
- Dashboard access after completion

### Journey 2: Returning User Resume

```
Register → Complete 2 steps → Logout →
Login → Resume at step 3
```

Tests:
- Session persistence
- Progress resumption
- Data preservation

### Journey 3: Error Recovery

Tests:
- Duplicate email registration
- Invalid login credentials
- Required field validation
- Back navigation with data preservation

### Journey 4: Accessibility

Tests:
- Keyboard navigation
- Focus indicators
- Form labels
- Screen reader compatibility

### Journey 5: Mobile Responsiveness

Tests:
- Form layout on mobile viewport (375px)
- Touch-friendly buttons
- Readable text

---

## Rate Limiting Considerations

### Google Sheets API Limits

| Limit | Value |
|-------|-------|
| Read requests | 60/minute/user |
| Write requests | 60/minute/user |

### Impact on E2E Tests

Each E2E test makes multiple API calls:
- Login: 2-3 reads
- Page load: 1-2 reads
- Form submission: 1-2 writes

### Strategies

**1. Single Worker Mode**
```bash
npx playwright test --workers=1
```

**2. Built-in Delays**
```typescript
// In user journey tests
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

await page.click('button[type="submit"]')
await delay(30000) // Wait 30 seconds between API calls
```

**3. Test Grouping**
Run related tests together, then wait:
```bash
npx playwright test e2e/phase2/auth.spec.ts --workers=1
sleep 60
npx playwright test e2e/phase2/onboarding.spec.ts --workers=1
```

**4. Production Database**
For full E2E coverage, consider a dedicated test database with higher API quotas.

### Recommended Test Sequence

```bash
# 1. Run unit tests (no API calls)
npm test

# 2. Run auth E2E tests
npx playwright test e2e/phase2/auth.spec.ts --workers=1

# 3. Wait for rate limit reset
sleep 60

# 4. Run onboarding E2E tests
npx playwright test e2e/phase2/onboarding.spec.ts --workers=1

# 5. Wait for rate limit reset
sleep 60

# 6. Run user journey tests (long delays built in)
npx playwright test e2e/phase2/user-journeys.spec.ts --workers=1
```

---

## Test Coverage

### Current Coverage Summary

| Category | Coverage |
|----------|----------|
| Overall | ~16% |
| lib/auth.ts | 86% |
| lib/onboarding.ts | 100% |
| app/api/schedule | 100% |
| app/api/stats | 100% |

### Coverage Report

```bash
npm run test:coverage
# View: test-results/unit/report.html
```

### Improving Coverage

Coverage is lower for files that:
1. Make external API calls (sheets.ts)
2. Require authentication (session.ts)
3. Are UI components (not covered by unit tests)

E2E tests provide coverage for these areas but aren't reflected in Jest coverage reports.

---

## Writing New Tests

### Unit Test Template

```typescript
// __tests__/phase2/lib/example.test.ts
import { functionToTest } from '@/lib/example'

describe('functionToTest', () => {
  it('should handle valid input', () => {
    const result = functionToTest('valid')
    expect(result).toBe(expected)
  })

  it('should handle edge cases', () => {
    expect(() => functionToTest(null)).toThrow()
  })
})
```

### E2E Test Template

```typescript
// e2e/phase2/example.spec.ts
import { test, expect } from '../fixtures/auth'

test.describe('Feature Name', () => {
  test('should do something', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/feature')
    await expect(authenticatedPage.locator('h1')).toHaveText('Feature')
  })
})
```

### User Journey Template

```typescript
// Include delays for rate limiting
test('complete user flow', async ({ page }) => {
  await page.goto('/start')
  await page.fill('input[name="field"]', 'value')
  await page.click('button[type="submit"]')
  await delay(30000) // Wait for rate limit

  await expect(page).toHaveURL('/next-step')
  // Continue flow...
})
```

---

## Troubleshooting

### "429 Too Many Requests"

- Run with single worker: `--workers=1`
- Add delays between tests
- Wait 60 seconds and retry

### "Test timeout"

Increase timeout:
```bash
npx playwright test --timeout=60000
```

Or in test file:
```typescript
test.setTimeout(60000)
```

### "Element not found"

- Check if rate limit caused page load failure
- Verify selector matches current UI
- Add wait for element:
```typescript
await page.waitForSelector('button', { timeout: 10000 })
```

### "Auth state not found"

Delete and regenerate:
```bash
rm -rf test-results/e2e/.auth
npx playwright test
```
