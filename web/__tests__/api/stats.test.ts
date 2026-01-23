/**
 * API Integration tests for /api/stats endpoint
 */

import { MockNextResponse } from '../helpers/next-server-mock'

// Mock next/server before importing route handlers
jest.mock('next/server', () => ({
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => MockNextResponse.json(data, init),
  },
}))

// Mock the session
jest.mock('@/lib/session', () => ({
  getCurrentUser: jest.fn().mockResolvedValue({
    user: { userId: 'test-user-id', email: 'test@example.com', name: 'Test User' },
    profile: null,
  }),
}))

// Mock the database client
jest.mock('@/lib/supabase-db', () => ({
  supabaseDb: {
    getStats: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import { GET } from '@/app/api/stats/route'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

describe('API: /api/stats', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/stats', () => {
    it('should return content statistics successfully', async () => {
      const mockStats = {
        totalTopics: 50,
        ideas: 20,
        selected: 10,
        drafts: 8,
        ready: 5,
        scheduled: 5,
        published: 2,
      }
      mockSheetsClient.getStats.mockResolvedValue(mockStats)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockStats)
      expect(data.totalTopics).toBe(50)
      expect(mockSheetsClient.getStats).toHaveBeenCalledTimes(1)
    })

    it('should return 500 on error', async () => {
      mockSheetsClient.getStats.mockRejectedValue(new Error('Database error'))

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch stats')
    })

    it('should handle empty stats', async () => {
      const emptyStats = {
        totalTopics: 0,
        ideas: 0,
        selected: 0,
        drafts: 0,
        ready: 0,
        scheduled: 0,
        published: 0,
      }
      mockSheetsClient.getStats.mockResolvedValue(emptyStats)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.totalTopics).toBe(0)
    })
  })
})
