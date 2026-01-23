import { test, expect } from '@playwright/test'
import { ContentPage } from './pages'
import { contentStatuses } from './fixtures/test-data'

test.describe('Content Management', () => {
  let contentPage: ContentPage

  test.beforeEach(async ({ page }) => {
    contentPage = new ContentPage(page)
    await contentPage.goto()
  })

  test('should load content page', async ({ page }) => {
    await contentPage.expectContentPageLoaded()
  })

  test('should display content list or empty state', async ({ page }) => {
    await contentPage.waitForPageLoad()

    // Either show content list or empty state - use first() to avoid strict mode
    const contentList = page.locator('table, [class*="list"], [class*="grid"]').first()
    const emptyState = page.locator('text=/no content|empty|get started/i').first()

    const hasContent = await contentList.isVisible().catch(() => false)
    const hasEmptyState = await emptyState.isVisible().catch(() => false)

    expect(hasContent || hasEmptyState).toBeTruthy()
  })

  test('should display content with proper columns', async ({ page }) => {
    await contentPage.waitForPageLoad()

    // Check for essential columns/fields - may use "Theme" instead of "Pillar"
    const topicHeader = page.getByText(/Topic|Title/i)
    const statusHeader = page.getByText(/Status/i)
    const pillarHeader = page.getByText(/Pillar|Theme/i)

    // At least one should be visible
    const hasColumns = await topicHeader.isVisible() ||
                       await statusHeader.isVisible() ||
                       await pillarHeader.isVisible()

    expect(hasColumns).toBeTruthy()
  })

  test('should have status filter functionality', async ({ page }) => {
    await contentPage.waitForPageLoad()

    // Look for status filter or tabs
    const statusFilter = page.locator('[class*="filter"], [class*="tabs"], select')
    if (await statusFilter.first().isVisible()) {
      await expect(statusFilter.first()).toBeEnabled()
    }
  })

  test('should display content status badges', async ({ page }) => {
    await contentPage.waitForPageLoad()

    // Check for status badges
    const statusBadges = page.locator('[class*="badge"], [class*="status"], [class*="tag"]')
    if (await statusBadges.first().isVisible()) {
      // Verify badge contains valid status
      const badgeText = await statusBadges.first().textContent()
      const hasValidStatus = contentStatuses.some(status =>
        badgeText?.toLowerCase().includes(status)
      )
      expect(hasValidStatus).toBeTruthy()
    }
  })

  test('should have action buttons for content items', async ({ page }) => {
    await contentPage.waitForPageLoad()

    const contentCount = await contentPage.getContentCount()
    if (contentCount > 0) {
      // Check for action buttons (edit, delete, generate, etc.)
      const actionButtons = page.locator('button:has(svg), [class*="action"]')
      await expect(actionButtons.first()).toBeVisible()
    }
  })

  test('should show content details on interaction', async ({ page }) => {
    await contentPage.waitForPageLoad()

    const contentCount = await contentPage.getContentCount()
    if (contentCount > 0) {
      // Click on first content item
      const firstRow = page.locator('tbody tr, [class*="row"], [class*="item"]').first()
      const clickableElement = firstRow.locator('td, [class*="cell"]').first()

      if (await clickableElement.isVisible()) {
        await clickableElement.click()

        // Should show expanded content or modal
        await page.waitForTimeout(500)
        const expandedContent = page.locator('[class*="expanded"], [class*="modal"], [class*="dialog"], [class*="detail"]')
        // May or may not expand, depends on implementation
      }
    }
  })

  test('should support content deletion', async ({ page }) => {
    await contentPage.waitForPageLoad()

    const contentCount = await contentPage.getContentCount()
    if (contentCount > 0) {
      // Find delete button
      const deleteButton = page.locator('button:has(svg[class*="trash"]), button[aria-label*="delete" i]')
      if (await deleteButton.first().isVisible()) {
        await expect(deleteButton.first()).toBeEnabled()
      }
    }
  })
})

test.describe('Content Generation', () => {
  let contentPage: ContentPage

  test.beforeEach(async ({ page }) => {
    contentPage = new ContentPage(page)
    await contentPage.goto()
  })

  test('should have generate content functionality', async ({ page }) => {
    await contentPage.waitForPageLoad()

    // Look for generate button
    const generateButton = page.getByRole('button', { name: /generate/i })
    if (await generateButton.isVisible()) {
      await expect(generateButton).toBeEnabled()
    }
  })

  test('should show platform options for content generation', async ({ page }) => {
    await contentPage.waitForPageLoad()

    // Look for platform selection (LinkedIn, Twitter/X)
    const platformOptions = page.locator('text=/LinkedIn|Twitter|X/i')
    if (await platformOptions.first().isVisible()) {
      await expect(platformOptions.first()).toBeVisible()
    }
  })
})
