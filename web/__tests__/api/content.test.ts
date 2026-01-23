/**
 * API Integration tests for /api/content endpoint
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

// Mock the session module
jest.mock('@/lib/session', () => ({
  getCurrentUser: jest.fn().mockResolvedValue({
    user: { userId: 'test-user-id', email: 'test@example.com', name: 'Test' },
    profile: null,
  }),
}))

// Mock the supabase-db client
jest.mock('@/lib/supabase-db', () => ({
  supabaseDb: {
    getContentCalendar: jest.fn(),
    getContentByStatus: jest.fn(),
    appendContent: jest.fn(),
    updateContent: jest.fn(),
    deleteContent: jest.fn(),
  },
}))

import { supabaseDb } from '@/lib/supabase-db'
import { GET, POST, PUT, DELETE } from '@/app/api/content/route'

const mockSheetsClient = supabaseDb as jest.Mocked<typeof supabaseDb>

type ContentStatus = 'idea' | 'selected' | 'draft' | 'ready' | 'scheduled' | 'published'

// Helper to create mock content item with all required fields
const createMockContent = (overrides: {
  id?: string
  topic?: string
  status?: ContentStatus
  pillarId?: string
  date?: string
  weekday?: string
  angleId?: string
  hook?: string
  whyThisWorks?: string
  liDraft?: string
  xDraft?: string
  xContentType?: string
  imagePrompt?: string
  cta?: string
  liTypefullyId?: string
  xTypefullyId?: string
  liUrl?: string
  xUrl?: string
  createdAt?: string
  updatedAt?: string
} = {}) => ({
  id: 'C1',
  date: '2026-01-17',
  weekday: 'FRI',
  pillarId: 'P1',
  angleId: 'A1',
  topic: 'Test Topic',
  hook: 'Test hook',
  whyThisWorks: 'Test reason',
  liDraft: '',
  xDraft: '',
  xContentType: 'single',
  status: 'idea' as ContentStatus,
  imagePrompt: '',
  cta: '',
  liTypefullyId: '',
  xTypefullyId: '',
  liUrl: '',
  xUrl: '',
  createdAt: '2026-01-17',
  updatedAt: '2026-01-17',
  ...overrides,
})

describe('API: /api/content', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/content', () => {
    it('should return all content when no status filter', async () => {
      const mockContent = [
        createMockContent({ id: 'C1', topic: 'Topic 1', status: 'idea' as ContentStatus, pillarId: 'P1' }),
        createMockContent({ id: 'C2', topic: 'Topic 2', status: 'draft' as ContentStatus, pillarId: 'P2' }),
      ]
      mockSheetsClient.getContentCalendar.mockResolvedValue(mockContent)

      const request = new MockNextRequest('http://localhost:3000/api/content')
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockContent)
      expect(mockSheetsClient.getContentCalendar).toHaveBeenCalledWith('test-user-id')
    })

    it('should filter content by status', async () => {
      const mockContent = [
        createMockContent({ id: 'C1', topic: 'Topic 1', status: 'draft' as ContentStatus, pillarId: 'P1' }),
      ]
      mockSheetsClient.getContentByStatus.mockResolvedValue(mockContent)

      const request = new MockNextRequest('http://localhost:3000/api/content?status=draft')
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockContent)
      expect(mockSheetsClient.getContentByStatus).toHaveBeenCalledWith('draft', 'test-user-id')
    })

    it('should return 500 on error', async () => {
      mockSheetsClient.getContentCalendar.mockRejectedValue(new Error('Database error'))

      const request = new MockNextRequest('http://localhost:3000/api/content')
      const response = await GET(request as unknown as Parameters<typeof GET>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch content')
    })
  })

  describe('POST /api/content', () => {
    it('should create new content items successfully', async () => {
      mockSheetsClient.appendContent.mockResolvedValue(true)

      const newContent = [{ topic: 'New Topic', status: 'idea', pillarId: 'P1' }]
      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'POST',
        body: JSON.stringify(newContent),
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      // API adds userId to each item
      expect(mockSheetsClient.appendContent).toHaveBeenCalledWith([
        { topic: 'New Topic', status: 'idea', pillarId: 'P1', userId: 'test-user-id' }
      ])
    })

    it('should handle single content item (wrap in array)', async () => {
      mockSheetsClient.appendContent.mockResolvedValue(true)

      const singleContent = { topic: 'Single Topic', status: 'idea', pillarId: 'P1' }
      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'POST',
        body: JSON.stringify(singleContent),
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      // API adds userId to the item
      expect(mockSheetsClient.appendContent).toHaveBeenCalledWith([
        { topic: 'Single Topic', status: 'idea', pillarId: 'P1', userId: 'test-user-id' }
      ])
    })

    it('should return 500 when content creation fails', async () => {
      mockSheetsClient.appendContent.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'POST',
        body: JSON.stringify([{ topic: 'Test' }]),
      })

      const response = await POST(request as unknown as Parameters<typeof POST>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to add content')
    })
  })

  describe('PUT /api/content', () => {
    it('should update content successfully', async () => {
      // Mock getContentCalendar to return content with ID C1 for ownership check
      mockSheetsClient.getContentCalendar.mockResolvedValue([
        createMockContent({ id: 'C1', topic: 'Existing Topic' })
      ])
      mockSheetsClient.updateContent.mockResolvedValue(true)

      const updateData = { id: 'C1', status: 'ready' }
      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockSheetsClient.getContentCalendar).toHaveBeenCalledWith('test-user-id')
      expect(mockSheetsClient.updateContent).toHaveBeenCalledWith('C1', { status: 'ready' })
    })

    it('should return 400 when ID is missing', async () => {
      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'PUT',
        body: JSON.stringify({ status: 'ready' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Content ID is required')
    })

    it('should return 404 when content not found', async () => {
      mockSheetsClient.getContentCalendar.mockResolvedValue([])

      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'PUT',
        body: JSON.stringify({ id: 'C1', status: 'ready' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Content not found or access denied')
    })

    it('should return 500 when update fails', async () => {
      mockSheetsClient.getContentCalendar.mockResolvedValue([
        createMockContent({ id: 'C1' })
      ])
      mockSheetsClient.updateContent.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'PUT',
        body: JSON.stringify({ id: 'C1', status: 'ready' }),
      })

      const response = await PUT(request as unknown as Parameters<typeof PUT>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to update content')
    })
  })

  describe('DELETE /api/content', () => {
    it('should delete content successfully', async () => {
      // Mock getContentCalendar to return content with ID C1 for ownership check
      mockSheetsClient.getContentCalendar.mockResolvedValue([
        createMockContent({ id: 'C1' })
      ])
      mockSheetsClient.deleteContent.mockResolvedValue(true)

      const request = new MockNextRequest('http://localhost:3000/api/content?id=C1', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockSheetsClient.getContentCalendar).toHaveBeenCalledWith('test-user-id')
      expect(mockSheetsClient.deleteContent).toHaveBeenCalledWith('C1')
    })

    it('should return 400 when ID is missing', async () => {
      const request = new MockNextRequest('http://localhost:3000/api/content', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Content ID is required')
    })

    it('should return 404 when content not found', async () => {
      mockSheetsClient.getContentCalendar.mockResolvedValue([])

      const request = new MockNextRequest('http://localhost:3000/api/content?id=C1', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Content not found or access denied')
    })

    it('should return 500 when deletion fails', async () => {
      mockSheetsClient.getContentCalendar.mockResolvedValue([
        createMockContent({ id: 'C1' })
      ])
      mockSheetsClient.deleteContent.mockResolvedValue(false)

      const request = new MockNextRequest('http://localhost:3000/api/content?id=C1', {
        method: 'DELETE',
      })

      const response = await DELETE(request as unknown as Parameters<typeof DELETE>[0])
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to delete content')
    })
  })
})
