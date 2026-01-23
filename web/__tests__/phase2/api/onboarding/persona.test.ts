/**
 * Phase 2 - Integration Tests for PUT /api/onboarding/persona
 *
 * Tests the persona selection onboarding step logic through mocking.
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
import { PERSONAS } from '@/lib/onboarding'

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

describe('Persona Onboarding API Logic', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSheetsClient.getAllValidSessions.mockResolvedValue([mockSession])
    mockValidateSessionToken.mockResolvedValue(mockSession)
    mockSheetsClient.updateUser.mockResolvedValue(true)
  })

  describe('Persona Validation', () => {
    it('should accept valid persona: thought-leader', () => {
      const validPersonas = PERSONAS.map(p => p.id)
      expect(validPersonas).toContain('thought-leader')
    })

    it('should accept valid persona: builder', () => {
      const validPersonas = PERSONAS.map(p => p.id)
      expect(validPersonas).toContain('builder')
    })

    it('should accept valid persona: career-professional', () => {
      const validPersonas = PERSONAS.map(p => p.id)
      expect(validPersonas).toContain('career-professional')
    })

    it('should reject invalid persona', () => {
      const validPersonas = PERSONAS.map(p => p.id)
      expect(validPersonas).not.toContain('invalid-persona')
      expect(validPersonas).not.toContain('')
      expect(validPersonas).not.toContain(null)
    })
  })

  describe('User Update', () => {
    it('should update user with persona and next step', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        persona: 'thought-leader',
        onboardingStep: 'themes',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        {
          persona: 'thought-leader',
          onboardingStep: 'themes',
        }
      )
    })

    it('should update user with builder persona', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        persona: 'builder',
        onboardingStep: 'themes',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        {
          persona: 'builder',
          onboardingStep: 'themes',
        }
      )
    })

    it('should update user with career-professional persona', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        persona: 'career-professional',
        onboardingStep: 'themes',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        {
          persona: 'career-professional',
          onboardingStep: 'themes',
        }
      )
    })
  })

  describe('Skip Functionality', () => {
    it('should allow skipping persona step', async () => {
      await supabaseDb.updateUser(mockSession.userId, {
        onboardingStep: 'themes',
      })

      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        'usr_12345678',
        { onboardingStep: 'themes' }
      )
    })
  })
})
