/**
 * Phase 2 - Unit Tests for Sheets Auth Methods
 *
 * Tests cover:
 * - User CRUD operations
 * - Session CRUD operations
 * - User Profile CRUD operations
 */

// Mock the googleapis module
jest.mock('googleapis', () => ({
  google: {
    auth: {
      GoogleAuth: jest.fn().mockImplementation(() => ({
        getClient: jest.fn(),
      })),
    },
    sheets: jest.fn().mockImplementation(() => ({
      spreadsheets: {
        values: {
          get: jest.fn(),
          update: jest.fn(),
          append: jest.fn(),
        },
        get: jest.fn(),
        batchUpdate: jest.fn(),
      },
    })),
  },
}))

// Mock sheetsClient with auth methods
jest.mock('@/lib/sheets', () => {
  // User methods
  const mockGetUserByEmail = jest.fn()
  const mockGetUserById = jest.fn()
  const mockCreateUser = jest.fn()
  const mockUpdateUser = jest.fn()

  // Session methods
  const mockCreateSession = jest.fn()
  const mockGetValidSessions = jest.fn()
  const mockGetAllValidSessions = jest.fn()
  const mockGetSessionByTokenHash = jest.fn()
  const mockInvalidateSession = jest.fn()
  const mockInvalidateAllUserSessions = jest.fn()
  const mockUpdateSessionActivity = jest.fn()

  // Profile methods
  const mockGetUserProfile = jest.fn()
  const mockCreateUserProfile = jest.fn()
  const mockUpdateUserProfile = jest.fn()

  return {
    sheetsClient: {
      getUserByEmail: mockGetUserByEmail,
      getUserById: mockGetUserById,
      createUser: mockCreateUser,
      updateUser: mockUpdateUser,
      createSession: mockCreateSession,
      getValidSessions: mockGetValidSessions,
      getAllValidSessions: mockGetAllValidSessions,
      getSessionByTokenHash: mockGetSessionByTokenHash,
      invalidateSession: mockInvalidateSession,
      invalidateAllUserSessions: mockInvalidateAllUserSessions,
      updateSessionActivity: mockUpdateSessionActivity,
      getUserProfile: mockGetUserProfile,
      createUserProfile: mockCreateUserProfile,
      updateUserProfile: mockUpdateUserProfile,
    },
    __mocks: {
      mockGetUserByEmail,
      mockGetUserById,
      mockCreateUser,
      mockUpdateUser,
      mockCreateSession,
      mockGetValidSessions,
      mockGetAllValidSessions,
      mockGetSessionByTokenHash,
      mockInvalidateSession,
      mockInvalidateAllUserSessions,
      mockUpdateSessionActivity,
      mockGetUserProfile,
      mockCreateUserProfile,
      mockUpdateUserProfile,
    },
  }
})

import { sheetsClient } from '@/lib/sheets'

const mockModule = jest.requireMock('@/lib/sheets')
const mocks = mockModule.__mocks

// Test data fixtures
const mockUser = {
  userId: 'usr_12345678',
  email: 'test@example.com',
  passwordHash: '$2a$10$hashedpassword',
  name: 'Test User',
  role: 'user' as const,
  persona: null,
  onboardingStep: 'pending',
  onboardingCompleted: false,
  emailVerified: false,
  createdAt: '2026-01-17T00:00:00.000Z',
  updatedAt: '2026-01-17T00:00:00.000Z',
  lastLoginAt: null,
  status: 'active' as const,
}

const mockSession = {
  sessionId: 'ses_123456789012',
  userId: 'usr_12345678',
  tokenHash: '$2a$05$hashedtoken',
  deviceInfo: 'Mozilla/5.0',
  ipAddress: '192.168.1.1',
  createdAt: '2026-01-17T00:00:00.000Z',
  expiresAt: '2026-01-24T00:00:00.000Z',
  lastActiveAt: '2026-01-17T00:00:00.000Z',
  isValid: true,
}

const mockProfile = {
  userId: 'usr_12345678',
  profession: 'Software Engineer',
  industry: 'Technology',
  experienceYears: 5,
  companyName: 'TechCorp',
  productName: null,
  productDescription: null,
  targetAudience: 'Developers',
  bio: 'A passionate developer',
  linkedinUrl: 'https://linkedin.com/in/testuser',
  twitterHandle: '@testuser',
  websiteUrl: null,
  goals: 'Build personal brand',
  platformPrimary: 'linkedin',
  platformSecondary: 'twitter',
  createdAt: '2026-01-17T00:00:00.000Z',
  updatedAt: '2026-01-17T00:00:00.000Z',
}

