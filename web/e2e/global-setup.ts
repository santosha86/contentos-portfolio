/**
 * Playwright Global Setup
 *
 * NOTE: The actual setup is now done in global-setup.spec.ts
 * This file is kept for backwards compatibility with imports.
 *
 * The setup test (global-setup.spec.ts):
 * 1. Creates a test user
 * 2. Completes the full onboarding flow
 * 3. Saves authenticated state for other tests to use
 */

import { FullConfig } from '@playwright/test'
import fs from 'fs'
import path from 'path'

// Auth state storage path
const AUTH_STATE_DIR = './test-results/e2e/.auth'
const AUTH_STATE_PATH = path.join(AUTH_STATE_DIR, 'user.json')

// Export for use in tests that need to read test user info
export const getAuthStatePath = () => AUTH_STATE_PATH

export const getTestUser = () => {
  const testUserPath = path.join(AUTH_STATE_DIR, 'test-user.json')
  if (fs.existsSync(testUserPath)) {
    return JSON.parse(fs.readFileSync(testUserPath, 'utf-8'))
  }
  // Default fallback
  return {
    email: 'e2e-test@example.com',
    password: 'TestPassword123!',
    name: 'E2E Test User',
  }
}

// Global setup is now a no-op - actual setup happens in global-setup.spec.ts
async function globalSetup(config: FullConfig) {
  // Ensure auth state directory exists
  if (!fs.existsSync(AUTH_STATE_DIR)) {
    fs.mkdirSync(AUTH_STATE_DIR, { recursive: true })
  }
  console.log('🔐 Global setup initialized (actual setup runs in global-setup.spec.ts)')
}

export default globalSetup
