/**
 * E2E Auth Fixtures for Playwright
 *
 * Provides authenticated page context for tests that require login.
 * Uses pre-authenticated state created by global-setup.ts.
 */

import { test as base, expect, Page, BrowserContext } from '@playwright/test'
import fs from 'fs'
import path from 'path'

// Auth state paths (must match global-setup.ts)
const AUTH_STATE_DIR = './test-results/e2e/.auth'
const AUTH_STATE_PATH = path.join(AUTH_STATE_DIR, 'user.json')
const TEST_USER_PATH = path.join(AUTH_STATE_DIR, 'test-user.json')

// Test user type
interface TestUser {
  email: string
  password: string
  name: string
}

/**
 * Get test user from saved file
 */
function getTestUser(): TestUser {
  if (fs.existsSync(TEST_USER_PATH)) {
    return JSON.parse(fs.readFileSync(TEST_USER_PATH, 'utf-8'))
  }
  // Fallback if file doesn't exist (should not happen after global setup)
  return {
    email: 'e2e-test@example.com',
    password: 'TestPassword123!',
    name: 'E2E Test User',
  }
}

/**
 * Extended test fixture that provides an authenticated page
 */
export const test = base.extend<{
  authenticatedPage: Page
  testUser: TestUser
}>({
  // Provide test user data to tests
  testUser: async ({}, use) => {
    await use(getTestUser())
  },

  // Provide an authenticated page using pre-saved storage state
  authenticatedPage: async ({ browser }, use) => {
    // Check if auth state exists
    if (!fs.existsSync(AUTH_STATE_PATH)) {
      throw new Error(
        'Auth state not found. Make sure global-setup.ts ran successfully.'
      )
    }

    // Create new context with the saved auth state
    const context = await browser.newContext({
      storageState: AUTH_STATE_PATH,
    })

    const page = await context.newPage()

    // Use the authenticated page
    await use(page)

    // Cleanup
    await context.close()
  },
})

export { expect }
export { getTestUser }
