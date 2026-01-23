/**
 * API Integration tests for /api/schedule endpoint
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
    getSchedule: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import { GET } from '@/app/api/schedule/route'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

describe('API: /api/schedule', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/schedule', () => {
    it('should return weekly schedule successfully', async () => {
      const mockSchedule = [
        { day: 'MON', pillarId: 'P1', angleId: 'deep_dive' },
        { day: 'TUE', pillarId: 'P2', angleId: 'story' },
        { day: 'WED', pillarId: 'P3', angleId: 'tip' },
      ]
      mockSheetsClient.getSchedule.mockResolvedValue(mockSchedule)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockSchedule)
      expect(data).toHaveLength(3)
      expect(mockSheetsClient.getSchedule).toHaveBeenCalledTimes(1)
    })

    it('should return all 7 days of schedule', async () => {
      const fullWeekSchedule = [
        { day: 'MON', pillarId: 'P1', angleId: 'deep_dive' },
        { day: 'TUE', pillarId: 'P2', angleId: 'story' },
        { day: 'WED', pillarId: 'P3', angleId: 'tip' },
        { day: 'THU', pillarId: 'P4', angleId: 'opinion' },
        { day: 'FRI', pillarId: 'P5', angleId: 'case_study' },
        { day: 'SAT', pillarId: 'P1', angleId: 'thread' },
        { day: 'SUN', pillarId: 'P2', angleId: 'poll' },
      ]
      mockSheetsClient.getSchedule.mockResolvedValue(fullWeekSchedule)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toHaveLength(7)
      expect(data[0].day).toBe('MON')
      expect(data[6].day).toBe('SUN')
    })

    it('should return empty array when no schedule configured', async () => {
      mockSheetsClient.getSchedule.mockResolvedValue([])

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual([])
    })

    it('should return 500 on error', async () => {
      mockSheetsClient.getSchedule.mockRejectedValue(new Error('Database error'))

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch schedule')
    })
  })
})
