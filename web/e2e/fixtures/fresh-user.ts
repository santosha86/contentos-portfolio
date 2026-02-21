/**
 * Fresh User Fixture for Onboarding E2E Tests
 *
 * Creates a new user per test who has NOT completed onboarding.
 * This allows testing individual onboarding pages without redirect to dashboard.
 *
 * Each test gets a unique user to avoid state conflicts.
 */

import { test as base, expect, Page } from "@playwright/test"

interface FreshUser {
  email: string
  password: string
  name: string
}

/**
 * Extended test fixture that provides a fresh (non-onboarded) user page
 */
export const test = base.extend<{
  freshUserPage: Page
  freshUser: FreshUser
}>({
  freshUser: async ({}, use) => {
    const user: FreshUser = {
      email: `onboarding-test-${Date.now()}-${Math.random().toString(36).substr(2, 5)}@test.com`,
      password: "TestPassword123!",
      name: "Onboarding Test User",
    }
    await use(user)
  },

  freshUserPage: async ({ browser, freshUser }, use) => {
    const context = await browser.newContext()
    const page = await context.newPage()

    // Register the user
    await page.goto("/register")
    await page.waitForLoadState("networkidle")

    await page.fill("#name", freshUser.name)
    await page.fill("#email", freshUser.email)
    await page.fill("#password", freshUser.password)
    await page.fill("#confirmPassword", freshUser.password)

    const submitBtn = page.getByRole("button", { name: /create account/i })
    await expect(submitBtn).toBeEnabled({ timeout: 5000 })

    const responsePromise = page.waitForResponse(
      (response) => response.url().includes("/api/auth/register"),
      { timeout: 30000 }
    )

    await submitBtn.click()
    const response = await responsePromise

    if (!response.ok()) {
      const data = await response.json()
      throw new Error(`Registration failed: ${data.error || "Unknown error"}`)
    }

    // Wait for redirect to onboarding
    await page.waitForURL(/onboarding/, { timeout: 15000 })

    // Complete profile step (required for other pages to work)
    if (page.url().includes("/profile")) {
      await page.waitForSelector("#profession", { timeout: 10000 })
      await page.fill("#profession", "Software Engineer")
      await page.fill("#industry", "Technology")

      // Fill mandatory goals and detailedObjective fields
      const goalsField = page.locator("#goals")
      if ((await goalsField.count()) > 0) {
        await goalsField.fill("Build thought leadership and grow professional network")
      }
      const detailedObjectiveField = page.locator("#detailedObjective")
      if ((await detailedObjectiveField.count()) > 0) {
        await detailedObjectiveField.fill(
          "I want to establish myself as a thought leader in software engineering. " +
          "My goal is to share insights about best practices, architecture patterns, and emerging technologies."
        )
      }

      const continueBtn = page.getByRole("button", { name: /continue|next/i })
      await continueBtn.click()
      await page.waitForURL(/persona/, { timeout: 15000 })
    }

    // Now on persona page - user has NOT completed onboarding
    // Can navigate to any onboarding step from here
    await use(page)

    await context.close()
  },
})

export { expect }
