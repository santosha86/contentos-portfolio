/**
 * Phase 2 - Unit Tests for Authentication Utilities (lib/auth.ts)
 *
 * Tests cover:
 * - ID generation (user, session)
 * - Password hashing and verification
 * - Token hashing and verification
 * - Session management utilities
 * - Validation functions
 * - Object creation helpers
 */

// Mock uuid before importing auth
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'),
}))

import {
  generateUserId,
  generateSessionId,
  generateSessionToken,
  hashPassword,
  verifyPassword,
  hashToken,
  hashTokenLegacy,
  verifyTokenLegacy,
  getSessionExpiry,
  isSessionExpired,
  validateEmail,
  validatePassword,
  validateName,
  createUserObject,
  createSessionObject,
  createProfileObject,
  validateSessionToken,
} from '@/lib/auth'

// Get mocked uuid for counter-based uniqueness testing
const mockUuid = require('uuid')

describe('Auth Utilities - Phase 2', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('ID Generation', () => {
    describe('generateUserId', () => {
      it('should generate a valid UUID', () => {
        const userId = generateUserId()
        // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
        expect(userId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
      })

      it('should generate unique IDs when uuid returns different values', () => {
        mockUuid.v4
          .mockReturnValueOnce('11111111-1111-1111-1111-111111111111')
          .mockReturnValueOnce('22222222-2222-2222-2222-222222222222')
          .mockReturnValueOnce('33333333-3333-3333-3333-333333333333')

        const id1 = generateUserId()
        const id2 = generateUserId()
        const id3 = generateUserId()

        expect(id1).not.toBe(id2)
        expect(id2).not.toBe(id3)
        expect(id1).not.toBe(id3)
      })
    })

    describe('generateSessionId', () => {
      it('should generate a valid UUID', () => {
        const sessionId = generateSessionId()
        // UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
        expect(sessionId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
      })

      it('should generate unique IDs when uuid returns different values', () => {
        mockUuid.v4
          .mockReturnValueOnce('11111111-1111-1111-1111-111111111111')
          .mockReturnValueOnce('22222222-2222-2222-2222-222222222222')

        const id1 = generateSessionId()
        const id2 = generateSessionId()
        expect(id1).not.toBe(id2)
      })
    })

    describe('generateSessionToken', () => {
      it('should generate a 64+ character token', () => {
        const token = generateSessionToken()
        expect(token.length).toBeGreaterThanOrEqual(64)
      })

      it('should generate unique tokens when uuid returns different values', () => {
        mockUuid.v4
          .mockReturnValueOnce('11111111-1111-1111-1111-111111111111')
          .mockReturnValueOnce('22222222-2222-2222-2222-222222222222')
          .mockReturnValueOnce('33333333-3333-3333-3333-333333333333')
          .mockReturnValueOnce('44444444-4444-4444-4444-444444444444')

        const token1 = generateSessionToken()
        const token2 = generateSessionToken()
        expect(token1).not.toBe(token2)
      })

      it('should only contain valid UUID characters', () => {
        const token = generateSessionToken()
        expect(token).toMatch(/^[a-f0-9-]+$/)
      })
    })
  })

  describe('Password Hashing', () => {
    describe('hashPassword', () => {
      it('should hash a password', async () => {
        const password = 'TestPassword123'
        const hash = await hashPassword(password)

        expect(hash).toBeDefined()
        expect(hash).not.toBe(password)
        expect(hash.startsWith('$2')).toBe(true) // bcrypt hash prefix
      })

      it('should generate different hashes for same password', async () => {
        const password = 'TestPassword123'
        const hash1 = await hashPassword(password)
        const hash2 = await hashPassword(password)

        expect(hash1).not.toBe(hash2)
      })
    })

    describe('verifyPassword', () => {
      it('should verify correct password', async () => {
        const password = 'TestPassword123'
        const hash = await hashPassword(password)

        const isValid = await verifyPassword(password, hash)
        expect(isValid).toBe(true)
      })

      it('should reject incorrect password', async () => {
        const password = 'TestPassword123'
        const hash = await hashPassword(password)

        const isValid = await verifyPassword('WrongPassword', hash)
        expect(isValid).toBe(false)
      })

      it('should reject empty password', async () => {
        const hash = await hashPassword('TestPassword123')

        const isValid = await verifyPassword('', hash)
        expect(isValid).toBe(false)
      })
    })
  })

  describe('Token Hashing', () => {
    describe('hashToken (SHA-256 - O(1) lookup)', () => {
      it('should hash a token deterministically', () => {
        const token = generateSessionToken()
        const hash1 = hashToken(token)
        const hash2 = hashToken(token)

        expect(hash1).toBeDefined()
        expect(hash1).not.toBe(token)
        expect(hash1).toBe(hash2) // Deterministic - same input = same output
        expect(hash1).toHaveLength(64) // SHA-256 produces 64 hex chars
      })

      it('should produce different hashes for different tokens', () => {
        const token1 = 'token-1'
        const token2 = 'token-2'
        const hash1 = hashToken(token1)
        const hash2 = hashToken(token2)

        expect(hash1).not.toBe(hash2)
      })
    })

    describe('verifyTokenLegacy (bcrypt - for backward compatibility)', () => {
      it('should verify correct token', async () => {
        const token = generateSessionToken()
        const hash = await hashTokenLegacy(token)

        const isValid = await verifyTokenLegacy(token, hash)
        expect(isValid).toBe(true)
      })

      it('should reject incorrect token', async () => {
        const token = generateSessionToken()
        const hash = await hashTokenLegacy(token)

        const isValid = await verifyTokenLegacy('wrong-token', hash)
        expect(isValid).toBe(false)
      })
    })
  })

  describe('Session Expiry', () => {
    describe('getSessionExpiry', () => {
      it('should return a date 7 days in the future', () => {
        const expiry = getSessionExpiry()
        const expiryDate = new Date(expiry)
        const now = new Date()

        const diffInDays = (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        expect(diffInDays).toBeGreaterThan(6.9)
        expect(diffInDays).toBeLessThan(7.1)
      })

      it('should return valid ISO string', () => {
        const expiry = getSessionExpiry()
        expect(() => new Date(expiry)).not.toThrow()
        expect(expiry).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
      })
    })

    describe('isSessionExpired', () => {
      it('should return false for future date', () => {
        const futureDate = new Date()
        futureDate.setDate(futureDate.getDate() + 1)

        expect(isSessionExpired(futureDate.toISOString())).toBe(false)
      })

      it('should return true for past date', () => {
        const pastDate = new Date()
        pastDate.setDate(pastDate.getDate() - 1)

        expect(isSessionExpired(pastDate.toISOString())).toBe(true)
      })

      it('should return true for current time (just expired)', () => {
        const now = new Date()
        now.setSeconds(now.getSeconds() - 1)

        expect(isSessionExpired(now.toISOString())).toBe(true)
      })
    })
  })

  describe('Validation Functions', () => {
    describe('validateEmail', () => {
      it('should accept valid emails', () => {
        expect(validateEmail('test@example.com')).toBe(true)
        expect(validateEmail('user.name@domain.co.uk')).toBe(true)
        expect(validateEmail('user+tag@gmail.com')).toBe(true)
      })

      it('should reject invalid emails', () => {
        expect(validateEmail('invalid')).toBe(false)
        expect(validateEmail('no@domain')).toBe(false)
        expect(validateEmail('@nodomain.com')).toBe(false)
        expect(validateEmail('spaces in@email.com')).toBe(false)
        expect(validateEmail('')).toBe(false)
      })
    })

    describe('validatePassword', () => {
      it('should accept valid passwords', () => {
        const result = validatePassword('Password1')
        expect(result.valid).toBe(true)
        expect(result.message).toBe('')
      })

      it('should accept password with minimum requirements', () => {
        const result = validatePassword('abcdefg1')
        expect(result.valid).toBe(true)
      })

      it('should reject short passwords', () => {
        const result = validatePassword('Pass1')
        expect(result.valid).toBe(false)
        expect(result.message).toContain('8 characters')
      })

      it('should reject passwords without numbers', () => {
        const result = validatePassword('PasswordNoNumber')
        expect(result.valid).toBe(false)
        expect(result.message).toContain('number')
      })

      it('should reject empty passwords', () => {
        const result = validatePassword('')
        expect(result.valid).toBe(false)
      })
    })

    describe('validateName', () => {
      it('should accept valid names', () => {
        expect(validateName('John Doe').valid).toBe(true)
        expect(validateName('Jo').valid).toBe(true)
        expect(validateName('A'.repeat(100)).valid).toBe(true)
      })

      it('should reject short names', () => {
        const result = validateName('J')
        expect(result.valid).toBe(false)
        expect(result.message).toContain('2 characters')
      })

      it('should reject long names', () => {
        const result = validateName('A'.repeat(101))
        expect(result.valid).toBe(false)
        expect(result.message).toContain('100 characters')
      })
    })
  })

  describe('Object Creation Helpers', () => {
    describe('createUserObject', () => {
      it('should create a valid user object', () => {
        const user = createUserObject('test@example.com', 'hashedpassword', 'Test User')

        expect(user.userId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
        expect(user.email).toBe('test@example.com')
        expect(user.passwordHash).toBe('hashedpassword')
        expect(user.name).toBe('Test User')
        expect(user.persona).toBeNull()
        expect(user.onboardingStep).toBe('pending')
        expect(user.onboardingCompleted).toBe(false)
        expect(user.emailVerified).toBe(false)
        expect(user.status).toBe('active')
        expect(user.createdAt).toBeDefined()
        expect(user.updatedAt).toBeDefined()
        expect(user.lastLoginAt).toBeNull()
      })

      it('should normalize email to lowercase and trim', () => {
        const user = createUserObject('  TEST@EXAMPLE.COM  ', 'hash', 'User')
        expect(user.email).toBe('test@example.com')
      })

      it('should trim name', () => {
        const user = createUserObject('test@example.com', 'hash', '  John Doe  ')
        expect(user.name).toBe('John Doe')
      })
    })

    describe('createSessionObject', () => {
      it('should create a valid session object', () => {
        const session = createSessionObject('12345678-1234-1234-1234-123456789012', 'test-token')

        expect(session.sessionId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
        expect(session.userId).toBe('12345678-1234-1234-1234-123456789012')
        expect(session.tokenHash).toBeDefined()
        expect(session.tokenHash).not.toBe('test-token')
        expect(session.tokenHash).toHaveLength(64) // SHA-256 hash
        expect(session.deviceInfo).toBeNull()
        expect(session.ipAddress).toBeNull()
        expect(session.isValid).toBe(true)
        expect(session.createdAt).toBeDefined()
        expect(session.expiresAt).toBeDefined()
        expect(session.lastActiveAt).toBeDefined()
      })

      it('should include optional device info and IP', () => {
        const session = createSessionObject(
          '12345678-1234-1234-1234-123456789012',
          'test-token',
          'Mozilla/5.0',
          '192.168.1.1'
        )

        expect(session.deviceInfo).toBe('Mozilla/5.0')
        expect(session.ipAddress).toBe('192.168.1.1')
      })
    })

    describe('createProfileObject', () => {
      it('should create a valid profile object with defaults', () => {
        const profile = createProfileObject('12345678-1234-1234-1234-123456789012')

        expect(profile.userId).toBe('12345678-1234-1234-1234-123456789012')
        expect(profile.profession).toBeNull()
        expect(profile.industry).toBeNull()
        expect(profile.experienceYears).toBeNull()
        expect(profile.platformPrimary).toBe('linkedin')
        expect(profile.platformSecondary).toBeNull()
        expect(profile.createdAt).toBeDefined()
        expect(profile.updatedAt).toBeDefined()
      })
    })
  })

  describe('Session Token Validation', () => {
    describe('validateSessionToken', () => {
      it('should return session for valid token', async () => {
        const token = generateSessionToken()
        const hash = await hashToken(token)

        const sessions = [
          {
            sessionId: '87654321-4321-4321-4321-210987654321',
            userId: '12345678-1234-1234-1234-123456789012',
            tokenHash: hash,
            deviceInfo: null,
            ipAddress: null,
            createdAt: new Date().toISOString(),
            expiresAt: getSessionExpiry(),
            lastActiveAt: new Date().toISOString(),
            isValid: true,
          },
        ]

        const result = await validateSessionToken(token, sessions)
        expect(result).not.toBeNull()
        expect(result?.sessionId).toBe('87654321-4321-4321-4321-210987654321')
      })

      it('should return null for invalid token', async () => {
        const sessions = [
          {
            sessionId: '87654321-4321-4321-4321-210987654321',
            userId: '12345678-1234-1234-1234-123456789012',
            tokenHash: await hashToken('different-token'),
            deviceInfo: null,
            ipAddress: null,
            createdAt: new Date().toISOString(),
            expiresAt: getSessionExpiry(),
            lastActiveAt: new Date().toISOString(),
            isValid: true,
          },
        ]

        const result = await validateSessionToken('wrong-token', sessions)
        expect(result).toBeNull()
      })

      it('should skip invalid sessions', async () => {
        const token = generateSessionToken()
        const hash = await hashToken(token)

        const sessions = [
          {
            sessionId: '87654321-4321-4321-4321-210987654321',
            userId: '12345678-1234-1234-1234-123456789012',
            tokenHash: hash,
            deviceInfo: null,
            ipAddress: null,
            createdAt: new Date().toISOString(),
            expiresAt: getSessionExpiry(),
            lastActiveAt: new Date().toISOString(),
            isValid: false, // Invalid session
          },
        ]

        const result = await validateSessionToken(token, sessions)
        expect(result).toBeNull()
      })

      it('should skip expired sessions', async () => {
        const token = generateSessionToken()
        const hash = await hashToken(token)

        const pastDate = new Date()
        pastDate.setDate(pastDate.getDate() - 1)

        const sessions = [
          {
            sessionId: '87654321-4321-4321-4321-210987654321',
            userId: '12345678-1234-1234-1234-123456789012',
            tokenHash: hash,
            deviceInfo: null,
            ipAddress: null,
            createdAt: new Date().toISOString(),
            expiresAt: pastDate.toISOString(), // Expired
            lastActiveAt: new Date().toISOString(),
            isValid: true,
          },
        ]

        const result = await validateSessionToken(token, sessions)
        expect(result).toBeNull()
      })

      it('should return null for empty sessions array', async () => {
        const result = await validateSessionToken('any-token', [])
        expect(result).toBeNull()
      })
    })
  })
})
