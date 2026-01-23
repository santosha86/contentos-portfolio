import { Page, Locator, expect } from '@playwright/test'
import { BasePage } from './base.page'

/**
 * Dashboard Page Object
 */
export class DashboardPage extends BasePage {
  readonly statsCards: Locator
  readonly generateTopicsButton: Locator
  readonly refreshButton: Locator
  readonly scheduleSection: Locator
  readonly contentPipelineSection: Locator

  constructor(page: Page) {
    super(page)
    this.statsCards = page.locator('[data-testid="stats-card"]')
    this.generateTopicsButton = page.getByRole('button', { name: /generate/i })
    this.refreshButton = page.getByRole('button', { name: /refresh/i })
    this.scheduleSection = page.locator('text=Weekly Schedule').locator('..')
    this.contentPipelineSection = page.locator('text=Content Pipeline').locator('..')
  }

  async goto() {
    await super.goto('/')
  }

  async expectDashboardLoaded() {
    await expect(this.page).toHaveURL('/')
    // Check for main dashboard elements - use heading for specificity
    await expect(this.page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  }

  async getStatValue(statName: string): Promise<string> {
    const statCard = this.page.locator(`text=${statName}`).locator('..')
    const value = await statCard.locator('[data-testid="stat-value"]').textContent()
    return value || '0'
  }

  async clickGenerateTopics() {
    await this.generateTopicsButton.click()
  }

  async expectScheduleVisible() {
    await expect(this.scheduleSection).toBeVisible()
  }

  async expectPipelineVisible() {
    await expect(this.contentPipelineSection).toBeVisible()
  }
}
