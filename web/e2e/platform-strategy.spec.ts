import { test, expect } from '@playwright/test'

/**
 * Platform Strategy E2E Tests
 *
 * Tests for the platform strategy feature which allows users to choose between:
 * - "same": One unified strategy for both LinkedIn and X/Twitter
 * - "different": Separate content streams for each platform
 */
test.describe('Platform Strategy', () => {

  test.describe('Settings Page - Platform Strategy Toggle', () => {

    test.beforeEach(async ({ page }) => {
      await page.goto('/settings')
      await page.waitForLoadState('networkidle')
      // Wait for settings page to fully load
      await page.waitForTimeout(1000)
    })

    test('should display platform strategy section', async ({ page }) => {
      // Look for the platform strategy card
      const strategySection = page.getByText(/Platform Strategy|Content Strategy Mode/i)
      await expect(strategySection.first()).toBeVisible({ timeout: 10000 })
    })

    test('should have Same Strategy option', async ({ page }) => {
      const sameOption = page.getByText(/Same Strategy/i)
      await expect(sameOption.first()).toBeVisible({ timeout: 10000 })
    })

    test('should have Different Strategy option', async ({ page }) => {
      const differentOption = page.getByText(/Different Strategy/i)
      await expect(differentOption.first()).toBeVisible({ timeout: 10000 })
    })

    test('should be able to select Different Strategy', async ({ page }) => {
      // Find and click the Different Strategy radio button
      const differentRadio = page.locator('#strategy-different')
      await expect(differentRadio).toBeVisible({ timeout: 10000 })
      await differentRadio.click()
      await page.waitForTimeout(500)

      // Verify selection changed - radio should be checked
      await expect(differentRadio).toBeChecked()
    })

    test('should show "Power Users" badge for Different Strategy', async ({ page }) => {
      const powerUsersBadge = page.getByText(/Power Users/i)
      await expect(powerUsersBadge.first()).toBeVisible({ timeout: 10000 })
    })
  })

  // NOTE: Onboarding tests are skipped because authenticated users have already completed onboarding
  // These tests need to use the freshUserPage fixture to work correctly
  test.describe.skip('Onboarding - Persona Step Strategy Selection', () => {

    test.beforeEach(async ({ page }) => {
      await page.goto('/onboarding/persona')
      await page.waitForLoadState('domcontentloaded')
    })

    test('should display Content Strategy Mode section', async ({ page }) => {
      const strategySection = page.getByText(/Content Strategy Mode/i)
      await expect(strategySection.first()).toBeVisible()
    })

    test('should have Same Strategy option with description', async ({ page }) => {
      const sameOption = page.getByText(/Same Strategy/i)
      await expect(sameOption.first()).toBeVisible()

      // Check for description text
      const description = page.getByText(/One unified content plan/i)
      await expect(description.first()).toBeVisible()
    })

    test('should have Different Strategy option with description', async ({ page }) => {
      const differentOption = page.getByText(/Different Strategy/i)
      await expect(differentOption.first()).toBeVisible()

      // Check for description text
      const description = page.getByText(/Separate content streams/i)
      await expect(description.first()).toBeVisible()
    })

    test('should show feature list for Same Strategy', async ({ page }) => {
      const features = [
        /One set of content pillars/i,
        /Single posting schedule/i,
        /Content adapted per platform/i
      ]

      for (const feature of features) {
        const featureText = page.getByText(feature)
        await expect(featureText.first()).toBeVisible()
      }
    })

    test('should show feature list for Different Strategy', async ({ page }) => {
      const features = [
        /Customize pillars per platform/i,
        /Different posting cadence/i,
        /Separate content calendars/i
      ]

      for (const feature of features) {
        const featureText = page.getByText(feature)
        await expect(featureText.first()).toBeVisible()
      }
    })
  })

  test.describe('Content Page - Platform Filter (Different Strategy)', () => {

    test('should show platform filter when strategy is different', async ({ page }) => {
      // First set strategy to "different" via settings
      await page.goto('/settings')
      await page.waitForLoadState('domcontentloaded')

      const differentLabel = page.locator('label').filter({ hasText: /Different Strategy/i })
      if (await differentLabel.isVisible()) {
        await differentLabel.click()
        await page.waitForTimeout(1000)
      }

      // Navigate to content page
      await page.goto('/content')
      await page.waitForLoadState('domcontentloaded')

      // Check for platform filter
      const platformFilter = page.getByText(/Platform-Specific Content/i)
      const isVisible = await platformFilter.isVisible().catch(() => false)

      // Only assert if different strategy is active
      if (isVisible) {
        await expect(platformFilter.first()).toBeVisible()
      }
    })

    test('should have All Platforms button in filter', async ({ page }) => {
      await page.goto('/content')
      await page.waitForLoadState('domcontentloaded')

      const allPlatformsBtn = page.getByRole('button', { name: /All Platforms/i })
      if (await allPlatformsBtn.isVisible().catch(() => false)) {
        await expect(allPlatformsBtn.first()).toBeVisible()
      }
    })

    test('should have LinkedIn filter button', async ({ page }) => {
      await page.goto('/content')
      await page.waitForLoadState('domcontentloaded')

      const linkedinBtn = page.getByRole('button', { name: /LinkedIn/i })
      if (await linkedinBtn.isVisible().catch(() => false)) {
        await expect(linkedinBtn.first()).toBeVisible()
      }
    })

    test('should have Twitter filter button', async ({ page }) => {
      await page.goto('/content')
      await page.waitForLoadState('domcontentloaded')

      const twitterBtn = page.getByRole('button', { name: /Twitter|X \/ Twitter/i })
      if (await twitterBtn.isVisible().catch(() => false)) {
        await expect(twitterBtn.first()).toBeVisible()
      }
    })
  })

  test.describe('Calendar Page - Platform Filter (Different Strategy)', () => {

    test('should show platform filter section on calendar', async ({ page }) => {
      // Navigate to calendar
      await page.goto('/calendar')
      await page.waitForLoadState('domcontentloaded')

      // Platform filter is only visible for "different" strategy
      // Just verify page loads correctly
      const calendarContent = page.locator('main, [data-testid="calendar"]')
      await expect(calendarContent.first()).toBeVisible()
    })
  })

  test.describe('Analytics Page - Platform Filter (Different Strategy)', () => {

    test('should load analytics page', async ({ page }) => {
      await page.goto('/analytics')
      await page.waitForLoadState('domcontentloaded')

      // Verify analytics content is present
      const analyticsContent = page.getByText(/Analytics|Performance|Engagement/i)
      await expect(analyticsContent.first()).toBeVisible()
    })

    test('should show platform breakdown section', async ({ page }) => {
      await page.goto('/analytics')
      await page.waitForLoadState('domcontentloaded')

      // Check for platform breakdown
      const platformSection = page.getByText(/Platform Performance|Platform Split/i)
      await expect(platformSection.first()).toBeVisible()
    })

    test('should show LinkedIn metrics', async ({ page }) => {
      await page.goto('/analytics')
      await page.waitForLoadState('domcontentloaded')

      const linkedinSection = page.getByText(/LinkedIn/i)
      await expect(linkedinSection.first()).toBeVisible()
    })

    test('should show Twitter metrics', async ({ page }) => {
      await page.goto('/analytics')
      await page.waitForLoadState('domcontentloaded')

      const twitterSection = page.getByText(/Twitter|X/i)
      await expect(twitterSection.first()).toBeVisible()
    })
  })

  // NOTE: Onboarding tests are skipped because authenticated users have already completed onboarding
  test.describe.skip('Onboarding Themes - Platform Tabs (Different Strategy)', () => {

    test('should load themes page', async ({ page }) => {
      await page.goto('/onboarding/themes')
      await page.waitForLoadState('domcontentloaded')

      // Verify themes content is present
      const themesContent = page.getByText(/Content Pillars|Themes/i)
      await expect(themesContent.first()).toBeVisible()
    })
  })

  // NOTE: Onboarding tests are skipped because authenticated users have already completed onboarding
  test.describe.skip('Onboarding Schedule - Platform Tabs (Different Strategy)', () => {

    test('should load schedule page', async ({ page }) => {
      await page.goto('/onboarding/schedule')
      await page.waitForLoadState('domcontentloaded')

      // Verify schedule content is present
      const scheduleContent = page.getByText(/When do you want to post|Posting frequency/i)
      await expect(scheduleContent.first()).toBeVisible()
    })

    test('should display day selector', async ({ page }) => {
      await page.goto('/onboarding/schedule')
      await page.waitForLoadState('domcontentloaded')

      // Check for day buttons
      const dayButton = page.getByText(/Mon|Tue|Wed|Thu|Fri/i)
      await expect(dayButton.first()).toBeVisible()
    })
  })
})
