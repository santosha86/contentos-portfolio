/**
 * UAT Screenshot Capture Script
 * Captures screenshots of all pages for visual review
 */

import { chromium, Browser, Page } from 'playwright'
import * as fs from 'fs'
import * as path from 'path'

const BASE_URL = 'https://smautomation.vercel.app'
const SCREENSHOT_DIR = './test-results/uat-screenshots'

// Test account credentials (set via env vars)
const TEST_CREDENTIALS = {
  email: process.env.UAT_EMAIL || 'user@example.com',
  password: process.env.UAT_PASSWORD || 'ChangeMe123!',
}

// Pages to capture (unauthenticated)
const PUBLIC_PAGES = [
  { name: '01-login', path: '/login' },
  { name: '02-register', path: '/register' },
]

// Pages to capture (authenticated)
const AUTH_PAGES = [
  { name: '10-dashboard', path: '/' },
  { name: '11-topics', path: '/topics' },
  { name: '12-content', path: '/content' },
  { name: '13-calendar', path: '/calendar' },
  { name: '14-analytics', path: '/analytics' },
  { name: '15-templates', path: '/templates' },
  { name: '16-pillars', path: '/pillars' },
  { name: '17-settings', path: '/settings' },
]

// Onboarding pages (fresh user)
const ONBOARDING_PAGES = [
  { name: '03-onboarding-profile', path: '/onboarding/profile' },
  { name: '04-onboarding-persona', path: '/onboarding/persona' },
  { name: '05-onboarding-themes', path: '/onboarding/themes' },
  { name: '06-onboarding-context', path: '/onboarding/context' },
  { name: '07-onboarding-schedule', path: '/onboarding/schedule' },
  { name: '08-onboarding-voice', path: '/onboarding/voice' },
  { name: '09-onboarding-complete', path: '/onboarding/complete' },
]

async function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

async function captureScreenshot(page: Page, name: string, description: string) {
  const filepath = path.join(SCREENSHOT_DIR, `${name}.png`)
  await page.screenshot({ path: filepath, fullPage: true })
  console.log(`  ✓ Captured: ${name} - ${description}`)
  return filepath
}

async function login(page: Page) {
  await page.goto(`${BASE_URL}/login`)
  await page.waitForLoadState('networkidle')

  await page.fill('input[type="email"]', TEST_CREDENTIALS.email)
  await page.fill('input[type="password"]', TEST_CREDENTIALS.password)
  await page.click('button[type="submit"]')

  // Wait for redirect to dashboard
  await page.waitForURL('**/', { timeout: 15000 })
  await page.waitForLoadState('networkidle')
  console.log('  ✓ Logged in successfully')
}

async function main() {
  console.log('🎯 UAT Screenshot Capture')
  console.log('='.repeat(50))

  ensureDir(SCREENSHOT_DIR)

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  })
  const page = await context.newPage()

  try {
    // 1. Capture public pages
    console.log('\n📸 Public Pages:')
    for (const pageInfo of PUBLIC_PAGES) {
      await page.goto(`${BASE_URL}${pageInfo.path}`)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000) // Wait for animations
      await captureScreenshot(page, pageInfo.name, pageInfo.path)
    }

    // 2. Login and capture authenticated pages
    console.log('\n🔐 Logging in...')
    await login(page)

    console.log('\n📸 Authenticated Pages:')
    for (const pageInfo of AUTH_PAGES) {
      await page.goto(`${BASE_URL}${pageInfo.path}`)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(1000) // Wait for data to load
      await captureScreenshot(page, pageInfo.name, pageInfo.path)
    }

    // 3. Mobile viewport captures
    console.log('\n📱 Mobile Viewport (375x667):')
    await page.setViewportSize({ width: 375, height: 667 })

    for (const pageInfo of [AUTH_PAGES[0], AUTH_PAGES[2], AUTH_PAGES[7]]) {
      await page.goto(`${BASE_URL}${pageInfo.path}`)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500)
      await captureScreenshot(page, `mobile-${pageInfo.name}`, `Mobile: ${pageInfo.path}`)
    }

    // 4. Tablet viewport captures
    console.log('\n📱 Tablet Viewport (768x1024):')
    await page.setViewportSize({ width: 768, height: 1024 })

    for (const pageInfo of [AUTH_PAGES[0], AUTH_PAGES[2]]) {
      await page.goto(`${BASE_URL}${pageInfo.path}`)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500)
      await captureScreenshot(page, `tablet-${pageInfo.name}`, `Tablet: ${pageInfo.path}`)
    }

    console.log('\n' + '='.repeat(50))
    console.log(`✅ UAT Screenshots saved to: ${SCREENSHOT_DIR}`)
    console.log(`   Total screenshots: ${fs.readdirSync(SCREENSHOT_DIR).length}`)

  } catch (error) {
    console.error('Error during capture:', error)
  } finally {
    await browser.close()
  }
}

main()
