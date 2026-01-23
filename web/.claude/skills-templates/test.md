# test

Run project tests with appropriate configuration.

## Description
Automatically detects the test framework and runs tests with proper flags. Supports Jest, Vitest, Playwright, and pytest.

## Instructions

1. **Detect test framework** by checking:
   - `package.json` for `jest`, `vitest`, or `playwright`
   - `pytest.ini` or `pyproject.toml` for pytest

2. **Run appropriate command**:
   - Jest: `npm test -- --passWithNoTests`
   - Vitest: `npm test`
   - Playwright: `npx playwright test`
   - pytest: `pytest`

3. **Handle arguments**:
   - If user provides file pattern, pass it to test command
   - If user says "coverage", add coverage flag
   - If user says "watch", add watch flag

4. **Report results**:
   - Show pass/fail count
   - Highlight any failures
   - Suggest fixes if tests fail

## Parameters
- `pattern` (optional): Test file pattern (e.g., "auth" runs auth tests)
- `--coverage`: Run with coverage report
- `--watch`: Run in watch mode
- `--e2e`: Run E2E tests only

## Examples
```
/test                    # Run all unit tests
/test auth               # Run tests matching "auth"
/test --coverage         # Run with coverage
/test --e2e              # Run E2E tests
```

## Customization Points
```
- PROJECT_DIR: /path/to/project
- TEST_COMMAND: npm test
- E2E_COMMAND: npm run test:e2e
- COVERAGE_COMMAND: npm run test:coverage
- TEST_DIR: __tests__/
- E2E_DIR: e2e/
```

## Scope
**GENERIC TEMPLATE** - Copy and customize for your project
