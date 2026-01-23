/**
 * Playwright Global Setup
 *
 * Creates a test user and saves authenticated state before all tests.
 * This reduces API calls and avoids quota limits.
 */

import { chromium, FullConfig } from '@playwright/test'
import fs from 'fs'
import path from 'path'

// Test user credentials - unique per test run
const TEST_USER = {
  email: `e2e-test-${Date.now()}@example.com`,
  password: 'TestPassword123!',
  name: 'E2E Test User',
}

// Auth state storage path
const AUTH_STATE_DIR = './test-results/e2e/.auth'
const AUTH_STATE_PATH = path.join(AUTH_STATE_DIR, 'user.json')

// Export for use in tests
export const getTestUser = () => TEST_USER
export const getAuthStatePath = () => AUTH_STATE_PATH

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use?.baseURL || 'http://localhost:3001'

  console.log('🔐 Global Setup: Creating authenticated test user...')

  // Ensure auth state directory exists
  if (!fs.existsSync(AUTH_STATE_DIR)) {
    fs.mkdirSync(AUTH_STATE_DIR, { recursive: true })
  }

  // Launch browser
  const browser = await chromium.launch()
  const context = await browser.newContext()
  const page = await context.newPage()

  try {
    // Try to register a new user
    const registerResponse = await page.request.post(`${baseURL}/api/auth/register`, {
      data: {
        email: TEST_USER.email,
        password: TEST_USER.password,
        name: TEST_USER.name,
      },
    })

    if (registerResponse.ok()) {
      console.log('✅ Test user registered successfully')
    } else if (registerResponse.status() === 409) {
      // User already exists, try to login
      console.log('ℹ️ Test user exists, logging in...')
      const loginResponse = await page.request.post(`${baseURL}/api/auth/login`, {
        data: {
          email: TEST_USER.email,
          password: TEST_USER.password,
        },
      })

      if (!loginResponse.ok()) {
        throw new Error(`Login failed: ${await loginResponse.text()}`)
      }
      console.log('✅ Logged in successfully')
    } else {
      throw new Error(`Registration failed: ${await registerResponse.text()}`)
    }

    // Verify authentication works
    const meResponse = await page.request.get(`${baseURL}/api/auth/me`)
    if (!meResponse.ok()) {
      throw new Error('Failed to verify authentication')
    }
    console.log('✅ Authentication verified')

    // Save storage state (cookies)
    await context.storageState({ path: AUTH_STATE_PATH })
    console.log(`✅ Auth state saved to ${AUTH_STATE_PATH}`)

    // Also save test user info for tests to use
    const testUserPath = path.join(AUTH_STATE_DIR, 'test-user.json')
    fs.writeFileSync(testUserPath, JSON.stringify(TEST_USER, null, 2))

  } catch (error) {
    console.error('❌ Global setup failed:', error)
    throw error
  } finally {
    await browser.close()
  }
}

export default globalSetup
