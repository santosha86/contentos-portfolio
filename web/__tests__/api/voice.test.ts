/**
 * API Integration tests for /api/voice endpoint
 */

import { MockNextRequest, MockNextResponse } from '../helpers/next-server-mock'

// Mock next/server before importing route handlers
jest.mock('next/server', () => ({
  NextRequest: jest.fn().mockImplementation((url: string, init?: unknown) => {
    return new MockNextRequest(url, init as { method?: string; body?: string })
  }),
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
    getVoice: jest.fn(),
    updateVoice: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import { GET, PUT } from '@/app/api/voice/route'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

describe('API: /api/voice', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/voice', () => {
    it('should return voice settings successfully', async () => {
      const mockVoice = {
        tone: 'professional',
        style: 'concise',
        personality: 'helpful',
      }
      mockSheetsClient.getVoice.mockResolvedValue(mockVoice)

      const request = new MockNextRequest('http://localhost:3000/api/voice', { method: 'GET' })
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockVoice)
      expect(data.tone).toBe('professional')
      expect(mockSheetsClient.getVoice).toHaveBeenCalledWith('test-user-id')
    })

    it('should return empty object when no voice settings', async () => {
      mockSheetsClient.getVoice.mockResolvedValue({})

      const request = new MockNextRequest('http://localhost:3000/api/voice', { method: 'GET' })
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({})
    })

    it('should return 500 on error', async () => {
      mockSheetsClient.getVoice.mockRejectedValue(new Error('Database error'))

      const request = new MockNextRequest('http://localhost:3000/api/voice', { method: 'GET' })
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch voice')
    })
  })

  describe('PUT /api/voice', () => {
    it('should update voice settings successfully', async () => {
      mockSheetsClient.updateVoice.mockResolvedValue(true)

      const newVoice = { tone: 'casual', style: 'friendly' }
      const request = new MockNextRequest('http://localhost:3000/api/voice', {
        method: 'PUT',
        body: JSON.stringify(newVoice),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      // API passes body and userId
      expect(mockSheetsClient.updateVoice).toHaveBeenCalledWith(newVoice, 'test-user-id')
    })

    it('should return 400 when body is invalid', async () => {
      const request = new MockNextRequest('http://localhost:3000/api/voice', {
        method: 'PUT',
        body: JSON.stringify(null),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Voice settings object is required')
    })

    it('should return 500 when update fails', async () => {
      mockSheetsClient.updateVoice.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/voice', {
        method: 'PUT',
        body: JSON.stringify({ tone: 'casual' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to update voice settings')
    })
  })
})
