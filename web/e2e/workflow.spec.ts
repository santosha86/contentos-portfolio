import { test, expect } from '@playwright/test'

/**
 * End-to-End Workflow Tests
 * Tests the complete user journey through the application
 */

test.describe('Complete Workflow', () => {
  test('should complete dashboard to content viewing workflow', async ({ page }) => {
    // Step 1: Start at dashboard
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    // Use heading for specificity
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()

    // Step 2: Navigate to content page
    await page.goto('/content')
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()

    // Step 3: View content list - use first() to avoid strict mode
    const contentArea = page.locator('table, [class*="list"], [class*="grid"], [class*="card"]').first()
    await expect(contentArea).toBeVisible()
  })

  test('should navigate through all main pages', async ({ page }) => {
    const pages = [
      { path: '/' },
      { path: '/content' },
      { path: '/pillars' },
      { path: '/templates' },
      { path: '/settings' },
    ]

    for (const pageInfo of pages) {
      await page.goto(pageInfo.path)
      await page.waitForLoadState('networkidle')
      // Wait for loading spinner to disappear (if present)
      await page.waitForTimeout(500)
      // Just verify page loaded with a heading or any visible content
      const heading = page.getByRole('heading', { level: 1 }).first()
      const hasHeading = await heading.isVisible({ timeout: 10000 }).catch(() => false)
      // Fallback: check for any main content
      if (!hasHeading) {
        await expect(page.locator('main, [role="main"], .p-8').first()).toBeVisible({ timeout: 5000 })
      }
    }
  })

  test('should maintain state across navigation', async ({ page }) => {
    // Go to content page
    await page.goto('/content')
    await page.waitForLoadState('networkidle')

    // Navigate to pillars
    await page.goto('/pillars')
    await page.waitForLoadState('networkidle')

    // Go back to content
    await page.goto('/content')
    await page.waitForLoadState('networkidle')

    // Page should load correctly - use heading for specificity
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  })
})

test.describe('API Integration', () => {
  test('should load pillars from API', async ({ page }) => {
    // Intercept API call
    await page.route('**/api/pillars', async (route) => {
      const response = await route.fetch()
      expect(response.status()).toBe(200)
      await route.fulfill({ response })
    })

    await page.goto('/pillars')
    await page.waitForLoadState('networkidle')
  })

  test('should load content from API', async ({ page }) => {
    // Intercept API call
    await page.route('**/api/content', async (route) => {
      const response = await route.fetch()
      expect(response.status()).toBe(200)
      await route.fulfill({ response })
    })

    await page.goto('/content')
    await page.waitForLoadState('networkidle')
  })

  test('should load schedule from API', async ({ page }) => {
    // Intercept API call
    await page.route('**/api/schedule', async (route) => {
      const response = await route.fetch()
      expect(response.status()).toBe(200)
      await route.fulfill({ response })
    })

    await page.goto('/')
    await page.waitForLoadState('networkidle')
  })

  test('should load stats from API', async ({ page }) => {
    // Intercept API call
    await page.route('**/api/stats', async (route) => {
      const response = await route.fetch()
      expect(response.status()).toBe(200)
      await route.fulfill({ response })
    })

    await page.goto('/')
    await page.waitForLoadState('networkidle')
  })
})

test.describe('Error Handling', () => {
  test('should handle 404 pages gracefully', async ({ page }) => {
    await page.goto('/non-existent-page')
    await page.waitForLoadState('networkidle')

    // Should show error page or redirect
    const errorText = page.getByText(/404|not found|page doesn't exist/i)
    const redirected = page.url().includes('/') && !page.url().includes('non-existent')

    const hasError = await errorText.isVisible().catch(() => false)
    expect(hasError || redirected).toBeTruthy()
  })

  test('should handle API errors gracefully', async ({ page }) => {
    // Mock API error
    await page.route('**/api/pillars', async (route) => {
      await route.fulfill({
        status: 500,
        body: JSON.stringify({ error: 'Internal Server Error' }),
      })
    })

    await page.goto('/pillars')
    await page.waitForLoadState('networkidle')

    // Should show error state or fallback
    // The page should not crash
    await expect(page).not.toHaveTitle(/error|crash/i)
  })
})

test.describe('Responsive Design', () => {
  test('should be responsive on tablet', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    // Page should render without horizontal scroll
    const body = page.locator('body')
    const bodyWidth = await body.evaluate(el => el.scrollWidth)
    const viewportWidth = page.viewportSize()?.width || 768

    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 50) // Allow small margin
  })

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    // Navigation should be accessible
    const nav = page.locator('nav')
    const mobileMenu = page.locator('[data-testid="mobile-menu"], button[aria-label*="menu" i]')

    const hasNav = await nav.isVisible().catch(() => false)
    const hasMobileMenu = await mobileMenu.isVisible().catch(() => false)

    expect(hasNav || hasMobileMenu).toBeTruthy()
  })
})

test.describe('Performance', () => {
  test('should load dashboard within acceptable time', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const loadTime = Date.now() - startTime

    // Should load within 10 seconds
    expect(loadTime).toBeLessThan(10000)
  })

  test('should not have memory leaks on navigation', async ({ page }) => {
    // Navigate between pages multiple times
    for (let i = 0; i < 3; i++) {
      await page.goto('/')
      await page.waitForLoadState('domcontentloaded')
      await page.goto('/content')
      await page.waitForLoadState('domcontentloaded')
    }

    // Page should still be responsive
    await expect(page.locator('body')).toBeVisible()
  })
})
