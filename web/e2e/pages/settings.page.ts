import { Page, Locator, expect } from '@playwright/test'
import { BasePage } from './base.page'

/**
 * Settings Page Object
 */
export class SettingsPage extends BasePage {
  readonly voiceSection: Locator
  readonly scheduleSection: Locator
  readonly integrationSection: Locator
  readonly voiceInputs: Locator
  readonly saveVoiceButton: Locator
  readonly editVoiceButton: Locator
  readonly cancelVoiceButton: Locator
  readonly addFieldButton: Locator
  readonly removeFieldButtons: Locator

  constructor(page: Page) {
    super(page)
    this.voiceSection = page.locator('text=Voice').locator('..')
    this.scheduleSection = page.locator('text=Schedule').locator('..')
    this.integrationSection = page.locator('text=Integration').locator('..')
    this.voiceInputs = page.locator('[data-testid="voice-input"]')
    this.saveVoiceButton = page.getByRole('button', { name: /save/i })
    this.editVoiceButton = page.getByRole('button', { name: /edit/i })
    this.cancelVoiceButton = page.getByRole('button', { name: /cancel/i })
    this.addFieldButton = page.getByRole('button', { name: /add field/i })
    this.removeFieldButtons = page.locator('button:has(svg[class*="x"])')
  }

  async goto() {
    await super.goto('/settings')
  }

  async expectSettingsPageLoaded() {
    await expect(this.page).toHaveURL('/settings')
    // Use first() since nav also has "Settings" text
    await expect(this.page.getByText(/Settings/i).first()).toBeVisible()
  }

  async expectVoiceSectionVisible() {
    await expect(this.voiceSection).toBeVisible()
  }

  async expectScheduleSectionVisible() {
    await expect(this.scheduleSection).toBeVisible()
  }

  async editVoice() {
    await this.editVoiceButton.click()
  }

  async saveVoice() {
    await this.saveVoiceButton.click()
    await this.waitForPageLoad()
  }

  async cancelVoiceEdit() {
    await this.cancelVoiceButton.click()
  }

  async addVoiceField(key: string, value: string) {
    await this.addFieldButton.click()
    const inputs = this.page.locator('input')
    const lastKeyInput = inputs.nth(-2)
    const lastValueInput = inputs.nth(-1)
    await lastKeyInput.fill(key)
    await lastValueInput.fill(value)
  }

  async getVoiceFieldCount(): Promise<number> {
    const rows = this.page.locator('[data-testid="voice-row"]')
    return await rows.count()
  }

  async expectIntegrationStatus(integration: string, status: 'configured' | 'not configured') {
    const integrationRow = this.page.locator(`text=${integration}`).locator('..')
    const statusText = status === 'configured' ? /configured|connected/i : /not configured|disconnected/i
    await expect(integrationRow).toContainText(statusText)
  }
}
