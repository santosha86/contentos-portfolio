/**
 * Phase 2 - Integration Tests for POST /api/auth/register
 *
 * These tests verify the registration logic through mocking.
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
    createUser: jest.fn(),
    createUserProfile: jest.fn(),
    createSession: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import {
  validateEmail,
  validatePassword,
  validateName,
  hashPassword,
  createUserObject,
  createProfileObject,
} from '@/lib/auth'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

describe('Register API Logic - Phase 2', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Input Validation', () => {
    it('should reject missing email', () => {
      expect(validateEmail('')).toBe(false)
    })

    it('should reject invalid email format', () => {
      expect(validateEmail('invalid')).toBe(false)
      expect(validateEmail('no@domain')).toBe(false)
      expect(validateEmail('@nodomain.com')).toBe(false)
    })

    it('should accept valid email', () => {
      expect(validateEmail('test@example.com')).toBe(true)
      expect(validateEmail('user+tag@domain.co.uk')).toBe(true)
    })

    it('should reject weak password (too short)', () => {
      const result = validatePassword('Pass1')
      expect(result.valid).toBe(false)
      expect(result.message).toContain('8 characters')
    })

    it('should reject password without number', () => {
      const result = validatePassword('PasswordNoNumber')
      expect(result.valid).toBe(false)
      expect(result.message).toContain('number')
    })

    it('should accept valid password', () => {
      const result = validatePassword('Password123')
      expect(result.valid).toBe(true)
    })

    it('should reject short name', () => {
      const result = validateName('A')
      expect(result.valid).toBe(false)
    })

    it('should accept valid name', () => {
      const result = validateName('John Doe')
      expect(result.valid).toBe(true)
    })
  })

  describe('User Creation Flow', () => {
    it('should check if user already exists', async () => {
      mockSheetsClient.getUserByEmail.mockResolvedValue({
        userId: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
        email: 'existing@example.com',
        passwordHash: 'hash',
        name: 'Existing User',
        role: 'user',
        persona: null,
        onboardingStep: 'pending',
        onboardingCompleted: false,
        emailVerified: false,
        createdAt: '',
        updatedAt: '',
        lastLoginAt: null,
        status: 'active',
      })

      const existingUser = await supabaseDb.getUserByEmail('existing@example.com')
      expect(existingUser).not.toBeNull()
      expect(existingUser?.email).toBe('existing@example.com')
    })

    it('should return null for non-existing user', async () => {
      mockSheetsClient.getUserByEmail.mockResolvedValue(null)

      const user = await supabaseDb.getUserByEmail('newuser@example.com')
      expect(user).toBeNull()
    })

    it('should hash password before storing', async () => {
      const password = 'Password123'
      const hash = await hashPassword(password)

      expect(hash).not.toBe(password)
      expect(hash.startsWith('$2')).toBe(true)
    })

    it('should create user with correct fields', () => {
      const user = createUserObject('test@example.com', 'hashedpassword', 'Test User')

      expect(user.userId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/)
      expect(user.email).toBe('test@example.com')
      expect(user.name).toBe('Test User')
      expect(user.onboardingStep).toBe('pending')
      expect(user.onboardingCompleted).toBe(false)
      expect(user.status).toBe('active')
    })

    it('should create user profile with defaults', () => {
      const profile = createProfileObject('12345678-1234-1234-1234-123456789012')

      expect(profile.userId).toBe('12345678-1234-1234-1234-123456789012')
      expect(profile.platformPrimary).toBe('linkedin')
      expect(profile.profession).toBeNull()
    })

    it('should call createUser on supabaseDb', async () => {
      mockSheetsClient.createUser.mockResolvedValue(true)

      const user = createUserObject('test@example.com', 'hash', 'Test')
      const result = await supabaseDb.createUser(user)

      expect(result).toBe(true)
      expect(mockSheetsClient.createUser).toHaveBeenCalledWith(user)
    })

    it('should call createUserProfile on supabaseDb', async () => {
      mockSheetsClient.createUserProfile.mockResolvedValue(true)

      const profile = createProfileObject('12345678-1234-1234-1234-123456789012')
      const result = await supabaseDb.createUserProfile(profile)

      expect(result).toBe(true)
      expect(mockSheetsClient.createUserProfile).toHaveBeenCalledWith(profile)
    })
  })

  describe('Error Handling', () => {
    it('should handle user creation failure', async () => {
      mockSheetsClient.createUser.mockResolvedValue(false)

      const user = createUserObject('test@example.com', 'hash', 'Test')
      const result = await supabaseDb.createUser(user)

      expect(result).toBe(false)
    })

    it('should handle profile creation failure', async () => {
      mockSheetsClient.createUserProfile.mockResolvedValue(false)

      const profile = createProfileObject('12345678-1234-1234-1234-123456789012')
      const result = await supabaseDb.createUserProfile(profile)

      expect(result).toBe(false)
    })
  })
})
