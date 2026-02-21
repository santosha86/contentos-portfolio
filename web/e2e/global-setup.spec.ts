/**
 * Global Setup Test
 *
 * This test runs FIRST before all other tests.
 * It creates a test user, completes onboarding, and saves the auth state.
 * Other tests then load this auth state to run as an authenticated user.
 */

import { test as setup, expect } from '@playwright/test'
import fs from 'fs'
import path from 'path'

// Auth state storage path
const AUTH_STATE_DIR = './test-results/e2e/.auth'
const AUTH_STATE_PATH = path.join(AUTH_STATE_DIR, 'user.json')

// Test user - unique email to avoid conflicts
const TEST_USER = {
  email: `e2e-authenticated-${Date.now()}@test.com`,
  password: 'TestPassword123!',
  name: 'E2E Authenticated User',
}

setup('create authenticated user with completed onboarding', async ({ page }) => {
  // Increase timeout for this setup test
  setup.setTimeout(120000)
  // Ensure auth state directory exists
  if (!fs.existsSync(AUTH_STATE_DIR)) {
    fs.mkdirSync(AUTH_STATE_DIR, { recursive: true })
  }

  console.log('🔐 Creating test user:', TEST_USER.email)

  // Step 1: Register via UI to get proper browser cookies
  await page.goto('/register')
  await page.waitForLoadState('networkidle')

  // Fill registration form using IDs from the actual page
  await page.fill('#name', TEST_USER.name)
  await page.fill('#email', TEST_USER.email)
  await page.fill('#password', TEST_USER.password)
  await page.fill('#confirmPassword', TEST_USER.password)

  // Submit registration - wait for button to be enabled first
  const submitBtn = page.getByRole('button', { name: /create account/i })
  await expect(submitBtn).toBeEnabled({ timeout: 5000 })

  // Set up response listener before clicking
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/auth/register'),
    { timeout: 30000 }
  )

  // Click submit
  await submitBtn.click()

  // Wait for API response
  const response = await responsePromise
  const responseData = await response.json()
  console.log('📡 Register API response:', response.status(), responseData.success ? 'success' : responseData.error)

  if (!response.ok()) {
    throw new Error(`Registration failed: ${responseData.error || 'Unknown error'}`)
  }

  // Wait for navigation to onboarding
  await page.waitForURL(/onboarding/, { timeout: 15000 })
  console.log('✅ User registered, starting onboarding...')

  // Step 2: Complete onboarding flow
  console.log('📝 Completing onboarding flow...')

  // Profile Step
  if (page.url().includes('/profile')) {
    // Wait for page to fully load
    await page.waitForSelector('#profession', { timeout: 10000 })

    // Fill required fields
    await page.fill('#profession', 'Software Engineer')
    await page.fill('#industry', 'Technology')

    // Fill new mandatory fields (goals and detailedObjective)
    await page.fill('#goals', 'Build thought leadership and grow professional network')
    await page.fill('#detailedObjective', 'I want to establish myself as a thought leader in software engineering. My goal is to share insights about best practices, architecture patterns, and emerging technologies. I aim to help other developers grow their skills while building my personal brand.')

    // Click continue/next button
    const continueBtn = page.getByRole('button', { name: /continue|next/i })
    await continueBtn.click()
    await page.waitForURL(/persona/, { timeout: 15000 })
    console.log('  ✓ Profile completed')
  }

  // Persona Step
  if (page.url().includes('/persona')) {
    // Wait for persona cards to load
    await page.waitForSelector('.cursor-pointer', { timeout: 10000 })

    // Select Builder persona card (first card)
    const personaCard = page.locator('.cursor-pointer').first()
    await personaCard.click()

    await page.waitForTimeout(500) // Wait for selection to register
    const continueBtn = page.getByRole('button', { name: /continue|next/i })
    await continueBtn.click()
    await page.waitForURL(/themes/, { timeout: 15000 })
    console.log('  ✓ Persona selected')
  }

  // Themes Step
  if (page.url().includes('/themes')) {
    // Themes are usually pre-selected based on persona, just continue
    await page.waitForLoadState('networkidle')
    const continueBtn = page.getByRole('button', { name: /continue|next/i })
    await continueBtn.click()
    await page.waitForURL(/context/, { timeout: 15000 })
    console.log('  ✓ Themes selected')
  }

  // Context Step
  if (page.url().includes('/context')) {
    await page.waitForLoadState('networkidle')

    // Wait for the context form to fully load (wait for first textarea)
    await page.waitForSelector('textarea', { timeout: 10000 })
    await page.waitForTimeout(500) // Give form extra time to fully render

    // Use CSS selector to find all textareas on the page
    const textareas = page.locator('textarea')
    const textareaCount = await textareas.count()
    console.log(`  📝 Found ${textareaCount} textareas to fill`)

    // Sample content for each textarea
    const sampleAnswers = [
      'Software engineering and AI development',
      'Simple solutions beat complex architectures every time',
      'Over-engineering and premature optimization',
      'AI and automation in modern software development',
      'AI agents, LLMs, developer productivity tools',
      'Paul Graham, Naval Ravikant, Andrej Karpathy',
      'Developer to Tech Lead to Engineering Manager',
      'Communication, problem-solving, system design',
      'Not negotiating salary, avoiding hard conversations',
      'Sample context for E2E testing - additional field',
      'More sample content for testing purposes',
      'Additional context information for the test',
    ]

    for (let i = 0; i < textareaCount; i++) {
      const textarea = textareas.nth(i)
      if (await textarea.isVisible()) {
        const currentValue = await textarea.inputValue()
        if (!currentValue || currentValue.trim() === '') {
          const content = sampleAnswers[i] || `Sample answer for question ${i + 1}`
          await textarea.fill(content)
          console.log(`    ✓ Filled textarea ${i + 1}`)
        }
      }
    }

    await page.waitForTimeout(500) // Wait for form validation to update

    const continueBtn = page.getByRole('button', { name: /continue|next/i })
    // Wait for button to be enabled
    await expect(continueBtn).toBeEnabled({ timeout: 5000 })
    await continueBtn.click()
    await page.waitForURL(/schedule/, { timeout: 15000 })
    console.log('  ✓ Context completed')
  }

  // Schedule Step
  if (page.url().includes('/schedule')) {
    // Schedule usually has defaults, just continue
    await page.waitForLoadState('networkidle')
    const continueBtn = page.getByRole('button', { name: /continue|next/i })
    await continueBtn.click()
    await page.waitForURL(/voice/, { timeout: 15000 })
    console.log('  ✓ Schedule set')
  }

  // Voice Step
  if (page.url().includes('/voice')) {
    // Voice has defaults, continue
    await page.waitForLoadState('networkidle')
    const continueBtn = page.getByRole('button', { name: /continue|next|finish|complete/i })
    await continueBtn.click()

    // Wait for navigation to /complete or / (dashboard)
    await page.waitForURL(/\/(complete|$)/, { timeout: 15000 })
    console.log('  ✓ Voice configured')
  }

  // Complete Step - click finish/go to dashboard
  if (page.url().includes('/complete')) {
    await page.waitForLoadState('networkidle')
    console.log('  📋 On complete page, clicking Go to Dashboard...')

    // Look for the "Go to Dashboard" or similar button
    const dashboardBtn = page.getByRole('link', { name: /dashboard/i }).or(
      page.getByRole('button', { name: /dashboard|start|go/i })
    ).first()

    await dashboardBtn.click()

    // Wait for navigation away from onboarding
    await page.waitForURL(/^(?!.*onboarding)/, { timeout: 15000 })
    await page.waitForLoadState('networkidle')
    console.log('  ✓ Onboarding complete page done')
  }

  console.log('  ✓ Onboarding completed!')

  // Step 3: Verify we can access the dashboard
  await page.goto('/')
  await page.waitForLoadState('networkidle')

  // Should NOT be on login or onboarding page
  const finalUrl = page.url()
  expect(finalUrl).not.toContain('/login')
  expect(finalUrl).not.toContain('/onboarding')

  console.log('✅ Dashboard accessible at:', finalUrl)

  // Step 4: Save authentication state
  await page.context().storageState({ path: AUTH_STATE_PATH })
  console.log('✅ Auth state saved to:', AUTH_STATE_PATH)

  // Save test user info for other tests
  const testUserPath = path.join(AUTH_STATE_DIR, 'test-user.json')
  fs.writeFileSync(testUserPath, JSON.stringify(TEST_USER, null, 2))
})
