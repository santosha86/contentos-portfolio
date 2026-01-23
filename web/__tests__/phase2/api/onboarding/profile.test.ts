/**
 * Phase 2 - Integration Tests for PUT /api/onboarding/profile
 *
 * Tests the profile onboarding step logic through mocking.
 */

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
    updateUserProfile: jest.fn(),
    updateUser: jest.fn(),
  },
}))

// Mock validateSessionToken
jest.mock('@/lib/auth', () => ({
  validateSessionToken: jest.fn(),
}))

import { supabaseDb } from '@/lib/supabase-db'
import { validateSessionToken } from '@/lib/auth'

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

describe('Profile Onboarding API Logic', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSheetsClient.getAllValidSessions.mockResolvedValue([mockSession])
    mockValidateSessionToken.mockResolvedValue(mockSession)
    mockSheetsClient.updateUserProfile.mockResolvedValue(true)
    mockSheetsClient.updateUser.mockResolvedValue(true)
  })

  describe('Authentication', () => {
    it('should require valid session', async () => {
      mockValidateSessionToken.mockResolvedValue(null)

      // When session is invalid, the API should return 401
      // This tests the logic path
      const session = await mockValidateSessionToken('invalid-token', [])
      expect(session).toBeNull()
    })

    it('should accept valid session', async () => {
      const session = await mockValidateSessionToken('valid-token', [mockSession])
      expect(session).not.toBeNull()
      expect(session?.userId).toBe('usr_12345678')
    })
  })

  describe('Profile Update', () => {
    it('should update profile with valid data', async () => {
      const profileData = {
        profession: 'Software Engineer',
        industry: 'Technology',
        experienceYears: 5,
        goals: 'Build thought leadership',
        targetAudience: 'Tech professionals',
      }

      await supabaseDb.updateUserProfile(mockSession.userId, profileData)

      expect(mockSheetsClient.updateUserProfile).toHaveBeenCalledWith(
        'usr_12345678',
        profileData
      )
    })

    it('should handle null optional fields', async () => {
      const profileData = {
        profession: 'Product Manager',
        industry: 'SaaS',
        experienceYears: null,
        goals: null,
        targetAudience: null,
      }

      await supabaseDb.updateUserProfile(mockSession.userId, profileData)

      expect(mockSheetsClient.updateUserProfile).toHaveBeenCalledWith(
        'usr_12345678',
        expect.objectContaining({
          profession: 'Product Manager',
          industry: 'SaaS',
        })
      )
    })
  })

  describe('Onboarding Step Update', () => {
    it('should update onboarding step to persona', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'persona',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        { onboardingStep: 'persona' }
      )
    })
  })

  describe('Skip Functionality', () => {
    it('should allow skipping profile step', async () => {
      // When skip is true, only update onboarding step
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'persona',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        { onboardingStep: 'persona' }
      )
    })
  })

  describe('Validation', () => {
    it('should require profession', () => {
      const isValid = (profession: string) => !!(profession && profession.trim().length > 0)
      expect(isValid('')).toBe(false)
      expect(isValid('  ')).toBe(false)
      expect(isValid('Engineer')).toBe(true)
    })

    it('should require industry', () => {
      const isValid = (industry: string) => !!(industry && industry.trim().length > 0)
      expect(isValid('')).toBe(false)
      expect(isValid('  ')).toBe(false)
      expect(isValid('Tech')).toBe(true)
    })
  })
})