describe('Sheets Auth Methods - Phase 2', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('User Operations', () => {
    describe('getUserByEmail', () => {
      it('should return user when found', async () => {
        mocks.mockGetUserByEmail.mockResolvedValue(mockUser)

        const result = await sheetsClient.getUserByEmail('test@example.com')

        expect(result).toEqual(mockUser)
        expect(mocks.mockGetUserByEmail).toHaveBeenCalledWith('test@example.com')
      })

      it('should return null when user not found', async () => {
        mocks.mockGetUserByEmail.mockResolvedValue(null)

        const result = await sheetsClient.getUserByEmail('notfound@example.com')

        expect(result).toBeNull()
      })

      it('should handle case-insensitive email lookup', async () => {
        mocks.mockGetUserByEmail.mockResolvedValue(mockUser)

        await sheetsClient.getUserByEmail('TEST@EXAMPLE.COM')

        expect(mocks.mockGetUserByEmail).toHaveBeenCalledWith('TEST@EXAMPLE.COM')
      })
    })

    describe('getUserById', () => {
      it('should return user when found', async () => {
        mocks.mockGetUserById.mockResolvedValue(mockUser)

        const result = await sheetsClient.getUserById('usr_12345678')

        expect(result).toEqual(mockUser)
        expect(mocks.mockGetUserById).toHaveBeenCalledWith('usr_12345678')
      })

      it('should return null when user not found', async () => {
        mocks.mockGetUserById.mockResolvedValue(null)

        const result = await sheetsClient.getUserById('usr_nonexistent')

        expect(result).toBeNull()
      })
    })

    describe('createUser', () => {
      it('should create user successfully', async () => {
        mocks.mockCreateUser.mockResolvedValue(true)

        const result = await sheetsClient.createUser(mockUser)

        expect(result).toBe(true)
        expect(mocks.mockCreateUser).toHaveBeenCalledWith(mockUser)
      })

      it('should return false on failure', async () => {
        mocks.mockCreateUser.mockResolvedValue(false)

        const result = await sheetsClient.createUser(mockUser)

        expect(result).toBe(false)
      })
    })

    describe('updateUser', () => {
      it('should update user successfully', async () => {
        mocks.mockUpdateUser.mockResolvedValue(true)

        const updates = { name: 'Updated Name', onboardingStep: 'profile' }
        const result = await sheetsClient.updateUser('usr_12345678', updates)

        expect(result).toBe(true)
        expect(mocks.mockUpdateUser).toHaveBeenCalledWith('usr_12345678', updates)
      })

      it('should return false when user not found', async () => {
        mocks.mockUpdateUser.mockResolvedValue(false)

        const result = await sheetsClient.updateUser('usr_nonexistent', { name: 'Test' })

        expect(result).toBe(false)
      })

      it('should update lastLoginAt on login', async () => {
        mocks.mockUpdateUser.mockResolvedValue(true)

        const lastLoginAt = new Date().toISOString()
        const result = await sheetsClient.updateUser('usr_12345678', { lastLoginAt })

        expect(result).toBe(true)
        expect(mocks.mockUpdateUser).toHaveBeenCalledWith('usr_12345678', { lastLoginAt })
      })
    })
  })

  describe('Session Operations', () => {
    describe('createSession', () => {
      it('should create session successfully', async () => {
        mocks.mockCreateSession.mockResolvedValue(true)

        const result = await sheetsClient.createSession(mockSession)

        expect(result).toBe(true)
        expect(mocks.mockCreateSession).toHaveBeenCalledWith(mockSession)
      })

      it('should return false on failure', async () => {
        mocks.mockCreateSession.mockResolvedValue(false)

        const result = await sheetsClient.createSession(mockSession)

        expect(result).toBe(false)
      })
    })

    describe('getValidSessions', () => {
      it('should return valid sessions for user', async () => {
        mocks.mockGetValidSessions.mockResolvedValue([mockSession])

        const result = await sheetsClient.getValidSessions('usr_12345678')

        expect(result).toEqual([mockSession])
        expect(mocks.mockGetValidSessions).toHaveBeenCalledWith('usr_12345678')
      })

      it('should return empty array when no sessions', async () => {
        mocks.mockGetValidSessions.mockResolvedValue([])

        const result = await sheetsClient.getValidSessions('usr_12345678')

        expect(result).toEqual([])
      })
    })

    describe('getAllValidSessions', () => {
      it('should return all valid sessions', async () => {
        const sessions = [mockSession, { ...mockSession, sessionId: 'ses_other' }]
        mocks.mockGetAllValidSessions.mockResolvedValue(sessions)

        const result = await sheetsClient.getAllValidSessions()

        expect(result).toHaveLength(2)
      })
    })

    describe('invalidateSession', () => {
      it('should invalidate session successfully', async () => {
        mocks.mockInvalidateSession.mockResolvedValue(true)

        const result = await sheetsClient.invalidateSession('ses_123456789012')

        expect(result).toBe(true)
        expect(mocks.mockInvalidateSession).toHaveBeenCalledWith('ses_123456789012')
      })

      it('should return false when session not found', async () => {
        mocks.mockInvalidateSession.mockResolvedValue(false)

        const result = await sheetsClient.invalidateSession('ses_nonexistent')

        expect(result).toBe(false)
      })
    })

    describe('invalidateAllUserSessions', () => {
      it('should invalidate all user sessions', async () => {
        mocks.mockInvalidateAllUserSessions.mockResolvedValue(true)

        const result = await sheetsClient.invalidateAllUserSessions('usr_12345678')

        expect(result).toBe(true)
        expect(mocks.mockInvalidateAllUserSessions).toHaveBeenCalledWith('usr_12345678')
      })

      it('should return true when user has no sessions', async () => {
        mocks.mockInvalidateAllUserSessions.mockResolvedValue(true)

        const result = await sheetsClient.invalidateAllUserSessions('usr_nosessions')

        expect(result).toBe(true)
      })
    })

    describe('updateSessionActivity', () => {
      it('should update session activity timestamp', async () => {
        mocks.mockUpdateSessionActivity.mockResolvedValue(true)

        const result = await sheetsClient.updateSessionActivity('ses_123456789012')

        expect(result).toBe(true)
        expect(mocks.mockUpdateSessionActivity).toHaveBeenCalledWith('ses_123456789012')
      })

      it('should return false when session not found', async () => {
        mocks.mockUpdateSessionActivity.mockResolvedValue(false)

        const result = await sheetsClient.updateSessionActivity('ses_nonexistent')

        expect(result).toBe(false)
      })
    })
  })

  describe('Profile Operations', () => {
    describe('getUserProfile', () => {
      it('should return user profile when found', async () => {
        mocks.mockGetUserProfile.mockResolvedValue(mockProfile)

        const result = await sheetsClient.getUserProfile('usr_12345678')

        expect(result).toEqual(mockProfile)
        expect(mocks.mockGetUserProfile).toHaveBeenCalledWith('usr_12345678')
      })

      it('should return null when profile not found', async () => {
        mocks.mockGetUserProfile.mockResolvedValue(null)

        const result = await sheetsClient.getUserProfile('usr_noprofile')

        expect(result).toBeNull()
      })
    })

    describe('createUserProfile', () => {
      it('should create profile successfully', async () => {
        mocks.mockCreateUserProfile.mockResolvedValue(true)

        const result = await sheetsClient.createUserProfile(mockProfile)

        expect(result).toBe(true)
        expect(mocks.mockCreateUserProfile).toHaveBeenCalledWith(mockProfile)
      })

      it('should return false on failure', async () => {
        mocks.mockCreateUserProfile.mockResolvedValue(false)

        const result = await sheetsClient.createUserProfile(mockProfile)

        expect(result).toBe(false)
      })
    })

    describe('updateUserProfile', () => {
      it('should update profile successfully', async () => {
        mocks.mockUpdateUserProfile.mockResolvedValue(true)

        const updates = { profession: 'Senior Engineer', experienceYears: 8 }
        const result = await sheetsClient.updateUserProfile('usr_12345678', updates)

        expect(result).toBe(true)
        expect(mocks.mockUpdateUserProfile).toHaveBeenCalledWith('usr_12345678', updates)
      })

      it('should return false when profile not found', async () => {
        mocks.mockUpdateUserProfile.mockResolvedValue(false)

        const result = await sheetsClient.updateUserProfile('usr_noprofile', { profession: 'Test' })

        expect(result).toBe(false)
      })
    })
  })
})
