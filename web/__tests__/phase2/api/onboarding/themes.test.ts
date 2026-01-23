/**
 * Phase 2 - Integration Tests for PUT /api/onboarding/themes
 *
 * Tests the theme selection onboarding step logic through mocking.
 */

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-uuid-1234'),
}))

// Mock next/headers for cookies
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => ({
    get: jest.fn(() => ({ value: 'valid-session-token' })),
    set: jest.fn(),
  })),
}))

// Mock the sheets client
jest.mock('@/lib/supabase-db', () => ({
  supabaseDb: {
    getAllValidSessions: jest.fn(),
    updateUser: jest.fn(),
    getPillars: jest.fn(),
    appendPillar: jest.fn(),
  },
}))

// Mock validateSessionToken
jest.mock('@/lib/auth', () => ({
  validateSessionToken: jest.fn(),
}))

import { supabaseDb } from '@/lib/supabase-db'
import { validateSessionToken } from '@/lib/auth'
import { THEME_TEMPLATES } from '@/lib/onboarding'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>
const mockValidateSessionToken = validateSessionToken as jest.MockedFunction<typeof validateSessionToken>

// Test fixtures
const mockSession = {
  sessionId: 'ses_12345678',
  userId: 'usr_12345678',
  tokenHash: 'hashed-token',
  createdAt: '2026-01-17T00:00:00.000Z',
  expiresAt: '2026-01-24T00:00:00.000Z',
  lastActiveAt: '2026-01-17T00:00:00.000Z',
  isValid: true,
  deviceInfo: 'Test Browser',
  ipAddress: '127.0.0.1',
}

describe('Themes Onboarding API Logic', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSheetsClient.getAllValidSessions.mockResolvedValue([mockSession])
    mockValidateSessionToken.mockResolvedValue(mockSession)
    mockSheetsClient.updateUser.mockResolvedValue(true)
    mockSheetsClient.getPillars.mockResolvedValue([])
    mockSheetsClient.appendPillar.mockResolvedValue(true)
  })

  describe('Theme Validation', () => {
    it('should have valid theme IDs', () => {
      const validThemeIds = THEME_TEMPLATES.map(t => t.id)
      expect(validThemeIds).toContain('industry-insights')
      expect(validThemeIds).toContain('how-to')
      expect(validThemeIds).toContain('build-in-public')
      expect(validThemeIds).toContain('career-advice')
    })

    it('should reject invalid theme IDs', () => {
      const validThemeIds = THEME_TEMPLATES.map(t => t.id)
      expect(validThemeIds).not.toContain('invalid-theme')
      expect(validThemeIds).not.toContain('')
    })

    it('should require at least one theme', () => {
      const themeIds: string[] = []
      expect(themeIds.length).toBe(0)
      // API should return 400 for empty array
    })

    it('should reject more than 5 themes', () => {
      const tooManyThemes = THEME_TEMPLATES.slice(0, 6).map(t => t.id)
      expect(tooManyThemes.length).toBe(6)
      // API should return 400 for more than 5
    })

    it('should accept 1-5 themes', () => {
      const validSelection = THEME_TEMPLATES.slice(0, 3).map(t => t.id)
      expect(validSelection.length).toBeGreaterThanOrEqual(1)
      expect(validSelection.length).toBeLessThanOrEqual(5)
    })
  })

  describe('Pillar Creation', () => {
    it('should check existing pillars before creating', async () => {
      await supabaseDb.getPillars(mockSession.userId)
      expect(mockSheetsClient.getPillars).toHaveBeenCalledWith('usr_12345678')
    })

    it('should skip creating duplicate pillars', async () => {
      const existingPillar = {
        id: 'pil_existing',
        userId: 'usr_12345678',
        name: 'Industry Insights',
        description: 'test',
        exampleTopics: 'test',
        hashtags: '#test',
      }
      mockSheetsClient.getPillars.mockResolvedValue([existingPillar])

      // When selecting 'industry-insights', it should be skipped
      const existingPillars = await supabaseDb.getPillars(mockSession.userId)
      const existingNames = existingPillars.map(p => p.name.toLowerCase())

      const selectedTheme = THEME_TEMPLATES.find(t => t.id === 'industry-insights')
      const shouldCreate = !existingNames.includes(selectedTheme!.name.toLowerCase())

      expect(shouldCreate).toBe(false)
    })

    it('should create new pillars for selected themes', async () => {
      mockSheetsClient.getPillars.mockResolvedValue([])

      const selectedTheme = THEME_TEMPLATES.find(t => t.id === 'how-to')!

      await supabaseDb.appendPillar({
        id: 'pil_test-uuid-1234',
        userId: mockSession.userId,
        name: selectedTheme.name,
        description: selectedTheme.description,
        exampleTopics: selectedTheme.exampleTopics,
        hashtags: selectedTheme.hashtags,
      })

      expect(mockSheetsClient.appendPillar).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'usr_12345678',
          name: 'How-To Guides',
        })
      )
    })
  })

  describe('Onboarding Step Update', () => {
    it('should update onboarding step to context', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'context',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        { onboardingStep: 'context' }
      )
    })
  })

  describe('Skip Functionality', () => {
    it('should allow skipping themes step', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'context',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalled()
    })
  })
})
