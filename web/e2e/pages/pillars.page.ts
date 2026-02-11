import { Page, Locator, expect } from '@playwright/test'
import { BasePage } from './base.page'

/**
 * Pillars Page Object
 */
export class PillarsPage extends BasePage {
  readonly pillarCards: Locator
  readonly addPillarButton: Locator
  readonly pillarNameInput: Locator
  readonly pillarDescriptionInput: Locator
  readonly saveButton: Locator
  readonly cancelButton: Locator
  readonly deleteButtons: Locator
  readonly editButtons: Locator

  constructor(page: Page) {
    super(page)
    this.pillarCards = page.locator('[data-testid="pillar-card"]')
    this.addPillarButton = page.getByRole('button', { name: /add|new|create/i })
    this.pillarNameInput = page.locator('input[name="name"], input[placeholder*="name" i]')
    this.pillarDescriptionInput = page.locator('textarea[name="description"], textarea[placeholder*="description" i]')
    this.saveButton = page.getByRole('button', { name: /save/i })
    this.cancelButton = page.getByRole('button', { name: /cancel/i })
    this.deleteButtons = page.locator('button[aria-label*="delete" i], button:has(svg[class*="trash"])')
    this.editButtons = page.locator('button[aria-label*="edit" i], button:has(svg[class*="pencil"])')
  }

  async goto() {
    await super.goto('/pillars')
  }

  async expectPillarsPageLoaded() {
    await expect(this.page).toHaveURL('/pillars')
    // Page now uses "Themes" instead of "Pillars" - use first() since nav also has these texts
    await expect(this.page.getByText(/Themes|Pillars|Content Pillars/i).first()).toBeVisible()
  }

  async getPillarCount(): Promise<number> {
    await this.waitForPageLoad()
    // Count pillar items in the list/grid
    const pillars = this.page.locator('[class*="card"], [class*="pillar"]')
    return await pillars.count()
  }

  async addPillar(name: string, description: string) {
    await this.addPillarButton.click()
    await this.pillarNameInput.fill(name)
    await this.pillarDescriptionInput.fill(description)
    await this.saveButton.click()
    await this.waitForPageLoad()
  }

  async editPillar(pillarName: string, newName: string, newDescription: string) {
    const pillarCard = this.page.locator(`text=${pillarName}`).locator('..')
    await pillarCard.getByRole('button', { name: /edit/i }).click()
    await this.pillarNameInput.clear()
    await this.pillarNameInput.fill(newName)
    await this.pillarDescriptionInput.clear()
    await this.pillarDescriptionInput.fill(newDescription)
    await this.saveButton.click()
    await this.waitForPageLoad()
  }

  async deletePillar(pillarName: string) {
    const pillarCard = this.page.locator(`text=${pillarName}`).locator('..')
    await pillarCard.getByRole('button', { name: /delete/i }).click()
    // Confirm if needed
    const confirmButton = this.page.getByRole('button', { name: /confirm|yes/i })
    if (await confirmButton.isVisible()) {
      await confirmButton.click()
    }
    await this.waitForPageLoad()
  }

  async expectPillarExists(pillarName: string) {
    await expect(this.page.getByText(pillarName)).toBeVisible()
  }

  async expectPillarNotExists(pillarName: string) {
    await expect(this.page.getByText(pillarName)).not.toBeVisible()
  }
}
