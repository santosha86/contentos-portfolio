/**
 * Test data fixtures for E2E tests
 */

export const testPillar = {
  id: 'TEST-P1',
  name: 'Test Pillar',
  description: 'A test pillar for E2E testing',
  exampleTopics: 'Testing, Automation, QA',
  hashtags: '#testing #automation',
}

export const testContent = {
  topic: 'E2E Test Topic',
  pillarId: 'P1',
  angle: 'deep_dive',
  status: 'idea',
}

export const testVoice = {
  tone: 'professional',
  style: 'concise',
  personality: 'helpful',
}

export const platforms = {
  linkedin: 'LinkedIn',
  twitter: 'X (Twitter)',
}

export const contentStatuses = [
  'idea',
  'selected',
  'draft',
  'ready',
  'scheduled',
  'published',
]

export const navigationItems = [
  { name: 'Dashboard', path: '/' },
  { name: 'Topics', path: '/topics' },
  { name: 'Content', path: '/content' },
  { name: 'Pillars', path: '/pillars' },
  { name: 'Templates', path: '/templates' },
  { name: 'Calendar', path: '/calendar' },
  { name: 'Settings', path: '/settings' },
]
