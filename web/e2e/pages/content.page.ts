import { Page, Locator, expect } from '@playwright/test'
import { BasePage } from './base.page'

/**
 * Content Page Object
 */
export class ContentPage extends BasePage {
  readonly contentTable: Locator
  readonly statusFilter: Locator
  readonly contentRows: Locator
  readonly generateContentButton: Locator
  readonly deleteButton: Locator
  readonly editButton: Locator
  readonly statusBadges: Locator

  constructor(page: Page) {
    super(page)
    this.contentTable = page.locator('table')
    this.statusFilter = page.locator('[data-testid="status-filter"]')
    this.contentRows = page.locator('tbody tr')
    this.generateContentButton = page.getByRole('button', { name: /generate/i })
    this.deleteButton = page.getByRole('button', { name: /delete/i })
    this.editButton = page.getByRole('button', { name: /edit/i })
    this.statusBadges = page.locator('[data-testid="status-badge"]')
  }

  async goto() {
    await super.goto('/content')
  }

  async expectContentPageLoaded() {
    // Check URL contains /content
    expect(this.page.url()).toContain('/content')
    // Check for any visible content area
    const hasContent = await this.page.locator('main, nav, [class*="content"]').first().isVisible({ timeout: 10000 }).catch(() => false)
    expect(hasContent).toBeTruthy()
  }

  async getContentCount(): Promise<number> {
    await this.waitForPageLoad()
    return await this.contentRows.count()
  }

  async filterByStatus(status: string) {
    await this.statusFilter.click()
    await this.page.getByRole('option', { name: status }).click()
    await this.waitForPageLoad()
  }

  async selectContent(index: number) {
    const row = this.contentRows.nth(index)
    const checkbox = row.locator('input[type="checkbox"]')
    await checkbox.check()
  }

  async clickContentRow(index: number) {
    await this.contentRows.nth(index).click()
  }

  async generateContentForRow(index: number) {
    const row = this.contentRows.nth(index)
    await row.getByRole('button', { name: /generate/i }).click()
  }

  async deleteContent(index: number) {
    const row = this.contentRows.nth(index)
    await row.getByRole('button', { name: /delete/i }).click()
    // Confirm deletion if dialog appears
    const confirmButton = this.page.getByRole('button', { name: /confirm|yes|delete/i })
    if (await confirmButton.isVisible()) {
      await confirmButton.click()
    }
  }

  async updateContentStatus(index: number, newStatus: string) {
    const row = this.contentRows.nth(index)
    await row.getByRole('button', { name: /status|change/i }).click()
    await this.page.getByRole('option', { name: newStatus }).click()
  }

  async expectContentWithStatus(status: string) {
    const badge = this.page.locator(`text=${status}`)
    await expect(badge.first()).toBeVisible()
  }
}
