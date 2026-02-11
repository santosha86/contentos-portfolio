import { Page, Locator, expect } from '@playwright/test'

/**
 * Base Page Object with common functionality
 */
export class BasePage {
  readonly page: Page
  readonly navigation: Locator
  readonly toastNotification: Locator

  constructor(page: Page) {
    this.page = page
    this.navigation = page.locator('nav')
    this.toastNotification = page.locator('[data-sonner-toast]')
  }

  async goto(path: string = '/') {
    await this.page.goto(path)
  }

  async waitForPageLoad() {
    // Use domcontentloaded instead of networkidle to avoid timeout issues
    await this.page.waitForLoadState('domcontentloaded')
  }

  async navigateTo(linkText: string) {
    await this.navigation.getByRole('link', { name: linkText }).click()
    await this.waitForPageLoad()
  }

  async expectToastMessage(message: string) {
    await expect(this.toastNotification).toContainText(message)
  }

  async getPageTitle(): Promise<string> {
    return await this.page.title()
  }

  async takeScreenshot(name: string) {
    await this.page.screenshot({
      path: `./test-results/e2e/screenshots/${name}.png`,
      fullPage: true
    })
  }
}
