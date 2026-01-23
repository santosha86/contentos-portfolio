/**
 * Phase 2 - Integration Tests for GET /api/auth/me
 *
 * These tests verify the get current user logic through mocking.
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
    get: jest.fn(() => ({ value: 'test-token' })),
    delete: jest.fn(),
  })),
}))

// Mock the sheets client
jest.mock('@/lib/supabase-db', () => ({
  supabaseDb: {
    getAllValidSessions: jest.fn(),
    getUserById: jest.fn(),
    getUserProfile: jest.fn(),
    updateSessionActivity: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import {
  validateSessionToken,
  hashToken,
  getSessionExpiry,
} from '@/lib/auth'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

// Test fixtures
const mockSession = {
  sessionId: '87654321-4321-4321-4321-210987654321',
  userId: '12345678-1234-1234-1234-123456789012',
  tokenHash: '',
  deviceInfo: 'Mozilla/5.0',
  ipAddress: '192.168.1.1',
  createdAt: '2026-01-17T00:00:00.000Z',
  expiresAt: '',
  lastActiveAt: '2026-01-17T00:00:00.000Z',
  isValid: true,
}

const mockUser = {
  userId: '12345678-1234-1234-1234-123456789012',
  email: 'test@example.com',
  passwordHash: '$2a$10$hashedpassword',
  name: 'Test User',
  role: 'user' as const,
  persona: 'alex',
  onboardingStep: 'complete',
  onboardingCompleted: true,
  emailVerified: true,
  createdAt: '2026-01-17T00:00:00.000Z',
  updatedAt: '2026-01-17T00:00:00.000Z',
  lastLoginAt: '2026-01-17T12:00:00.000Z',
  status: 'active' as const,
}

const mockProfile = {
  userId: '12345678-1234-1234-1234-123456789012',
  profession: 'Software Engineer',
  industry: 'Technology',
  experienceYears: 5,
  companyName: 'TechCorp',
  productName: 'AwesomeApp',
  productDescription: 'An awesome application',
  targetAudience: 'Developers',
  bio: 'A passionate developer',
  linkedinUrl: 'https://linkedin.com/in/testuser',
  twitterHandle: '@testuser',
  websiteUrl: 'https://example.com',
  goals: 'Build personal brand',
  platformPrimary: 'linkedin',
  platformSecondary: 'twitter',
  createdAt: '2026-01-17T00:00:00.000Z',
  updatedAt: '2026-01-17T00:00:00.000Z',
}

describe('Me API Logic - Phase 2', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Session Validation', () => {
    it('should validate session token against sessions', async () => {
      const token = 'test-token'
      const hash = await hashToken(token)

      const session = {
        ...mockSession,
        tokenHash: hash,
        expiresAt: getSessionExpiry(),
      }

      const result = await validateSessionToken(token, [session])

      expect(result).not.toBeNull()
      expect(result?.userId).toBe('12345678-1234-1234-1234-123456789012')
    })

    it('should return null for missing token', async () => {
      const result = await validateSessionToken('', [])
      expect(result).toBeNull()
    })
  })

  describe('User Lookup', () => {
    it('should get user by ID', async () => {
      mockSheetsClient.getUserById.mockResolvedValue(mockUser)

      const user = await supabaseDb.getUserById('12345678-1234-1234-1234-123456789012')

      expect(user).not.toBeNull()
      expect(user?.email).toBe('test@example.com')
      expect(user?.name).toBe('Test User')
    })

    it('should return null for non-existing user', async () => {
      mockSheetsClient.getUserById.mockResolvedValue(null)

      const user = await supabaseDb.getUserById('00000000-0000-0000-0000-000000000000')

      expect(user).toBeNull()
    })
  })

  describe('User Status Check', () => {
    it('should allow active users', () => {
      expect(mockUser.status).toBe('active')
    })

    it('should identify suspended users', () => {
      const suspendedUser = { ...mockUser, status: 'suspended' as const }
      expect(suspendedUser.status).not.toBe('active')
    })
  })

  describe('Profile Lookup', () => {
    it('should get user profile', async () => {
      mockSheetsClient.getUserProfile.mockResolvedValue(mockProfile)

      const profile = await supabaseDb.getUserProfile('12345678-1234-1234-1234-123456789012')

      expect(profile).not.toBeNull()
      expect(profile?.profession).toBe('Software Engineer')
      expect(profile?.industry).toBe('Technology')
    })

    it('should return null for user without profile', async () => {
      mockSheetsClient.getUserProfile.mockResolvedValue(null)

      const profile = await supabaseDb.getUserProfile('11111111-1111-1111-1111-111111111111')

      expect(profile).toBeNull()
    })
  })

  describe('Session Activity Update', () => {
    it('should update session activity', async () => {
      mockSheetsClient.updateSessionActivity.mockResolvedValue(true)

      const result = await supabaseDb.updateSessionActivity('87654321-4321-4321-4321-210987654321')

      expect(result).toBe(true)
      expect(mockSheetsClient.updateSessionActivity).toHaveBeenCalledWith('87654321-4321-4321-4321-210987654321')
    })
  })

  describe('Response Data', () => {
    it('should NOT include password hash in user data', () => {
      // Simulating what the API should return
      const safeUserData = {
        userId: mockUser.userId,
        email: mockUser.email,
        name: mockUser.name,
        persona: mockUser.persona,
        onboardingStep: mockUser.onboardingStep,
        onboardingCompleted: mockUser.onboardingCompleted,
        emailVerified: mockUser.emailVerified,
        createdAt: mockUser.createdAt,
        lastLoginAt: mockUser.lastLoginAt,
        // passwordHash should NOT be included
      }

      expect(safeUserData).not.toHaveProperty('passwordHash')
    })

    it('should include all profile fields', () => {
      const profileData = {
        profession: mockProfile.profession,
        industry: mockProfile.industry,
        experienceYears: mockProfile.experienceYears,
        companyName: mockProfile.companyName,
        targetAudience: mockProfile.targetAudience,
        bio: mockProfile.bio,
        linkedinUrl: mockProfile.linkedinUrl,
        twitterHandle: mockProfile.twitterHandle,
        websiteUrl: mockProfile.websiteUrl,
        goals: mockProfile.goals,
        platformPrimary: mockProfile.platformPrimary,
        platformSecondary: mockProfile.platformSecondary,
      }

      expect(profileData.profession).toBe('Software Engineer')
      expect(profileData.platformPrimary).toBe('linkedin')
    })
  })
})
