import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright configuration for ContentOS E2E tests
 *
 * Two project types:
 * 1. "setup" - Creates test user and completes onboarding (runs first)
 * 2. "authenticated" - Tests that need a logged-in user with completed onboarding
 * 3. "unauthenticated" - Tests for login/register pages (no pre-auth)
 *
 * @see https://playwright.dev/docs/test-configuration
 */

const authStatePath = './test-results/e2e/.auth/user.json'

export default defineConfig({
  testDir: './e2e',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code */
  forbidOnly: !!process.env.CI,
  /* Retry once to handle flaky tests */
  retries: process.env.CI ? 2 : 1,
  /* Reduce workers to avoid overloading dev server */
  workers: process.env.CI ? 1 : 3,
  /* Reporter to use */
  reporter: [
    ['html', { outputFolder: './test-results/e2e/html-report' }],
    ['json', { outputFile: './test-results/e2e/results.json' }],
    ['junit', { outputFile: './test-results/e2e/junit.xml' }],
    ['list'],
  ],
  /* Shared settings for all the projects below */
  use: {
    /* Base URL to use in actions like `await page.goto('/')` */
    baseURL: 'http://localhost:3001',
    /* Collect trace when retrying the failed test */
    trace: 'on-first-retry',
    /* Screenshot on every test */
    screenshot: 'on',
    /* Video on failure */
    video: 'on-first-retry',
  },
  /* Output folder for test artifacts */
  outputDir: './test-results/e2e/artifacts',
  /* Configure projects */
  projects: [
    // Setup project - creates authenticated user with completed onboarding
    {
      name: 'setup',
      testMatch: /global-setup\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    // Authenticated tests - dashboard, content, calendar, etc.
    {
      name: 'authenticated',
      use: {
        ...devices['Desktop Chrome'],
        // Load the saved authentication state
        storageState: authStatePath,
      },
      dependencies: ['setup'],
      // Only run tests that need authentication
      testMatch: [
        /dashboard\.spec\.ts/,
        /dashboard-agents\.spec\.ts/,
        /content\.spec\.ts/,
        /content-generation\.spec\.ts/,
        /navigation\.spec\.ts/,
        /pillars\.spec\.ts/,
        /settings\.spec\.ts/,
        /templates\.spec\.ts/,
        /workflow\.spec\.ts/,
        /calendar\.spec\.ts/,
        /topics\.spec\.ts/,
        /platform-strategy\.spec\.ts/,
      ],
    },
    // Unauthenticated tests - login, register, onboarding flow
    {
      name: 'unauthenticated',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      // Tests that should run without pre-existing auth
      testMatch: [
        /phase2\/auth\.spec\.ts/,
        /phase2\/onboarding\.spec\.ts/,
        /phase2\/user-journeys\.spec\.ts/,
        /priya-personal-brand\.spec\.ts/,
      ],
    },
  ],
  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npm run dev -- -p 3001',
    url: 'http://localhost:3001',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
})
