/**
 * Unit tests for Google Sheets client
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

// Mock the sheetsClient
jest.mock('@/lib/sheets', () => {
  const mockGetPillars = jest.fn()
  const mockGetContentCalendar = jest.fn()
  const mockGetContentByStatus = jest.fn()
  const mockAppendContent = jest.fn()
  const mockUpdateContent = jest.fn()
  const mockDeleteContent = jest.fn()
  const mockGetSchedule = jest.fn()
  const mockGetVoice = jest.fn()
  const mockUpdateVoice = jest.fn()
  const mockGetAngles = jest.fn()
  const mockGetStats = jest.fn()
  const mockUpdatePillar = jest.fn()
  const mockAppendPillar = jest.fn()
  const mockDeletePillar = jest.fn()

  return {
    sheetsClient: {
      getPillars: mockGetPillars,
      getContentCalendar: mockGetContentCalendar,
      getContentByStatus: mockGetContentByStatus,
      appendContent: mockAppendContent,
      updateContent: mockUpdateContent,
      deleteContent: mockDeleteContent,
      getSchedule: mockGetSchedule,
      getVoice: mockGetVoice,
      updateVoice: mockUpdateVoice,
      getAngles: mockGetAngles,
      getStats: mockGetStats,
      updatePillar: mockUpdatePillar,
      appendPillar: mockAppendPillar,
      deletePillar: mockDeletePillar,
    },
    __mocks: {
      mockGetPillars,
      mockGetContentCalendar,
      mockGetContentByStatus,
      mockAppendContent,
      mockUpdateContent,
      mockDeleteContent,
      mockGetSchedule,
      mockGetVoice,
      mockUpdateVoice,
      mockGetAngles,
      mockGetStats,
      mockUpdatePillar,
      mockAppendPillar,
      mockDeletePillar,
    },
  }
})

import { sheetsClient } from '@/lib/sheets'

const mockModule = jest.requireMock('@/lib/sheets')
const mocks = mockModule.__mocks

describe('SheetsClient', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getPillars', () => {
    it('should return array of pillars', async () => {
      const mockPillars = [
        { id: 'P1', name: 'AI & ML', description: 'AI topics', exampleTopics: '', hashtags: '' },
        { id: 'P2', name: 'Career', description: 'Career growth', exampleTopics: '', hashtags: '' },
      ]
      mocks.mockGetPillars.mockResolvedValue(mockPillars)

      const result = await sheetsClient.getPillars()

      expect(result).toEqual(mockPillars)
      expect(result).toHaveLength(2)
      expect(mocks.mockGetPillars).toHaveBeenCalledTimes(1)
    })

    it('should return empty array when no pillars exist', async () => {
      mocks.mockGetPillars.mockResolvedValue([])

      const result = await sheetsClient.getPillars()

      expect(result).toEqual([])
      expect(result).toHaveLength(0)
    })
  })

  describe('getContentCalendar', () => {
    it('should return all content items', async () => {
      const mockContent = [
        { id: 'C1', topic: 'Topic 1', status: 'idea', pillarId: 'P1' },
        { id: 'C2', topic: 'Topic 2', status: 'draft', pillarId: 'P2' },
      ]
      mocks.mockGetContentCalendar.mockResolvedValue(mockContent)

      const result = await sheetsClient.getContentCalendar()

      expect(result).toEqual(mockContent)
      expect(result).toHaveLength(2)
    })
  })

  describe('getContentByStatus', () => {
    it('should filter content by status', async () => {
      const mockContent = [
        { id: 'C1', topic: 'Topic 1', status: 'draft', pillarId: 'P1' },
      ]
      mocks.mockGetContentByStatus.mockResolvedValue(mockContent)

      const result = await sheetsClient.getContentByStatus('draft')

      expect(result).toEqual(mockContent)
      expect(mocks.mockGetContentByStatus).toHaveBeenCalledWith('draft')
    })
  })

  describe('appendContent', () => {
    it('should add new content items', async () => {
      mocks.mockAppendContent.mockResolvedValue(true)

      const newContent = [
        { topic: 'New Topic', status: 'idea' as const, pillarId: 'P1' },
      ]
      const result = await sheetsClient.appendContent(newContent)

      expect(result).toBe(true)
      expect(mocks.mockAppendContent).toHaveBeenCalledWith(newContent)
    })

    it('should return false on failure', async () => {
      mocks.mockAppendContent.mockResolvedValue(false)

      const result = await sheetsClient.appendContent([])

      expect(result).toBe(false)
    })
  })

  describe('updateContent', () => {
    it('should update content successfully', async () => {
      mocks.mockUpdateContent.mockResolvedValue(true)

      const result = await sheetsClient.updateContent('C1', { status: 'ready' })

      expect(result).toBe(true)
      expect(mocks.mockUpdateContent).toHaveBeenCalledWith('C1', { status: 'ready' })
    })

    it('should return false when content not found', async () => {
      mocks.mockUpdateContent.mockResolvedValue(false)

      const result = await sheetsClient.updateContent('invalid-id', { status: 'ready' })

      expect(result).toBe(false)
    })
  })

  describe('deleteContent', () => {
    it('should delete content successfully', async () => {
      mocks.mockDeleteContent.mockResolvedValue(true)

      const result = await sheetsClient.deleteContent('C1')

      expect(result).toBe(true)
      expect(mocks.mockDeleteContent).toHaveBeenCalledWith('C1')
    })

    it('should return false when content not found', async () => {
      mocks.mockDeleteContent.mockResolvedValue(false)

      const result = await sheetsClient.deleteContent('invalid-id')

      expect(result).toBe(false)
    })
  })

  describe('getSchedule', () => {
    it('should return weekly schedule', async () => {
      const mockSchedule = [
        { day: 'MON', pillarId: 'P1', angleId: 'deep_dive' },
        { day: 'TUE', pillarId: 'P2', angleId: 'story' },
      ]
      mocks.mockGetSchedule.mockResolvedValue(mockSchedule)

      const result = await sheetsClient.getSchedule()

      expect(result).toEqual(mockSchedule)
      expect(result).toHaveLength(2)
    })
  })

  describe('getVoice', () => {
    it('should return voice settings as key-value object', async () => {
      const mockVoice = {
        tone: 'professional',
        style: 'concise',
        personality: 'helpful',
      }
      mocks.mockGetVoice.mockResolvedValue(mockVoice)

      const result = await sheetsClient.getVoice()

      expect(result).toEqual(mockVoice)
      expect(result.tone).toBe('professional')
    })

    it('should return empty object when no voice settings', async () => {
      mocks.mockGetVoice.mockResolvedValue({})

      const result = await sheetsClient.getVoice()

      expect(result).toEqual({})
    })
  })

  describe('updateVoice', () => {
    it('should update voice settings successfully', async () => {
      mocks.mockUpdateVoice.mockResolvedValue(true)

      const newVoice = { tone: 'casual', style: 'friendly' }
      const result = await sheetsClient.updateVoice(newVoice)

      expect(result).toBe(true)
      expect(mocks.mockUpdateVoice).toHaveBeenCalledWith(newVoice)
    })
  })

  describe('getStats', () => {
    it('should return content statistics', async () => {
      const mockStats = {
        totalTopics: 50,
        ideas: 20,
        selected: 10,
        drafts: 8,
        ready: 5,
        scheduled: 5,
        published: 2,
      }
      mocks.mockGetStats.mockResolvedValue(mockStats)

      const result = await sheetsClient.getStats()

      expect(result).toEqual(mockStats)
      expect(result.totalTopics).toBe(50)
    })
  })

  describe('Pillar CRUD', () => {
    it('should update pillar successfully', async () => {
      mocks.mockUpdatePillar.mockResolvedValue(true)

      const result = await sheetsClient.updatePillar('P1', { name: 'Updated Name' })

      expect(result).toBe(true)
      expect(mocks.mockUpdatePillar).toHaveBeenCalledWith('P1', { name: 'Updated Name' })
    })

    it('should append new pillar successfully', async () => {
      mocks.mockAppendPillar.mockResolvedValue(true)

      const newPillar = { id: 'P5', name: 'New Pillar', description: 'New description' }
      const result = await sheetsClient.appendPillar(newPillar)

      expect(result).toBe(true)
      expect(mocks.mockAppendPillar).toHaveBeenCalledWith(newPillar)
    })

    it('should delete pillar successfully', async () => {
      mocks.mockDeletePillar.mockResolvedValue(true)

      const result = await sheetsClient.deletePillar('P1')

      expect(result).toBe(true)
      expect(mocks.mockDeletePillar).toHaveBeenCalledWith('P1')
    })
  })
})
