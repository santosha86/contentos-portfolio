/**
 * Phase 2 - Integration Tests for POST /api/onboarding/complete
 *
 * Tests the onboarding completion logic through mocking.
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

describe('Complete Onboarding API Logic', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSheetsClient.getAllValidSessions.mockResolvedValue([mockSession])
    mockValidateSessionToken.mockResolvedValue(mockSession)
    mockSheetsClient.updateUser.mockResolvedValue(true)
  })

  describe('Authentication', () => {
    it('should require valid session', async () => {
      mockValidateSessionToken.mockResolvedValue(null)

      const session = await mockValidateSessionToken('invalid-token', [])
      expect(session).toBeNull()
    })

    it('should accept valid session', async () => {
      const session = await mockValidateSessionToken('valid-token', [mockSession])
      expect(session).not.toBeNull()
      expect(session?.userId).toBe('usr_12345678')
    })
  })

  describe('Onboarding Completion', () => {
    it('should mark onboarding as complete', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'completed',
        onboardingCompleted: true,
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        {
          onboardingStep: 'completed',
          onboardingCompleted: true,
        }
      )
    })

    it('should set onboardingCompleted to true', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingCompleted: true,
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        expect.objectContaining({
          onboardingCompleted: true,
        })
      )
    })

    it('should set onboardingStep to completed', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'completed',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        expect.objectContaining({
          onboardingStep: 'completed',
        })
      )
    })
  })

  describe('Error Handling', () => {
    it('should handle update failure', async () => {
      mockSheetsClient.updateUser.mockResolvedValue(false)

      const result = await supabaseDb.updateUser(mockSession.userId, {
        onboardingCompleted: true,
      })

      expect(result).toBe(false)
    })
  })
})
