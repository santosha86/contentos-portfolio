/**
 * Shared constants used across the application
 */

// Content status workflow
export const CONTENT_STATUSES = [
  "idea",
  "selected",
  "draft",
  "ready",
  "scheduled",
  "published",
] as const

export type ContentStatus = (typeof CONTENT_STATUSES)[number]

// Status to Badge variant mapping
export const STATUS_BADGE_VARIANTS: Record<
  ContentStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  idea: "outline",
  selected: "secondary",
  draft: "default",
  ready: "default",
  scheduled: "default",
  published: "secondary",
}

// Status colors for styling
export const STATUS_COLORS: Record<ContentStatus, string> = {
  idea: "text-muted-foreground",
  selected: "text-blue-600",
  draft: "text-yellow-600",
  ready: "text-green-600",
  scheduled: "text-purple-600",
  published: "text-emerald-600",
}

// Status descriptions for UI
export const STATUS_LABELS: Record<ContentStatus, string> = {
  idea: "Idea",
  selected: "Selected",
  draft: "Draft",
  ready: "Ready",
  scheduled: "Scheduled",
  published: "Published",
}

// Days of the week
export const DAYS_OF_WEEK = [
  { id: "Monday", short: "Mon", label: "Monday" },
  { id: "Tuesday", short: "Tue", label: "Tuesday" },
  { id: "Wednesday", short: "Wed", label: "Wednesday" },
  { id: "Thursday", short: "Thu", label: "Thursday" },
  { id: "Friday", short: "Fri", label: "Friday" },
  { id: "Saturday", short: "Sat", label: "Saturday" },
  { id: "Sunday", short: "Sun", label: "Sunday" },
] as const

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const
export const ALL_DAYS = DAYS_OF_WEEK.map((d) => d.id)

// Platform types
export const PLATFORMS = ["linkedin", "twitter"] as const
export type Platform = (typeof PLATFORMS)[number]

// Content types for X/Twitter
export const X_CONTENT_TYPES = [
  { id: "thread", label: "Thread", description: "Multi-tweet thread" },
  { id: "single", label: "Single Tweet", description: "One tweet" },
  { id: "poll", label: "Poll", description: "Interactive poll" },
] as const

// Priority levels
export const PRIORITY_LEVELS = ["high", "medium", "low"] as const
export type Priority = (typeof PRIORITY_LEVELS)[number]

export const PRIORITY_COLORS: Record<Priority, string> = {
  high: "text-red-600 bg-red-50 border-red-200",
  medium: "text-yellow-600 bg-yellow-50 border-yellow-200",
  low: "text-green-600 bg-green-50 border-green-200",
}

// Default limits
export const DEFAULT_LIMITS = {
  MAX_THEMES: 5,
  MAX_TOPICS_PER_BATCH: 21,
  MAX_DAYS_AHEAD: 21,
  SESSION_EXPIRY_DAYS: 7,
  LINKEDIN_POST_MIN_WORDS: 180,
  LINKEDIN_POST_MAX_WORDS: 220,
  TWITTER_THREAD_TWEETS: 5,
} as const
