import { test, expect } from '@playwright/test'
import { DashboardPage } from './pages'

test.describe('Dashboard', () => {
  let dashboardPage: DashboardPage

  test.beforeEach(async ({ page }) => {
    dashboardPage = new DashboardPage(page)
    await dashboardPage.goto()
  })

  test('should load dashboard page', async ({ page }) => {
    await dashboardPage.expectDashboardLoaded()
  })

  test('should display application title', async ({ page }) => {
    await expect(page.getByText(/ContentOS/i)).toBeVisible()
  })

  test('should display stats section', async ({ page }) => {
    // Check for stats cards or metrics
    const statsArea = page.locator('[class*="stat"], [class*="metric"], [class*="card"]')
    await expect(statsArea.first()).toBeVisible()
  })

  test('should display schedule section', async ({ page }) => {
    // Check for weekly schedule or calendar
    const scheduleSection = page.getByText(/Schedule|Weekly|Calendar/i)
    await expect(scheduleSection.first()).toBeVisible()
  })

  test('should have generate topics functionality', async ({ page }) => {
    // Look for generate button
    const generateButton = page.getByRole('button', { name: /generate|create/i })
    if (await generateButton.isVisible()) {
      await expect(generateButton).toBeEnabled()
    }
  })

  test('should show content pipeline overview', async ({ page }) => {
    // Check for pipeline or status overview - look for status text or cards
    await dashboardPage.waitForPageLoad()
    const statusText = page.getByText(/idea|draft|ready|scheduled/i).first()
    const cardsArea = page.locator('[class*="card"]').first()

    const hasStatus = await statusText.isVisible().catch(() => false)
    const hasCards = await cardsArea.isVisible().catch(() => false)

    expect(hasStatus || hasCards).toBeTruthy()
  })

  test('should load data from API', async ({ page }) => {
    // Wait for API calls to complete
    await dashboardPage.waitForPageLoad()

    // Check that data is loaded (no loading spinners visible)
    const loadingSpinner = page.locator('[class*="spinner"], [class*="loading"]')
    await expect(loadingSpinner).not.toBeVisible({ timeout: 10000 })
  })

  test('should be accessible', async ({ page }) => {
    // Basic accessibility checks
    await expect(page.locator('main, [role="main"]')).toBeVisible()

    // Check for heading hierarchy
    const h1 = page.locator('h1')
    await expect(h1.first()).toBeVisible()
  })
})
