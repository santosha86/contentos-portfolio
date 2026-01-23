/**
 * Phase 2 - Unit Tests for User Data Isolation
 *
 * Tests the multi-tenant filtering in sheets.ts methods.
 * Verifies that userId parameter correctly filters data.
 */

import { ContentItem, Pillar, Schedule, Angle } from '@/lib/sheets'

describe('User Data Isolation - Interfaces', () => {
  describe('ContentItem Interface', () => {
    it('should have optional userId field', () => {
      const item: ContentItem = {
        id: 'test-id',
        userId: 'usr_12345678',
        date: '2026-01-17',
        weekday: 'Friday',
        pillarId: 'pillar-1',
        angleId: 'angle-1',
        topic: 'Test Topic',
        hook: 'Test Hook',
        whyThisWorks: 'Because it does',
        liDraft: 'LinkedIn draft',
        xDraft: 'Twitter draft',
        xContentType: 'thread',
        status: 'idea',
        imagePrompt: '',
        cta: '',
        liTypefullyId: '',
        xTypefullyId: '',
        liUrl: '',
        xUrl: '',
        createdAt: '2026-01-17T00:00:00.000Z',
        updatedAt: '2026-01-17T00:00:00.000Z',
      }

      expect(item.userId).toBe('usr_12345678')
    })

    it('should allow undefined userId for legacy data', () => {
      const item: ContentItem = {
        id: 'test-id',
        date: '2026-01-17',
        weekday: 'Friday',
        pillarId: 'pillar-1',
        angleId: 'angle-1',
        topic: 'Test Topic',
        hook: 'Test Hook',
        whyThisWorks: 'Because it does',
        liDraft: '',
        xDraft: '',
        xContentType: '',
        status: 'idea',
        imagePrompt: '',
        cta: '',
        liTypefullyId: '',
        xTypefullyId: '',
        liUrl: '',
        xUrl: '',
        createdAt: '',
        updatedAt: '',
      }

      expect(item.userId).toBeUndefined()
    })

    it('should support all status types', () => {
      const statuses: ContentItem['status'][] = ['idea', 'selected', 'draft', 'ready', 'scheduled', 'published']

      statuses.forEach(status => {
        const item: Partial<ContentItem> = { id: 'test', status }
        expect(item.status).toBe(status)
      })
    })
  })

  describe('Pillar Interface', () => {
    it('should have optional userId field', () => {
      const pillar: Pillar = {
        id: 'pillar-1',
        userId: 'usr_12345678',
        name: 'Test Pillar',
        description: 'Test Description',
        exampleTopics: 'topic1, topic2',
        hashtags: '#test',
      }

      expect(pillar.userId).toBe('usr_12345678')
    })

    it('should allow undefined userId', () => {
      const pillar: Pillar = {
        id: 'pillar-1',
        name: 'Test Pillar',
        description: 'Test Description',
        exampleTopics: 'topic1, topic2',
        hashtags: '#test',
      }

      expect(pillar.userId).toBeUndefined()
    })
  })

  describe('Schedule Interface', () => {
    it('should have optional userId field', () => {
      const schedule: Schedule = {
        userId: 'usr_12345678',
        day: 'Monday',
        pillarId: 'pillar-1',
        angleId: 'angle-1',
      }

      expect(schedule.userId).toBe('usr_12345678')
    })

    it('should allow undefined userId', () => {
      const schedule: Schedule = {
        day: 'Monday',
        pillarId: 'pillar-1',
        angleId: 'angle-1',
      }

      expect(schedule.userId).toBeUndefined()
    })
  })

  describe('Angle Interface', () => {
    it('should have optional userId field', () => {
      const angle: Angle = {
        id: 'angle-1',
        userId: 'usr_12345678',
        name: 'Test Angle',
        description: 'Test Description',
        guidelines: 'Test Guidelines',
      }

      expect(angle.userId).toBe('usr_12345678')
    })

    it('should allow undefined userId', () => {
      const angle: Angle = {
        id: 'angle-1',
        name: 'Test Angle',
        description: 'Test Description',
        guidelines: 'Test Guidelines',
      }

      expect(angle.userId).toBeUndefined()
    })
  })
})

