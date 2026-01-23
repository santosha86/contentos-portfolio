# test

Run ContentOS tests.

## Description
Runs Jest unit tests or Playwright E2E tests for ContentOS.

## Instructions

1. **Navigate to project**:
   ```bash
   cd /Users/santosh_work/Development/sm_automation/web
   ```

2. **Run tests based on arguments**:

   | Argument | Command |
   |----------|---------|
   | (none) | `npm test -- --passWithNoTests` |
   | `--coverage` | `npm run test:coverage` |
   | `--e2e` | `npm run test:e2e` |
   | `<pattern>` | `npm test -- --testPathPatterns="<pattern>"` |

3. **Report**: Pass/fail count, failures details

## Parameters
- `pattern`: Test file pattern (e.g., "auth", "content")
- `--coverage`: With coverage report
- `--e2e`: E2E tests only

## Examples
```
/test                    # All unit tests (210 expected)
/test auth               # Auth-related tests
/test --e2e              # Playwright E2E tests
```

## ContentOS Details
- **Unit**: Jest, `__tests__/`, 210/215 passing
- **E2E**: Playwright, `e2e/`
- **Config**: `jest.config.js`, `playwright.config.ts`
