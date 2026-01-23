import { Page, Locator, expect } from '@playwright/test'
import { BasePage } from './base.page'

/**
 * Templates Page Object
 */
export class TemplatesPage extends BasePage {
  readonly templateCards: Locator
  readonly templateTabs: Locator
  readonly pillarSelect: Locator
  readonly angleSelect: Locator
  readonly contextInput: Locator
  readonly generateButton: Locator
  readonly generatedContent: Locator
  readonly saveButton: Locator
  readonly platformTabs: Locator

  constructor(page: Page) {
    super(page)
    this.templateCards = page.locator('[data-testid="template-card"]')
    this.templateTabs = page.locator('[role="tablist"]')
    this.pillarSelect = page.locator('select[name="pillar"], [data-testid="pillar-select"]')
    this.angleSelect = page.locator('select[name="angle"], [data-testid="angle-select"]')
    this.contextInput = page.locator('textarea[name="context"], textarea[placeholder*="context" i]')
    this.generateButton = page.getByRole('button', { name: /generate/i })
    this.generatedContent = page.locator('[data-testid="generated-content"], textarea[readonly]')
    this.saveButton = page.getByRole('button', { name: /save/i })
    this.platformTabs = page.locator('[role="tab"]')
  }

  async goto() {
    await super.goto('/templates')
  }

  async expectTemplatesPageLoaded() {
    await expect(this.page).toHaveURL('/templates')
    // Use heading for specificity
    await expect(this.page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  }

  async selectPlatformTab(platform: 'linkedin' | 'twitter') {
    const tabName = platform === 'linkedin' ? /LinkedIn/i : /Twitter|X/i
    await this.page.getByRole('tab', { name: tabName }).click()
  }

  async selectPillar(pillarName: string) {
    await this.pillarSelect.click()
    await this.page.getByRole('option', { name: pillarName }).click()
  }

  async selectAngle(angleName: string) {
    await this.angleSelect.click()
    await this.page.getByRole('option', { name: angleName }).click()
  }

  async enterContext(context: string) {
    await this.contextInput.fill(context)
  }

  async generateContent() {
    await this.generateButton.click()
    // Wait for generation to complete
    await this.page.waitForTimeout(2000)
  }

  async expectGeneratedContentVisible() {
    await expect(this.generatedContent).toBeVisible()
  }

  async getGeneratedContent(): Promise<string> {
    return await this.generatedContent.inputValue() || await this.generatedContent.textContent() || ''
  }

  async saveContent() {
    await this.saveButton.click()
    await this.waitForPageLoad()
  }

  async useTemplate(templateIndex: number) {
    const card = this.templateCards.nth(templateIndex)
    await card.getByRole('button', { name: /use/i }).click()
  }
}