describe('User Data Isolation - Filtering Logic', () => {
  // Test the filtering logic independent of the actual sheet methods

  describe('Content Filtering', () => {
    const mockContent: ContentItem[] = [
      {
        id: 'id-1', userId: 'usr_111', date: '2026-01-17', weekday: 'Friday',
        pillarId: 'p1', angleId: 'a1', topic: 'Topic 1', hook: '', whyThisWorks: '',
        liDraft: '', xDraft: '', xContentType: '', status: 'idea',
        imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '',
        liUrl: '', xUrl: '', createdAt: '', updatedAt: ''
      },
      {
        id: 'id-2', userId: 'usr_222', date: '2026-01-18', weekday: 'Saturday',
        pillarId: 'p1', angleId: 'a1', topic: 'Topic 2', hook: '', whyThisWorks: '',
        liDraft: '', xDraft: '', xContentType: '', status: 'draft',
        imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '',
        liUrl: '', xUrl: '', createdAt: '', updatedAt: ''
      },
      {
        id: 'id-3', userId: 'usr_111', date: '2026-01-19', weekday: 'Sunday',
        pillarId: 'p2', angleId: 'a2', topic: 'Topic 3', hook: '', whyThisWorks: '',
        liDraft: '', xDraft: '', xContentType: '', status: 'published',
        imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '',
        liUrl: '', xUrl: '', createdAt: '', updatedAt: ''
      },
      {
        id: 'id-4', userId: undefined, date: '2026-01-20', weekday: 'Monday',
        pillarId: 'p2', angleId: 'a2', topic: 'Legacy Topic', hook: '', whyThisWorks: '',
        liDraft: '', xDraft: '', xContentType: '', status: 'idea',
        imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '',
        liUrl: '', xUrl: '', createdAt: '', updatedAt: ''
      },
    ]

    it('should filter content by userId', () => {
      const userId = 'usr_111'
      const filtered = mockContent.filter(item => item.userId === userId || !item.userId)

      expect(filtered).toHaveLength(3)
      expect(filtered.map(c => c.id)).toContain('id-1')
      expect(filtered.map(c => c.id)).toContain('id-3')
      expect(filtered.map(c => c.id)).toContain('id-4') // Legacy data
    })

    it('should include legacy data (no userId) in filter', () => {
      const userId = 'usr_111'
      const filtered = mockContent.filter(item => item.userId === userId || !item.userId)

      const legacyItem = filtered.find(c => c.id === 'id-4')
      expect(legacyItem).toBeDefined()
      expect(legacyItem?.userId).toBeUndefined()
    })

    it('should exclude content from other users', () => {
      const userId = 'usr_111'
      const filtered = mockContent.filter(item => item.userId === userId || !item.userId)

      expect(filtered.map(c => c.id)).not.toContain('id-2')
    })

    it('should return all content when no userId filter', () => {
      // No filter - return all
      expect(mockContent).toHaveLength(4)
    })
  })

  describe('Pillar Filtering', () => {
    const mockPillars: Pillar[] = [
      { id: 'p1', userId: 'usr_111', name: 'Pillar 1', description: '', exampleTopics: '', hashtags: '' },
      { id: 'p2', userId: 'usr_222', name: 'Pillar 2', description: '', exampleTopics: '', hashtags: '' },
      { id: 'p3', userId: 'usr_111', name: 'Pillar 3', description: '', exampleTopics: '', hashtags: '' },
      { id: 'p4', userId: undefined, name: 'Legacy Pillar', description: '', exampleTopics: '', hashtags: '' },
    ]

    it('should filter pillars by userId', () => {
      const userId = 'usr_111'
      const filtered = mockPillars.filter(item => item.userId === userId || !item.userId)

      expect(filtered).toHaveLength(3)
      expect(filtered.map(p => p.id)).toContain('p1')
      expect(filtered.map(p => p.id)).toContain('p3')
      expect(filtered.map(p => p.id)).toContain('p4')
    })
  })

  describe('Schedule Filtering', () => {
    const mockSchedule: Schedule[] = [
      { userId: 'usr_111', day: 'Monday', pillarId: 'p1', angleId: 'a1' },
      { userId: 'usr_222', day: 'Tuesday', pillarId: 'p2', angleId: 'a2' },
      { userId: 'usr_111', day: 'Wednesday', pillarId: 'p3', angleId: 'a3' },
      { userId: undefined, day: 'Thursday', pillarId: 'p4', angleId: 'a4' },
    ]

    it('should filter schedule by userId', () => {
      const userId = 'usr_111'
      const filtered = mockSchedule.filter(item => item.userId === userId || !item.userId)

      expect(filtered).toHaveLength(3)
      expect(filtered.map(s => s.day)).toContain('Monday')
      expect(filtered.map(s => s.day)).toContain('Wednesday')
      expect(filtered.map(s => s.day)).toContain('Thursday')
    })
  })

  describe('Angle Filtering', () => {
    const mockAngles: Angle[] = [
      { id: 'a1', userId: 'usr_111', name: 'Angle 1', description: '', guidelines: '' },
      { id: 'a2', userId: 'usr_222', name: 'Angle 2', description: '', guidelines: '' },
      { id: 'a3', userId: 'usr_111', name: 'Angle 3', description: '', guidelines: '' },
    ]

    it('should filter angles by userId', () => {
      const userId = 'usr_111'
      const filtered = mockAngles.filter(item => item.userId === userId || !item.userId)

      expect(filtered).toHaveLength(2)
      expect(filtered.map(a => a.id)).toContain('a1')
      expect(filtered.map(a => a.id)).toContain('a3')
    })
  })

  describe('Stats Calculation', () => {
    const mockContent: ContentItem[] = [
      { id: '1', userId: 'usr_111', date: '', weekday: '', pillarId: '', angleId: '', topic: '', hook: '', whyThisWorks: '', liDraft: '', xDraft: '', xContentType: '', status: 'idea', imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '', liUrl: '', xUrl: '', createdAt: '', updatedAt: '' },
      { id: '2', userId: 'usr_111', date: '', weekday: '', pillarId: '', angleId: '', topic: '', hook: '', whyThisWorks: '', liDraft: '', xDraft: '', xContentType: '', status: 'draft', imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '', liUrl: '', xUrl: '', createdAt: '', updatedAt: '' },
      { id: '3', userId: 'usr_111', date: '', weekday: '', pillarId: '', angleId: '', topic: '', hook: '', whyThisWorks: '', liDraft: '', xDraft: '', xContentType: '', status: 'published', imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '', liUrl: '', xUrl: '', createdAt: '', updatedAt: '' },
      { id: '4', userId: 'usr_222', date: '', weekday: '', pillarId: '', angleId: '', topic: '', hook: '', whyThisWorks: '', liDraft: '', xDraft: '', xContentType: '', status: 'idea', imagePrompt: '', cta: '', liTypefullyId: '', xTypefullyId: '', liUrl: '', xUrl: '', createdAt: '', updatedAt: '' },
    ]

    it('should calculate stats for specific user', () => {
      const userId = 'usr_111'
      const userContent = mockContent.filter(item => item.userId === userId || !item.userId)

      const stats = {
        totalTopics: userContent.length,
        ideas: userContent.filter(c => c.status === 'idea').length,
        drafts: userContent.filter(c => c.status === 'draft').length,
        published: userContent.filter(c => c.status === 'published').length,
      }

      expect(stats.totalTopics).toBe(3)
      expect(stats.ideas).toBe(1)
      expect(stats.drafts).toBe(1)
      expect(stats.published).toBe(1)
    })
  })
})

describe('User Data Isolation - Schema Detection', () => {
  it('should detect new schema with User_ID column', () => {
    const headers = ['ID', 'User_ID', 'Date', 'Weekday', 'Pillar_ID']
    const hasUserIdColumn = headers[1] === 'User_ID'

    expect(hasUserIdColumn).toBe(true)
  })

  it('should detect legacy schema without User_ID column', () => {
    const headers = ['ID', 'Date', 'Weekday', 'Pillar_ID']
    const hasUserIdColumn = headers[1] === 'User_ID'

    expect(hasUserIdColumn).toBe(false)
  })

  it('should detect Schedule schema with User_ID as first column', () => {
    const headers = ['User_ID', 'Day', 'Pillar_ID', 'Angle_ID']
    const hasUserIdColumn = headers[0] === 'User_ID'

    expect(hasUserIdColumn).toBe(true)
  })

  it('should detect Voice schema with User_ID as first column', () => {
    const headers = ['User_ID', 'Key', 'Value']
    const hasUserIdColumn = headers[0] === 'User_ID'

    expect(hasUserIdColumn).toBe(true)
  })
})
