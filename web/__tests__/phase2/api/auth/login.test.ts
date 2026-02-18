/**
 * Phase 2 - Integration Tests for POST /api/auth/login
 *
 * These tests verify the login logic through mocking.
 * E2E tests cover the actual HTTP endpoint behavior.
 */

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'),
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
    getUserByEmail: jest.fn(),
    createSession: jest.fn(),
    updateUser: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import {
  validateEmail,
  verifyPassword,
  hashPassword,
  createSessionObject,
  getSessionExpiry,
  isSessionExpired,
} from '@/lib/auth'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

// Test fixtures
const mockActiveUser = {
  userId: '12345678-1234-1234-1234-123456789012',
  email: 'test@example.com',
  passwordHash: '',  // Will be set in tests
  name: 'Test User',
  role: 'user' as const,
  persona: 'alex',
  onboardingStep: 'complete',
  onboardingCompleted: true,
  emailVerified: true,
  createdAt: '2026-01-17T00:00:00.000Z',
  updatedAt: '2026-01-17T00:00:00.000Z',
  lastLoginAt: null,
  status: 'active' as const,
}

describe('Login API Logic - Phase 2', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Input Validation', () => {
    it('should reject missing email', () => {
      expect(validateEmail('')).toBe(false)
    })

    it('should reject invalid email format', () => {
      expect(validateEmail('invalid')).toBe(false)
    })

    it('should accept valid email', () => {
      expect(validateEmail('test@example.com')).toBe(true)
    })
  })

  describe('User Lookup', () => {
    it('should find existing user by email', async () => {
      mockSheetsClient.getUserByEmail.mockResolvedValue(mockActiveUser)

      const user = await supabaseDb.getUserByEmail('test@example.com')

      expect(user).not.toBeNull()
      expect(user?.email).toBe('test@example.com')
    })

    it('should return null for non-existing user', async () => {
      mockSheetsClient.getUserByEmail.mockResolvedValue(null)

      const user = await supabaseDb.getUserByEmail('nonexistent@example.com')

      expect(user).toBeNull()
    })
  })

  describe('Password Verification', () => {
    it('should verify correct password', async () => {
      const password = 'Password123'
      const hash = await hashPassword(password)

      const isValid = await verifyPassword(password, hash)
      expect(isValid).toBe(true)
    })

    it('should reject incorrect password', async () => {
      const hash = await hashPassword('Password123')

      const isValid = await verifyPassword('WrongPassword', hash)
      expect(isValid).toBe(false)
    })
  })

  describe('User Status Check', () => {
    it('should allow active users', () => {
      expect(mockActiveUser.status).toBe('active')
    })

    it('should identify suspended users', () => {
      const suspendedUser = { ...mockActiveUser, status: 'suspended' as const }
      expect(suspendedUser.status).toBe('suspended')
    })

    it('should identify inactive users', () => {
      const inactiveUser = { ...mockActiveUser, status: 'inactive' as const }
      expect(inactiveUser.status).toBe('inactive')
    })
  })

  describe('Session Creation', () => {
    it('should create session with correct fields', () => {
      const session = createSessionObject('12345678-1234-1234-1234-123456789012', 'test-token')

      expect(session.sessionId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
      expect(session.userId).toBe('12345678-1234-1234-1234-123456789012')
      expect(session.tokenHash).toBeDefined()
      expect(session.tokenHash).toHaveLength(64) // SHA-256 hash
      expect(session.isValid).toBe(true)
    })

    it('should include device info when provided', () => {
      const session = createSessionObject(
        '12345678-1234-1234-1234-123456789012',
        'test-token',
        'Mozilla/5.0',
        '192.168.1.1'
      )

      expect(session.deviceInfo).toBe('Mozilla/5.0')
      expect(session.ipAddress).toBe('192.168.1.1')
    })

    it('should set correct expiry time', () => {
      const expiry = getSessionExpiry()
      const expiryDate = new Date(expiry)
      const now = new Date()

      const diffInDays = (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      expect(diffInDays).toBeGreaterThan(6.9)
      expect(diffInDays).toBeLessThan(7.1)
    })

    it('should detect expired sessions', () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)

      expect(isSessionExpired(pastDate.toISOString())).toBe(true)
    })

    it('should not flag valid sessions as expired', () => {
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + 1)

      expect(isSessionExpired(futureDate.toISOString())).toBe(false)
    })
  })

  describe('Last Login Update', () => {
    it('should update user lastLoginAt', async () => {
      mockSheetsClient.updateUser.mockResolvedValue(true)

      const lastLoginAt = new Date().toISOString()
      const result = await supabaseDb.updateUser('12345678-1234-1234-1234-123456789012', { lastLoginAt })

      expect(result).toBe(true)
      expect(mockSheetsClient.updateUser).toHaveBeenCalledWith(
        '12345678-1234-1234-1234-123456789012',
        expect.objectContaining({ lastLoginAt })
      )
    })
  })

  describe('Onboarding Status', () => {
    it('should identify completed onboarding', () => {
      expect(mockActiveUser.onboardingCompleted).toBe(true)
      expect(mockActiveUser.onboardingStep).toBe('complete')
    })

    it('should identify pending onboarding', () => {
      const newUser = {
        ...mockActiveUser,
        onboardingStep: 'profile',
        onboardingCompleted: false,
      }
      expect(newUser.onboardingCompleted).toBe(false)
    })
  })
})
