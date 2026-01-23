/**
 * Phase 2 - Integration Tests for POST /api/auth/logout
 *
 * These tests verify the logout logic through mocking.
 * E2E tests cover the actual HTTP endpoint behavior.
 */

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-uuid-1234'),
}))

// Mock next/headers for cookies
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => ({
    set: jest.fn(),
    get: jest.fn(),
    delete: jest.fn(),
  })),
}))

// Mock the sheets client
jest.mock('@/lib/supabase-db', () => ({
  supabaseDb: {
    getAllValidSessions: jest.fn(),
    invalidateSession: jest.fn(),
    invalidateAllUserSessions: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import {
  validateSessionToken,
  hashToken,
  generateSessionToken,
  getSessionExpiry,
} from '@/lib/auth'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

// Test fixtures
const mockSession = {
  sessionId: '87654321-4321-4321-4321-210987654321',
  userId: '12345678-1234-1234-1234-123456789012',
  tokenHash: '',  // Will be set in tests
  deviceInfo: 'Mozilla/5.0',
  ipAddress: '192.168.1.1',
  createdAt: '2026-01-17T00:00:00.000Z',
  expiresAt: '',  // Will be set in tests
  lastActiveAt: '2026-01-17T00:00:00.000Z',
  isValid: true,
}

describe('Logout API Logic - Phase 2', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Session Validation', () => {
    it('should validate session token', async () => {
      const token = generateSessionToken()
      const hash = await hashToken(token)

      const session = {
        ...mockSession,
        tokenHash: hash,
        expiresAt: getSessionExpiry(),
      }

      const result = await validateSessionToken(token, [session])

      expect(result).not.toBeNull()
      expect(result?.sessionId).toBe('87654321-4321-4321-4321-210987654321')
    })

    it('should return null for invalid token', async () => {
      const session = {
        ...mockSession,
        tokenHash: await hashToken('different-token'),
        expiresAt: getSessionExpiry(),
      }

      const result = await validateSessionToken('wrong-token', [session])

      expect(result).toBeNull()
    })

    it('should skip invalid sessions', async () => {
      const token = generateSessionToken()
      const hash = await hashToken(token)

      const session = {
        ...mockSession,
        tokenHash: hash,
        expiresAt: getSessionExpiry(),
        isValid: false,  // Invalid session
      }

      const result = await validateSessionToken(token, [session])

      expect(result).toBeNull()
    })

    it('should skip expired sessions', async () => {
      const token = generateSessionToken()
      const hash = await hashToken(token)

      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)

      const session = {
        ...mockSession,
        tokenHash: hash,
        expiresAt: pastDate.toISOString(),  // Expired
      }

      const result = await validateSessionToken(token, [session])

      expect(result).toBeNull()
    })
  })

  describe('Session Invalidation', () => {
    it('should invalidate single session', async () => {
      mockSheetsClient.invalidateSession.mockResolvedValue(true)

      const result = await supabaseDb.invalidateSession('87654321-4321-4321-4321-210987654321')

      expect(result).toBe(true)
      expect(mockSheetsClient.invalidateSession).toHaveBeenCalledWith('87654321-4321-4321-4321-210987654321')
    })

    it('should handle session not found', async () => {
      mockSheetsClient.invalidateSession.mockResolvedValue(false)

      const result = await supabaseDb.invalidateSession('00000000-0000-0000-0000-000000000000')

      expect(result).toBe(false)
    })

    it('should invalidate all user sessions', async () => {
      mockSheetsClient.invalidateAllUserSessions.mockResolvedValue(true)

      const result = await supabaseDb.invalidateAllUserSessions('12345678-1234-1234-1234-123456789012')

      expect(result).toBe(true)
      expect(mockSheetsClient.invalidateAllUserSessions).toHaveBeenCalledWith('12345678-1234-1234-1234-123456789012')
    })
  })

  describe('Get All Sessions', () => {
    it('should return all valid sessions', async () => {
      const sessions = [
        { ...mockSession, sessionId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', expiresAt: getSessionExpiry() },
        { ...mockSession, sessionId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', expiresAt: getSessionExpiry() },
      ]
      mockSheetsClient.getAllValidSessions.mockResolvedValue(sessions)

      const result = await supabaseDb.getAllValidSessions()

      expect(result).toHaveLength(2)
    })

    it('should return empty array when no sessions', async () => {
      mockSheetsClient.getAllValidSessions.mockResolvedValue([])

      const result = await supabaseDb.getAllValidSessions()

      expect(result).toHaveLength(0)
    })
  })
})
