import { Page, Locator, expect } from '@playwright/test'

/**
 * Phase 2 - Auth Page Objects for Login and Register pages
 */

export class LoginPage {
  readonly page: Page
  readonly emailInput: Locator
  readonly passwordInput: Locator
  readonly submitButton: Locator
  readonly errorAlert: Locator
  readonly registerLink: Locator
  readonly loadingSpinner: Locator

  constructor(page: Page) {
    this.page = page
    this.emailInput = page.locator('input[type="email"]')
    this.passwordInput = page.locator('input[type="password"]')
    this.submitButton = page.locator('button[type="submit"]')
    // Use more specific selector to avoid matching Next.js route announcer
    this.errorAlert = page.locator('[role="alert"]:not([id="__next-route-announcer__"])')
    this.registerLink = page.locator('a[href="/register"]')
    this.loadingSpinner = page.locator('[class*="animate-spin"]')
  }

  async goto() {
    await this.page.goto('/login')
    await this.page.waitForLoadState('networkidle')
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.submitButton.click()
  }

  async expectError(message: string) {
    await expect(this.errorAlert).toContainText(message)
  }

  async expectNoError() {
    await expect(this.errorAlert).not.toBeVisible()
  }

  async expectLoading() {
    await expect(this.loadingSpinner).toBeVisible()
  }

  async waitForNavigationTo(path: string) {
    await this.page.waitForURL(`**${path}**`)
  }
}

export class RegisterPage {
  readonly page: Page
  readonly nameInput: Locator
  readonly emailInput: Locator
  readonly passwordInput: Locator
  readonly confirmPasswordInput: Locator
  readonly submitButton: Locator
  readonly errorAlert: Locator
  readonly loginLink: Locator
  readonly loadingSpinner: Locator
  readonly passwordValidation: Locator

  constructor(page: Page) {
    this.page = page
    this.nameInput = page.locator('input#name')
    this.emailInput = page.locator('input#email')
    this.passwordInput = page.locator('input#password')
    this.confirmPasswordInput = page.locator('input#confirmPassword')
    this.submitButton = page.locator('button[type="submit"]')
    // Use more specific selector to avoid matching Next.js route announcer
    this.errorAlert = page.locator('[role="alert"]:not([id="__next-route-announcer__"])')
    this.loginLink = page.locator('a[href="/login"]')
    this.loadingSpinner = page.locator('[class*="animate-spin"]')
    this.passwordValidation = page.locator('text=At least 8 characters')
  }

  async goto() {
    await this.page.goto('/register')
    await this.page.waitForLoadState('networkidle')
  }

  async register(name: string, email: string, password: string, confirmPassword?: string) {
    await this.nameInput.fill(name)
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.confirmPasswordInput.fill(confirmPassword ?? password)
    await this.submitButton.click()
  }

  async expectError(message: string) {
    await expect(this.errorAlert).toContainText(message)
  }

  async expectNoError() {
    await expect(this.errorAlert).not.toBeVisible()
  }

  async expectPasswordValid() {
    // Check for green color indicating valid password
    const lengthCheck = this.page.locator('text=At least 8 characters')
    await expect(lengthCheck).toHaveClass(/text-green/)
  }

  async expectPasswordsMatch() {
    const matchCheck = this.page.locator('text=Passwords match')
    await expect(matchCheck).toBeVisible()
  }

  async expectPasswordsDontMatch() {
    const noMatchCheck = this.page.locator('text=Passwords do not match')
    await expect(noMatchCheck).toBeVisible()
  }

  async waitForNavigationTo(path: string) {
    await this.page.waitForURL(`**${path}**`)
  }
}
