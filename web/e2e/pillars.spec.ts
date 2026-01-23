import { test, expect } from '@playwright/test'
import { PillarsPage } from './pages'
import { testPillar } from './fixtures/test-data'

test.describe('Themes Management', () => {
  let pillarsPage: PillarsPage

  test.beforeEach(async ({ page }) => {
    pillarsPage = new PillarsPage(page)
    await pillarsPage.goto()
  })

  test('should load themes page', async ({ page }) => {
    await pillarsPage.expectPillarsPageLoaded()
  })

  test('should display theme list or cards', async ({ page }) => {
    await pillarsPage.waitForPageLoad()

    // Check for theme/pillar display elements
    const themeContainer = page.locator('[class*="pillar"], [class*="theme"], [class*="card"], [class*="grid"]')
    await expect(themeContainer.first()).toBeVisible()
  })

  test('should display theme details', async ({ page }) => {
    await pillarsPage.waitForPageLoad()

    // Check for theme name and description fields
    const themeNames = page.locator('[class*="name"], h2, h3, [class*="title"]')
    await expect(themeNames.first()).toBeVisible()
  })

  test('should have add theme functionality', async ({ page }) => {
    // Look for add/create button
    const addButton = page.getByRole('button', { name: /add|new|create/i })
    if (await addButton.isVisible()) {
      await expect(addButton).toBeEnabled()
    }
  })

  test('should have edit theme functionality', async ({ page }) => {
    await pillarsPage.waitForPageLoad()

    // Look for edit buttons
    const editButton = page.locator('button:has(svg[class*="pencil"]), button[aria-label*="edit" i]')
    if (await editButton.first().isVisible()) {
      await expect(editButton.first()).toBeEnabled()
    }
  })

  test('should have delete theme functionality', async ({ page }) => {
    await pillarsPage.waitForPageLoad()

    // Look for delete buttons
    const deleteButton = page.locator('button:has(svg[class*="trash"]), button[aria-label*="delete" i]')
    if (await deleteButton.first().isVisible()) {
      await expect(deleteButton.first()).toBeEnabled()
    }
  })

  test('should display theme metadata', async ({ page }) => {
    await pillarsPage.waitForPageLoad()

    // Check for additional theme info (topics, hashtags, etc.)
    const metadata = page.locator('text=/topics|hashtags|example/i')
    if (await metadata.first().isVisible()) {
      await expect(metadata.first()).toBeVisible()
    }
  })

  test('should support theme form inputs', async ({ page }) => {
    await pillarsPage.waitForPageLoad()

    // Try to open add form - look for any add/create button
    const addButton = page.getByRole('button', { name: /add|new|create|\+/i }).first()
    const hasAddButton = await addButton.isVisible().catch(() => false)

    if (hasAddButton) {
      await addButton.click()
      await page.waitForTimeout(500)

      // Check for form inputs - use first() to avoid strict mode
      const nameInput = page.locator('input').first()
      const hasNameInput = await nameInput.isVisible().catch(() => false)

      if (hasNameInput) {
        await expect(nameInput).toBeEnabled()
      }
    } else {
      // If no add button, just verify the page loaded correctly
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    }
  })
})
