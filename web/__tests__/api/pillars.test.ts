/**
 * API Integration tests for /api/pillars endpoint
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
    getPillars: jest.fn(),
    appendPillar: jest.fn(),
    updatePillar: jest.fn(),
    deletePillar: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import { GET, POST, PUT, DELETE } from '@/app/api/pillars/route'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

describe('API: /api/pillars', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/pillars', () => {
    it('should return all pillars successfully', async () => {
      const mockPillars = [
        { id: 'P1', name: 'AI & ML', description: 'AI topics', exampleTopics: '', hashtags: '' },
        { id: 'P2', name: 'Career', description: 'Career growth', exampleTopics: '', hashtags: '' },
      ]
      mockSheetsClient.getPillars.mockResolvedValue(mockPillars)

      const request = new MockNextRequest('http://localhost:3000/api/pillars', { method: 'GET' })
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockPillars)
      expect(mockSheetsClient.getPillars).toHaveBeenCalledWith('test-user-id')
    })

    it('should return 500 on error', async () => {
      mockSheetsClient.getPillars.mockRejectedValue(new Error('Database error'))

      const request = new MockNextRequest('http://localhost:3000/api/pillars', { method: 'GET' })
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch pillars')
    })
  })

  describe('POST /api/pillars', () => {
    it('should create a new pillar successfully', async () => {
      mockSheetsClient.appendPillar.mockResolvedValue(true)

      const newPillar = { id: 'P3', name: 'New Pillar', description: 'Test description' }
      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'POST',
        body: JSON.stringify(newPillar),
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      // API adds userId to the pillar
      expect(mockSheetsClient.appendPillar).toHaveBeenCalledWith({
        ...newPillar,
        userId: 'test-user-id'
      })
    })

    it('should return 500 when pillar creation fails', async () => {
      mockSheetsClient.appendPillar.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test' }),
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to add pillar')
    })
  })

  describe('PUT /api/pillars', () => {
    it('should update a pillar successfully', async () => {
      // Mock getPillars to return pillar with ID P1 for ownership check
      mockSheetsClient.getPillars.mockResolvedValue([
        { id: 'P1', name: 'Original Name', description: 'Original desc', exampleTopics: '', hashtags: '' }
      ])
      mockSheetsClient.updatePillar.mockResolvedValue(true)

      const updateData = { id: 'P1', name: 'Updated Name' }
      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockSheetsClient.getPillars).toHaveBeenCalledWith('test-user-id')
      expect(mockSheetsClient.updatePillar).toHaveBeenCalledWith('P1', { name: 'Updated Name' })
    })

    it('should return 400 when ID is missing', async () => {
      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'PUT',
        body: JSON.stringify({ name: 'Updated Name' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Pillar ID is required')
    })

    it('should return 404 when pillar not found', async () => {
      mockSheetsClient.getPillars.mockResolvedValue([])

      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'PUT',
        body: JSON.stringify({ id: 'P1', name: 'Updated' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Pillar not found or access denied')
    })

    it('should return 500 when update fails', async () => {
      mockSheetsClient.getPillars.mockResolvedValue([
        { id: 'P1', name: 'Original Name', description: '', exampleTopics: '', hashtags: '' }
      ])
      mockSheetsClient.updatePillar.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'PUT',
        body: JSON.stringify({ id: 'P1', name: 'Updated' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to update pillar')
    })
  })

  describe('DELETE /api/pillars', () => {
    it('should delete a pillar successfully', async () => {
      // Mock getPillars to return pillar with ID P1 for ownership check
      mockSheetsClient.getPillars.mockResolvedValue([
        { id: 'P1', name: 'Test Pillar', description: '', exampleTopics: '', hashtags: '' }
      ])
      mockSheetsClient.deletePillar.mockResolvedValue(true)

      const request = new MockNextRequest('http://localhost:3000/api/pillars?id=P1', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockSheetsClient.getPillars).toHaveBeenCalledWith('test-user-id')
      expect(mockSheetsClient.deletePillar).toHaveBeenCalledWith('P1')
    })

    it('should return 400 when ID is missing', async () => {
      const request = new MockNextRequest('http://localhost:3000/api/pillars', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Pillar ID is required')
    })

    it('should return 404 when pillar not found', async () => {
      mockSheetsClient.getPillars.mockResolvedValue([])

      const request = new MockNextRequest('http://localhost:3000/api/pillars?id=P1', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Pillar not found or access denied')
    })

    it('should return 500 when deletion fails', async () => {
      mockSheetsClient.getPillars.mockResolvedValue([
        { id: 'P1', name: 'Test Pillar', description: '', exampleTopics: '', hashtags: '' }
      ])
      mockSheetsClient.deletePillar.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/pillars?id=P1', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to delete pillar')
    })
  })
})
