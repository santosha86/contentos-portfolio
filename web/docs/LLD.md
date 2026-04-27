# ContentOS - Low-Level Design (LLD)

**Version:** 3.4
**Last Updated:** January 2026
**Status:** Phase 4 (Priya E2E with AI)

---

## 1. Overview

This document provides detailed technical specifications for implementing ContentOS MVP. It covers API contracts, data schemas, component specifications, and implementation patterns.

---

## 2. Directory Structure

```
sm_automation/
├── web/
│   ├── app/
│   │   ├── api/
│   │   │   ├── content/
│   │   │   │   └── route.ts          # Content CRUD operations
│   │   │   ├── pillars/
│   │   │   │   └── route.ts          # Pillar (Theme) CRUD
│   │   │   ├── generate/
│   │   │   │   ├── topics/
│   │   │   │   │   └── route.ts      # AI topic generation
│   │   │   │   └── content/
│   │   │   │       └── route.ts      # AI content generation
│   │   │   ├── schedule-post/
│   │   │   │   └── route.ts          # Typefully scheduling
│   │   │   └── settings/
│   │   │       └── route.ts          # User settings
│   │   ├── calendar/
│   │   │   └── page.tsx              # Calendar view
│   │   ├── content/
│   │   │   └── page.tsx              # Content management
│   │   ├── pillars/
│   │   │   └── page.tsx              # Theme management
│   │   ├── settings/
│   │   │   └── page.tsx              # Settings page
│   │   ├── layout.tsx                # Root layout with sidebar
│   │   ├── page.tsx                  # Dashboard
│   │   └── globals.css               # Global styles
│   │
│   ├── components/
│   │   ├── ui/                       # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── select.tsx
│   │   │   └── ...
│   │   ├── sidebar.tsx               # Navigation sidebar
│   │   └── theme-provider.tsx        # Dark mode provider
│   │
│   ├── lib/
│   │   ├── sheets.ts                 # Google Sheets client
│   │   ├── typefully.ts              # Typefully API client
│   │   ├── claude.ts                 # Claude API client
│   │   └── utils.ts                  # Utility functions
│   │
│   ├── .env.local                    # Environment variables
│   ├── next.config.js                # Next.js configuration
│   ├── tailwind.config.ts            # Tailwind configuration
│   ├── tsconfig.json                 # TypeScript configuration
│   └── package.json                  # Dependencies
│
├── docs/
│   ├── HLD.md                        # High-Level Design
│   ├── LLD.md                        # Low-Level Design (this file)
│   └── PRODUCT_REQUIREMENTS.md       # PRD
│
├── Dockerfile                        # Container configuration
└── docker-compose.yml                # Docker Compose config
```

---

## 3. Data Models

### 3.1 Pillar (Theme) Model

```typescript
// lib/sheets.ts

interface Pillar {
  id: string              // UUID v4
  name: string            // Theme name (e.g., "AI & Automation")
  description: string     // Detailed description
  keywords: string        // Comma-separated keywords
  targetAudience: string  // Target audience description
  createdAt: string       // ISO 8601 timestamp
}

// Google Sheets Column Mapping (Sheet: "Pillars")
// A: id
// B: name
// C: description
// D: keywords
// E: targetAudience
// F: createdAt
```

### 3.2 Content Model

```typescript
// lib/sheets.ts

interface ContentItem {
  id: string              // UUID v4
  pillarId: string        // Foreign key to Pillar
  topic: string           // Content topic
  hook: string            // Attention-grabbing hook
  liDraft: string         // LinkedIn post draft
  xDraft: string          // Twitter/X post draft
  xContentType: string    // "tweet" | "thread"
  status: ContentStatus   // Current workflow status
  date: string            // Scheduled date (YYYY-MM-DD)
  liTypefullyId: string   // Typefully draft ID for LinkedIn
  xTypefullyId: string    // Typefully draft ID for Twitter
  liUrl: string           // LinkedIn share URL
  xUrl: string            // Twitter share URL
  createdAt: string       // ISO 8601 timestamp
  updatedAt: string       // ISO 8601 timestamp
}

type ContentStatus =
  | "idea"        // Initial idea captured
  | "selected"    // Selected for content creation
  | "draft"       // Draft created
  | "ready"       // Ready for scheduling
  | "scheduled"   // Scheduled in Typefully
  | "published"   // Published to social media

// Google Sheets Column Mapping (Sheet: "Content")
// A: id
// B: pillarId
// C: topic
// D: hook
// E: liDraft
// F: xDraft
// G: xContentType
// H: status
// I: date
// J: liTypefullyId
// K: xTypefullyId
// L: liUrl
// M: xUrl
// N: createdAt
// O: updatedAt
```

### 3.3 Settings Model

```typescript
interface Setting {
  key: string      // Setting identifier
  value: string    // Setting value (JSON stringified for complex values)
  updatedAt: string
}

// Known Settings Keys:
// - "profile_name": User's display name
// - "profile_bio": User's bio for context
// - "default_tone": "professional" | "casual" | "friendly"
// - "topic_generation_days": Number (1-30)
// - "linkedin_connected": "true" | "false"
// - "twitter_connected": "true" | "false"
```

---

## 4. API Specifications

### 4.1 Pillars API

#### GET /api/pillars
Retrieve all pillars (themes).

**Response:**
```json
[
  {
    "id": "uuid-string",
    "name": "AI & Automation",
    "description": "Content about AI tools and automation",
    "keywords": "AI, automation, productivity, tools",
    "targetAudience": "Tech professionals and founders",
    "createdAt": "2026-01-15T10:00:00Z"
  }
]
```

#### POST /api/pillars
Create a new pillar.

**Request Body:**
```json
{
  "name": "string (required)",
  "description": "string (required)",
  "keywords": "string (optional)",
  "targetAudience": "string (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "id": "generated-uuid"
}
```

#### PUT /api/pillars
Update an existing pillar.

**Request Body:**
```json
{
  "id": "string (required)",
  "name": "string (optional)",
  "description": "string (optional)",
  "keywords": "string (optional)",
  "targetAudience": "string (optional)"
}
```

#### DELETE /api/pillars?id={pillarId}
Delete a pillar.

**Response:**
```json
{
  "success": true
}
```

---

### 4.2 Content API

#### GET /api/content
Retrieve content items.

**Query Parameters:**
- `status` (optional): Filter by status

**Response:**
```json
[
  {
    "id": "uuid",
    "pillarId": "pillar-uuid",
    "topic": "How AI is changing...",
    "hook": "90% of founders...",
    "liDraft": "Full LinkedIn post...",
    "xDraft": "Tweet content...",
    "xContentType": "tweet",
    "status": "draft",
    "date": "2026-01-20",
    "liTypefullyId": "",
    "xTypefullyId": "",
    "liUrl": "",
    "xUrl": "",
    "createdAt": "2026-01-15T10:00:00Z",
    "updatedAt": "2026-01-15T10:00:00Z"
  }
]
```

#### POST /api/content
Create content item(s).

**Request Body:**
```json
{
  "pillarId": "string (required)",
  "topic": "string (required)",
  "hook": "string (optional)",
  "liDraft": "string (optional)",
  "xDraft": "string (optional)",
  "xContentType": "tweet | thread",
  "status": "idea",
  "date": "YYYY-MM-DD (optional)"
}
```

*Note: Can accept array of items for batch creation.*

#### PUT /api/content
Update content item.

**Request Body:**
```json
{
  "id": "string (required)",
  "...fields to update"
}
```

#### DELETE /api/content?id={contentId}
Delete content item.

---

### 4.3 Generate Topics API

#### POST /api/generate/topics

**Request Body:**
```json
{
  "pillarId": "string (required)",
  "count": "number (default: 7)",
  "context": "string (optional - additional context)"
}
```

**Response:**
```json
{
  "topics": [
    {
      "topic": "How to automate your morning routine",
      "hook": "I saved 2 hours every day with this simple system"
    },
    {
      "topic": "5 AI tools every founder should use",
      "hook": "These tools changed how I build products"
    }
  ]
}
```

**Implementation Details:**
```typescript
// Claude API Prompt Template
const systemPrompt = `You are a social media content strategist.
Generate engaging topic ideas for the following theme.

Theme: ${pillar.name}
Description: ${pillar.description}
Keywords: ${pillar.keywords}
Target Audience: ${pillar.targetAudience}

Generate ${count} unique topic ideas with attention-grabbing hooks.
Each topic should be:
- Relevant to the theme
- Engaging for the target audience
- Suitable for LinkedIn and Twitter

Return JSON array with format:
[{"topic": "...", "hook": "..."}]`
```

---

### 4.4 Generate Content API

#### POST /api/generate/content

**Request Body:**
```json
{
  "contentId": "string (required)",
  "platform": "linkedin | twitter | both",
  "tone": "professional | casual | friendly (default from settings)",
  "customInstructions": "string (optional)"
}
```

**Response:**
```json
{
  "linkedin": "Full LinkedIn post content...",
  "twitter": "Tweet or thread content...",
  "xContentType": "tweet | thread"
}
```

**Implementation Details:**
```typescript
// LinkedIn Generation Prompt
const linkedInPrompt = `Write a LinkedIn post for the following topic.

Topic: ${content.topic}
Hook: ${content.hook}
Theme Context: ${pillar.name} - ${pillar.description}
Tone: ${tone}

Requirements:
- Start with an attention-grabbing first line
- Use short paragraphs (1-2 sentences each)
- Include a clear call-to-action
- Keep under 3000 characters
- Use emojis sparingly if appropriate for tone
- No hashtags in the body (add at end if needed)

${customInstructions || ''}`

// Twitter Generation Prompt
const twitterPrompt = `Write a Twitter post for the following topic.

Topic: ${content.topic}
Hook: ${content.hook}
Theme Context: ${pillar.name} - ${pillar.description}
Tone: ${tone}

Requirements:
- Keep under 280 characters for single tweet
- If topic needs more depth, create a thread (max 5 tweets)
- First tweet must hook the reader
- Use line breaks for readability
- No hashtags

Indicate if this should be a "tweet" or "thread".
${customInstructions || ''}`
```

---

### 4.5 Schedule Post API

#### POST /api/schedule-post

**Request Body:**
```json
{
  "contentId": "string (required)",
  "platform": "linkedin | twitter (required)",
  "scheduledTime": "YYYY-MM-DDTHH:MM (optional, defaults to content date at 10:00 AM IST)"
}
```

**Response:**
```json
{
  "success": true,
  "typefullyId": "draft-id",
  "shareUrl": "https://typefully.com/...",
  "platform": "linkedin",
  "scheduledFor": "2026-01-20T10:00:00+05:30"
}
```

**Implementation Details:**
```typescript
// Typefully API Call
const typefullyPayload = {
  content: draft,
  schedule: publishAt,      // ISO 8601 with timezone
  share: typefullyPlatform, // "linkedin" | "x"
  threadify: isThread       // For Twitter threads
}

// POST to https://api.typefully.com/v2/drafts/
// Headers:
//   Authorization: Bearer {API_KEY}
//   Content-Type: application/json
```

---

### 4.6 Settings API

#### GET /api/settings
Retrieve all settings.

#### PUT /api/settings
Update settings.

**Request Body:**
```json
{
  "key": "setting_key",
  "value": "setting_value"
}
```

---

## 5. Service Client Specifications

### 5.1 Google Sheets Client

```typescript
// lib/sheets.ts

class GoogleSheetsClient {
  private sheets: sheets_v4.Sheets
  private spreadsheetId: string

  constructor()

  // Connection
  async connect(): Promise<void>

  // Pillar Operations
  async getPillars(): Promise<Pillar[]>
  async addPillar(pillar: Omit<Pillar, 'id' | 'createdAt'>): Promise<string>
  async updatePillar(id: string, updates: Partial<Pillar>): Promise<boolean>
  async deletePillar(id: string): Promise<boolean>

  // Content Operations
  async getContentCalendar(): Promise<ContentItem[]>
  async getContentByStatus(status: ContentStatus): Promise<ContentItem[]>
  async getContentById(id: string): Promise<ContentItem | null>
  async appendContent(items: Partial<ContentItem>[]): Promise<boolean>
  async updateContent(id: string, updates: Partial<ContentItem>): Promise<boolean>
  async deleteContent(id: string): Promise<boolean>

  // Settings Operations
  async getSettings(): Promise<Record<string, string>>
  async getSetting(key: string): Promise<string | null>
  async setSetting(key: string, value: string): Promise<boolean>

  // Internal Helpers
  private async findRowById(sheetName: string, id: string): Promise<number | null>
  private async getSheetId(sheetName: string): Promise<number>
  private generateId(): string
  private getCurrentTimestamp(): string
}

export const sheetsClient = new GoogleSheetsClient()
```

### 5.2 Typefully Client

```typescript
// lib/typefully.ts

class TypefullyClient {
  private apiKey: string
  private baseUrl: string = 'https://api.typefully.com/v2'

  constructor(apiKey: string)

  // Draft Operations
  async createDraft(
    content: string,
    platform: 'linkedin' | 'x',
    options?: {
      publishAt?: string,
      isThread?: boolean
    }
  ): Promise<{
    id: string,
    share_url: string
  }>

  async getDrafts(): Promise<Draft[]>
  async getDraft(id: string): Promise<Draft>
  async deleteDraft(id: string): Promise<boolean>

  // Account Operations
  async getSocialSets(): Promise<SocialSet[]>

  // Internal
  private async request<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'DELETE',
    body?: object
  ): Promise<T>
}

export const typefullyClient = new TypefullyClient(
  process.env.TYPEFULLY_API_KEY!
)
```

### 5.3 Claude Client

```typescript
// lib/claude.ts

import Anthropic from '@anthropic-ai/sdk'

class ClaudeClient {
  private client: Anthropic
  private model: string = 'claude-sonnet-4-20250514'

  constructor()

  async generateTopics(
    pillar: Pillar,
    count: number,
    context?: string
  ): Promise<{topic: string, hook: string}[]>

  async generateLinkedInPost(
    content: ContentItem,
    pillar: Pillar,
    tone: string,
    customInstructions?: string
  ): Promise<string>

  async generateTwitterPost(
    content: ContentItem,
    pillar: Pillar,
    tone: string,
    customInstructions?: string
  ): Promise<{content: string, type: 'tweet' | 'thread'}>

  private async chat(
    systemPrompt: string,
    userMessage: string
  ): Promise<string>
}

export const claudeClient = new ClaudeClient()
```

---

## 6. Component Specifications

### 6.1 Sidebar Component

```typescript
// components/sidebar.tsx

interface NavItem {
  href: string
  icon: LucideIcon
  label: string
}

const navItems: NavItem[] = [
  { href: "/", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/pillars", icon: Layers, label: "Themes" },
  { href: "/content", icon: FileText, label: "Content" },
  { href: "/calendar", icon: CalendarDays, label: "Calendar" },
  { href: "/settings", icon: Settings, label: "Settings" },
]

export function Sidebar(): JSX.Element
```

### 6.2 Theme Card Component

```typescript
// In pillars/page.tsx

interface ThemeCardProps {
  pillar: Pillar
  onEdit: (pillar: Pillar) => void
  onDelete: (id: string) => void
  contentCount: number
}

function ThemeCard({ pillar, onEdit, onDelete, contentCount }: ThemeCardProps): JSX.Element
```

### 6.3 Content Editor Component

```typescript
// In content/page.tsx

interface ContentEditorProps {
  content: ContentItem
  pillar: Pillar
  onSave: (updates: Partial<ContentItem>) => Promise<void>
  onGenerateLinkedIn: () => Promise<void>
  onGenerateTwitter: () => Promise<void>
  onSchedule: (platform: string, time?: string) => Promise<void>
}

function ContentEditor(props: ContentEditorProps): JSX.Element
```

### 6.4 Calendar Grid Component

```typescript
// In calendar/page.tsx

interface CalendarGridProps {
  content: ContentItem[]
  month: Date
  onSelectItem: (item: ContentItem) => void
}

function CalendarGrid({ content, month, onSelectItem }: CalendarGridProps): JSX.Element
```

---

## 7. State Management

### 7.1 Client-Side State

Using React `useState` and `useEffect` for MVP simplicity.

```typescript
// Pattern used in pages

// Content Page State
const [content, setContent] = useState<ContentItem[]>([])
const [pillars, setPillars] = useState<Pillar[]>([])
const [selectedPillar, setSelectedPillar] = useState<string>("")
const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null)
const [loading, setLoading] = useState(true)
const [generating, setGenerating] = useState(false)
const [scheduling, setScheduling] = useState(false)

// Data Fetching Pattern
useEffect(() => {
  async function fetchData() {
    try {
      setLoading(true)
      const [contentRes, pillarsRes] = await Promise.all([
        fetch("/api/content"),
        fetch("/api/pillars"),
      ])
      setContent(await contentRes.json())
      setPillars(await pillarsRes.json())
    } catch (error) {
      console.error("Error:", error)
      // TODO: Show toast notification
    } finally {
      setLoading(false)
    }
  }
  fetchData()
}, [])
```

### 7.2 Server-Side Caching

```typescript
// Future Enhancement: Add caching to API routes

import { unstable_cache } from 'next/cache'

const getCachedContent = unstable_cache(
  async () => sheetsClient.getContentCalendar(),
  ['content-calendar'],
  { revalidate: 300 } // 5 minutes
)
```

---

## 8. Error Handling Patterns

### 8.1 API Route Error Handling

```typescript
// Standard API route pattern

export async function GET(request: NextRequest) {
  try {
    const data = await sheetsClient.getData()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching data:", error)

    // Determine error type
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: "Resource not found" },
        { status: 404 }
      )
    }

    // Generic server error
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
```

### 8.2 Client-Side Error Handling

```typescript
// Pattern for fetch calls in components

async function handleAction() {
  try {
    setLoading(true)
    const response = await fetch("/api/endpoint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || "Request failed")
    }

    const result = await response.json()
    // Update state

  } catch (error) {
    console.error("Action failed:", error)
    // Show error to user
    alert(error.message || "An error occurred")
  } finally {
    setLoading(false)
  }
}
```

---

## 9. Validation Schemas

### 9.1 Using Zod for Validation

```typescript
// lib/validation.ts

import { z } from 'zod'

// Pillar Schema
export const pillarSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().min(1, "Description is required").max(500),
  keywords: z.string().max(200).optional(),
  targetAudience: z.string().max(200).optional(),
})

// Content Schema
export const contentSchema = z.object({
  pillarId: z.string().uuid("Invalid pillar ID"),
  topic: z.string().min(1, "Topic is required").max(200),
  hook: z.string().max(300).optional(),
  liDraft: z.string().max(3000).optional(),
  xDraft: z.string().max(1500).optional(),
  xContentType: z.enum(["tweet", "thread"]).optional(),
  status: z.enum(["idea", "selected", "draft", "ready", "scheduled", "published"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

// Generate Topics Request Schema
export const generateTopicsSchema = z.object({
  pillarId: z.string().uuid(),
  count: z.number().int().min(1).max(30).default(7),
  context: z.string().max(500).optional(),
})

// Schedule Post Request Schema
export const schedulePostSchema = z.object({
  contentId: z.string().uuid(),
  platform: z.enum(["linkedin", "twitter"]),
  scheduledTime: z.string().optional(),
})

// Usage in API Route
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = pillarSchema.parse(body)
    // ... proceed with validated data
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.errors },
        { status: 400 }
      )
    }
    throw error
  }
}
```

---

## 10. Environment Configuration

### 10.1 Required Environment Variables

```bash
# .env.local

# Google Sheets Configuration
GOOGLE_SHEETS_ID=your-spreadsheet-id
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Typefully API
TYPEFULLY_API_KEY=your-typefully-api-key

# Anthropic Claude API
ANTHROPIC_API_KEY=your-anthropic-api-key

# Optional: Application Settings
NEXT_PUBLIC_APP_NAME=ContentOS
NODE_ENV=development
```

### 10.2 Environment Variable Validation

```typescript
// lib/env.ts

function validateEnv() {
  const required = [
    'GOOGLE_SHEETS_ID',
    'GOOGLE_SERVICE_ACCOUNT_EMAIL',
    'GOOGLE_PRIVATE_KEY',
    'TYPEFULLY_API_KEY',
    'ANTHROPIC_API_KEY',
  ]

  const missing = required.filter(key => !process.env[key])

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    )
  }
}

// Call on app startup
validateEnv()
```

---

## 11. Database Operations Detail

### 11.1 Google Sheets Row Operations

```typescript
// Finding a row by ID (used for update/delete)

private async findRowById(
  sheetName: string,
  id: string
): Promise<number | null> {
  const response = await this.sheets.spreadsheets.values.get({
    spreadsheetId: this.spreadsheetId,
    range: `${sheetName}!A:A`, // ID column
  })

  const rows = response.data.values || []
  const rowIndex = rows.findIndex(row => row[0] === id)

  return rowIndex >= 0 ? rowIndex + 1 : null // 1-indexed for Sheets
}

// Deleting a row

async deleteContent(id: string): Promise<boolean> {
  const rowNumber = await this.findRowById('Content', id)
  if (!rowNumber) return false

  const sheetId = await this.getSheetId('Content')

  await this.sheets.spreadsheets.batchUpdate({
    spreadsheetId: this.spreadsheetId,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: {
            sheetId: sheetId,
            dimension: 'ROWS',
            startIndex: rowNumber - 1, // 0-indexed
            endIndex: rowNumber,
          },
        },
      }],
    },
  })

  return true
}

// Getting sheet ID (required for delete operations)

private async getSheetId(sheetName: string): Promise<number> {
  const response = await this.sheets.spreadsheets.get({
    spreadsheetId: this.spreadsheetId,
    fields: 'sheets.properties',
  })

  const sheet = response.data.sheets?.find(
    s => s.properties?.title === sheetName
  )

  if (sheet?.properties?.sheetId === undefined) {
    throw new Error(`Sheet ${sheetName} not found`)
  }

  return sheet.properties.sheetId
}
```

---

## 12. UI/UX Patterns

### 12.1 Loading States

```typescript
// Loading skeleton pattern
{loading ? (
  <div className="space-y-4">
    {[1, 2, 3].map(i => (
      <Skeleton key={i} className="h-24 w-full" />
    ))}
  </div>
) : (
  <ContentList items={content} />
)}

// Button loading state
<Button disabled={saving}>
  {saving ? (
    <>
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      Saving...
    </>
  ) : (
    "Save"
  )}
</Button>
```

### 12.2 Empty States

```typescript
{content.length === 0 ? (
  <div className="flex flex-col items-center justify-center py-12">
    <FileText className="h-12 w-12 text-muted-foreground mb-4" />
    <h3 className="text-lg font-medium">No content yet</h3>
    <p className="text-muted-foreground mb-4">
      Get started by generating topics for your themes
    </p>
    <Button onClick={handleGenerateTopics}>
      Generate Topics
    </Button>
  </div>
) : (
  <ContentGrid items={content} />
)}
```

### 12.3 Confirmation Dialogs

```typescript
// Delete confirmation pattern
const handleDelete = async (id: string) => {
  if (!confirm("Are you sure you want to delete this item?")) {
    return
  }

  try {
    await fetch(`/api/content?id=${id}`, { method: "DELETE" })
    setContent(content.filter(c => c.id !== id))
  } catch (error) {
    alert("Failed to delete item")
  }
}
```

---

## 13. Testing Specifications

### 13.1 Unit Test Structure

```typescript
// __tests__/lib/sheets.test.ts

describe('GoogleSheetsClient', () => {
  describe('getPillars', () => {
    it('should return array of pillars', async () => {
      const pillars = await sheetsClient.getPillars()
      expect(Array.isArray(pillars)).toBe(true)
    })

    it('should return pillars with required fields', async () => {
      const pillars = await sheetsClient.getPillars()
      pillars.forEach(pillar => {
        expect(pillar).toHaveProperty('id')
        expect(pillar).toHaveProperty('name')
        expect(pillar).toHaveProperty('description')
      })
    })
  })

  describe('addPillar', () => {
    it('should create pillar and return id', async () => {
      const id = await sheetsClient.addPillar({
        name: 'Test Pillar',
        description: 'Test description',
      })
      expect(typeof id).toBe('string')
      expect(id.length).toBeGreaterThan(0)
    })
  })
})
```

### 13.2 Integration Test Structure

```typescript
// __tests__/api/content.test.ts

describe('Content API', () => {
  describe('GET /api/content', () => {
    it('should return 200 with content array', async () => {
      const response = await fetch('/api/content')
      expect(response.status).toBe(200)

      const data = await response.json()
      expect(Array.isArray(data)).toBe(true)
    })
  })

  describe('POST /api/content', () => {
    it('should create content and return success', async () => {
      const response = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pillarId: 'test-pillar-id',
          topic: 'Test Topic',
          status: 'idea',
        }),
      })

      expect(response.status).toBe(200)
      const data = await response.json()
      expect(data.success).toBe(true)
    })
  })
})
```

---

## 14. Deployment Configuration

### 14.1 Dockerfile

```dockerfile
# Dockerfile

FROM node:20-alpine AS base

# Install dependencies
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Build application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### 14.2 Docker Compose

```yaml
# docker-compose.yml

version: '3.8'

services:
  web:
    build: .
    ports:
      - "3001:3000"
    environment:
      - GOOGLE_SHEETS_ID=${GOOGLE_SHEETS_ID}
      - GOOGLE_SERVICE_ACCOUNT_EMAIL=${GOOGLE_SERVICE_ACCOUNT_EMAIL}
      - GOOGLE_PRIVATE_KEY=${GOOGLE_PRIVATE_KEY}
      - TYPEFULLY_API_KEY=${TYPEFULLY_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    restart: unless-stopped
```

---

## 15. Performance Optimizations

### 15.1 API Response Optimization

```typescript
// Limit fields returned in list views
async function getContentList(): Promise<ContentListItem[]> {
  const allContent = await sheetsClient.getContentCalendar()

  // Return only necessary fields for list view
  return allContent.map(({ id, topic, status, date, pillarId }) => ({
    id,
    topic,
    status,
    date,
    pillarId,
  }))
}
```

### 15.2 Batch Operations

```typescript
// Batch create multiple content items
async function appendContent(items: Partial<ContentItem>[]): Promise<boolean> {
  const rows = items.map(item => [
    this.generateId(),
    item.pillarId,
    item.topic,
    item.hook || '',
    item.liDraft || '',
    item.xDraft || '',
    item.xContentType || 'tweet',
    item.status || 'idea',
    item.date || '',
    '', '', '', '', // Typefully IDs and URLs
    this.getCurrentTimestamp(),
    this.getCurrentTimestamp(),
  ])

  await this.sheets.spreadsheets.values.append({
    spreadsheetId: this.spreadsheetId,
    range: 'Content!A:O',
    valueInputOption: 'RAW',
    requestBody: { values: rows },
  })

  return true
}
```

---

## 16. Security Implementation

### 16.1 Input Sanitization

```typescript
// Sanitize user input before storing
function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML
    .slice(0, 10000)       // Limit length
}

// Apply in API routes
const sanitizedData = {
  topic: sanitizeInput(body.topic),
  hook: sanitizeInput(body.hook || ''),
  liDraft: sanitizeInput(body.liDraft || ''),
  xDraft: sanitizeInput(body.xDraft || ''),
}
```

### 16.2 Rate Limiting (Future)

```typescript
// Simple in-memory rate limiting
const rateLimiter = new Map<string, number[]>()

function checkRateLimit(identifier: string, limit = 100, window = 60000): boolean {
  const now = Date.now()
  const requests = rateLimiter.get(identifier) || []

  // Remove old requests outside window
  const recent = requests.filter(time => now - time < window)

  if (recent.length >= limit) {
    return false // Rate limited
  }

  recent.push(now)
  rateLimiter.set(identifier, recent)
  return true
}
```

---

---

# PHASE 2: MULTI-USER & PERSONA-BASED IMPLEMENTATION

---

## 18. Phase 2 Data Models

### 18.1 User Model

```typescript
// lib/auth.ts

// Legacy role type (kept for backward compatibility)
export type UserRole = "user" | "admin" | "team_member" | "viewer"

export interface User {
  userId: string              // UUID v4
  email: string               // Unique email address
  passwordHash: string        // bcrypt hashed password
  name: string                // Display name
  role: UserRole              // Default role (legacy, use UserRoles for RBAC)
  persona: string | null      // Selected persona ID
  onboardingStep: string      // Current onboarding step
  onboardingCompleted: boolean // Has completed onboarding
  emailVerified: boolean      // Email verification status
  status: "active" | "inactive" | "suspended"
  createdAt: string           // ISO 8601 timestamp
  updatedAt: string           // ISO 8601 timestamp
  lastLoginAt: string | null  // Last login timestamp
}

// Supabase Table: "users"
// See 002_roles_permissions.sql migration for schema
```

### 18.1a Role Model (NEW - Phase 3 RBAC)

```typescript
// lib/roles.ts

export interface Role {
  id: string           // UUID v4
  name: string         // Role key: 'admin', 'user', 'team_member', 'viewer'
  displayName: string  // Human readable: 'Administrator', 'User', etc.
  description: string  // Role description
  isSystem: boolean    // System roles cannot be deleted
  priority: number     // Role hierarchy (higher = more privileges)
  createdAt: string
  updatedAt: string
}

// Predefined Roles:
// | name          | displayName       | priority | description                              |
// |---------------|-------------------|----------|------------------------------------------|
// | admin         | Administrator     | 100      | Full system access, user management      |
// | user          | User              | 50       | Standard user, own content only          |
// | team_member   | Team Member       | 40       | Shared workspace access                  |
// | viewer        | Viewer            | 10       | Read-only access                         |
```

### 18.1b Permission Model (NEW - Phase 3 RBAC)

```typescript
// lib/roles.ts

export interface Permission {
  id: string           // UUID v4
  name: string         // Permission key: 'content:create', 'users:manage_roles'
  displayName: string  // Human readable
  description: string  // Permission description
  resource: string     // Resource: 'content', 'users', 'settings', etc.
  action: string       // Action: 'create', 'read', 'update', 'delete', etc.
  createdAt: string
}

// Permission naming convention: {resource}:{action}
// Examples:
//   - content:create      - Create new content
//   - content:read_own    - Read own content only
//   - content:read        - Read all content (admin/team)
//   - users:manage_roles  - Assign/remove roles
//   - settings:update_global - Modify global settings
```

### 18.1c UserRole Assignment Model (NEW - Phase 3 RBAC)

```typescript
// lib/roles.ts

export interface UserRoleAssignment {
  id: string           // UUID v4
  userId: string       // FK to users
  roleId: string       // FK to roles
  assignedBy: string | null  // Who assigned (FK to users)
  assignedAt: string   // When assigned
  expiresAt: string | null   // Expiry (null = never)
  isActive: boolean    // Currently active
  notes: string | null // Assignment reason
}

// Users can have multiple roles
// Roles can expire (for temporary access)
// New users auto-assigned 'user' role via database trigger
```

### 18.2 User Profile Model

```typescript
// lib/auth.ts

export interface UserProfile {
  userId: string           // Foreign key to User
  profession: string       // Job title/role
  industry: string         // Industry/sector
  experienceYears: number  // Years of experience
  goals: string            // Content goals
  targetAudience: string   // Target audience description
  companyName: string      // Company name (optional)
  productName: string      // Product name (optional)
  productDescription: string // Product description (optional)
  bio: string              // Personal bio
  createdAt: string        // ISO 8601 timestamp
  updatedAt: string        // ISO 8601 timestamp
}

// Google Sheets Column Mapping (Sheet: "Config_UserProfiles")
// A: userId
// B: profession
// C: industry
// D: experienceYears
// E: goals
// F: targetAudience
// G: companyName
// H: productName
// I: productDescription
// J: bio
// K: createdAt
// L: updatedAt
```

### 18.3 Session Model

```typescript
// lib/session.ts

export interface Session {
  id: string        // UUID v4 session token
  userId: string    // Foreign key to User
  expiresAt: string // ISO 8601 expiry timestamp
  createdAt: string // ISO 8601 timestamp
}

// Google Sheets Column Mapping (Sheet: "Config_Sessions")
// A: id (session token)
// B: userId
// C: expiresAt
// D: createdAt
```

### 18.4 Theme Context Model

```typescript
// lib/sheets.ts

export interface ThemeContext {
  id: string        // UUID v4
  userId: string    // Foreign key to User
  themeId: string   // Theme/Pillar ID
  question: string  // Context question
  answer: string    // User's answer
  createdAt: string // ISO 8601 timestamp
  updatedAt: string // ISO 8601 timestamp
}

// Google Sheets Column Mapping (Sheet: "Config_ThemeContext")
// A: id
// B: userId
// C: themeId
// D: question
// E: answer
// F: createdAt
// G: updatedAt
```

---

## 19. Phase 2 Authentication Implementation

### 19.1 Password Hashing

```typescript
// lib/auth.ts

import bcrypt from "bcryptjs"

const SALT_ROUNDS = 12

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
```

### 19.2 Session Management

```typescript
// lib/session.ts

import { cookies } from "next/headers"

const SESSION_COOKIE_NAME = "session_token"
const SESSION_EXPIRY_DAYS = 7

export interface CurrentUser {
  userId: string
  email: string
  name: string
  role: UserRole
  persona: string | null
  onboardingStep: string
}

export async function getCurrentUser(): Promise<SessionData | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) return null

  const session = await sheetsClient.getSession(sessionToken)
  if (!session || new Date(session.expiresAt) < new Date()) {
    return null
  }

  const user = await sheetsClient.getUserById(session.userId)
  const profile = await sheetsClient.getUserProfile(session.userId)

  return { user, profile }
}

export function isAdmin(user: CurrentUser | null): boolean {
  return user?.role === "admin"
}

export async function requireAdmin(): Promise<CurrentUser> {
  const session = await getCurrentUser()
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Admin access required")
  }
  return session.user
}
```

### 19.3 Authentication API Routes

```typescript
// POST /api/auth/register
// Request: { email, password, name }
// Response: { success: true, user: { id, email, name } }

// POST /api/auth/login
// Request: { email, password }
// Response: { success: true, user: { id, email, name, onboardingStep } }

// POST /api/auth/logout
// Response: { success: true }

// GET /api/auth/me
// Response: { user: CurrentUser, profile: UserProfile | null }
```

---

## 19a. Phase 3 Authorization Implementation (RBAC)

### 19a.1 Authorization Helper Functions

```typescript
// lib/roles.ts

import { supabaseAdmin } from "./supabase"

/**
 * Check if user has a specific role
 * Uses database function for efficiency
 */
export async function userHasRole(
  userId: string,
  roleName: string
): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("user_has_role", {
    p_user_id: userId,
    p_role_name: roleName,
  })

  if (error) {
    console.error("Error checking role:", error)
    return false
  }

  return data === true
}

/**
 * Check if user has a specific permission
 */
export async function userHasPermission(
  userId: string,
  permissionName: string
): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("user_has_permission", {
    p_user_id: userId,
    p_permission_name: permissionName,
  })

  if (error) {
    console.error("Error checking permission:", error)
    return false
  }

  return data === true
}

/**
 * Get all permissions for a user
 */
export async function getUserPermissions(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin.rpc("get_user_permissions", {
    p_user_id: userId,
  })

  if (error) {
    console.error("Error getting permissions:", error)
    return []
  }

  return (data || []).map((p: any) => p.permission_name)
}

/**
 * Get all roles for a user
 */
export async function getUserRoles(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin.rpc("get_user_roles", {
    p_user_id: userId,
  })

  if (error) {
    console.error("Error getting roles:", error)
    return []
  }

  return (data || []).map((r: any) => r.role_name)
}

/**
 * Check if user is an admin
 */
export async function isAdmin(userId: string): Promise<boolean> {
  return userHasRole(userId, "admin")
}
```

### 19a.2 API Authorization Middleware

```typescript
// lib/auth-middleware.ts

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "./session"
import { userHasPermission, userHasRole } from "./roles"

type AuthOptions = {
  requireAuth?: boolean
  requirePermission?: string
  requireRole?: string
}

/**
 * Middleware wrapper for API routes with authorization
 */
export function withAuth(
  handler: (req: NextRequest, context: { user: any }) => Promise<NextResponse>,
  options: AuthOptions = { requireAuth: true }
) {
  return async (req: NextRequest) => {
    // Check authentication
    const session = await getCurrentUser()
    if (!session && options.requireAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check role if required
    if (session && options.requireRole) {
      const hasRole = await userHasRole(session.user.userId, options.requireRole)
      if (!hasRole) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    // Check permission if required
    if (session && options.requirePermission) {
      const hasPermission = await userHasPermission(
        session.user.userId,
        options.requirePermission
      )
      if (!hasPermission) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    return handler(req, { user: session?.user })
  }
}
```

### 19a.3 Role Management API Routes

```typescript
// API Routes for Role Management (Admin Only)

// GET /api/admin/roles
// Response: { roles: Role[] }
// Permission: users:read

// GET /api/admin/users/:id/roles
// Response: { roles: { role: Role, assignment: UserRoleAssignment }[] }
// Permission: users:read

// POST /api/admin/users/:id/roles
// Request: { roleId: string, expiresAt?: string, notes?: string }
// Response: { success: true }
// Permission: users:manage_roles

// DELETE /api/admin/users/:id/roles/:roleId
// Response: { success: true }
// Permission: users:manage_roles
```

### 19a.4 Usage Examples

```typescript
// Example 1: Protect an API route with permission check
// app/api/content/route.ts

export async function POST(request: NextRequest) {
  const session = await getCurrentUser()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Check permission
  const canCreate = await userHasPermission(session.user.userId, "content:create")
  if (!canCreate) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 })
  }

  // Proceed with content creation...
}

// Example 2: Check admin role in settings page
// app/api/settings/global/route.ts

export async function PUT(request: NextRequest) {
  const session = await getCurrentUser()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Only admins can modify global settings
  const isUserAdmin = await isAdmin(session.user.userId)
  if (!isUserAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  // Proceed with settings update...
}

// Example 3: Using withAuth middleware
// app/api/admin/users/route.ts

import { withAuth } from "@/lib/auth-middleware"

export const GET = withAuth(
  async (req, { user }) => {
    // Only admins reach here
    const users = await supabaseDb.getAllUsers()
    return NextResponse.json({ users })
  },
  { requireRole: "admin" }
)
```

### 19a.5 Login Rate Limiting (NEW - Security Enhancement)

```typescript
// lib/rate-limit.ts

import { supabaseAdmin } from "./supabase"

/**
 * Check if login is rate limited
 * Per Architecture Review: 5 attempts per 15 minutes
 */
export async function isLoginRateLimited(
  email: string,
  ipAddress?: string
): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("is_login_rate_limited", {
    p_email: email,
    p_ip_address: ipAddress || null,
    p_max_attempts: 5,
    p_window_minutes: 15,
  })

  if (error) {
    console.error("Rate limit check error:", error)
    return false // Fail open to prevent lockout
  }

  return data === true
}

/**
 * Record a login attempt
 */
export async function recordLoginAttempt(
  email: string,
  success: boolean,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  await supabaseAdmin.rpc("record_login_attempt", {
    p_email: email,
    p_success: success,
    p_ip_address: ipAddress || null,
    p_user_agent: userAgent || null,
  })
}

/**
 * Clear login attempts after successful login
 */
export async function clearLoginAttempts(email: string): Promise<void> {
  await supabaseAdmin.rpc("clear_login_attempts", {
    p_email: email,
  })
}
```

### 19a.6 Permission Caching (NEW - Performance Enhancement)

```typescript
// lib/roles.ts - Permission caching functions

/**
 * Get user permissions with caching (5-minute TTL)
 * Much faster than repeated joins
 */
export async function getCachedPermissions(userId: string): Promise<{
  permissions: string[]
  roles: string[]
}> {
  const { data, error } = await supabaseAdmin.rpc("get_cached_permissions", {
    p_user_id: userId,
  })

  if (error || !data || data.length === 0) {
    console.error("Cache error:", error)
    return { permissions: [], roles: [] }
  }

  return {
    permissions: data[0].permissions || [],
    roles: data[0].roles || [],
  }
}

/**
 * Invalidate permission cache (call after role changes)
 */
export async function invalidatePermissionCache(userId?: string): Promise<void> {
  await supabaseAdmin.rpc("invalidate_permission_cache", {
    p_user_id: userId || null,
  })
}

/**
 * Check permission using cache (faster than direct lookup)
 */
export async function hasPermissionCached(
  userId: string,
  permission: string
): Promise<boolean> {
  const { permissions } = await getCachedPermissions(userId)
  return permissions.includes(permission)
}
```

### 19a.7 Audit Logging (NEW - Security Enhancement)

```typescript
// lib/audit.ts

import { supabaseAdmin } from "./supabase"

type AuditAction =
  | "login"
  | "logout"
  | "login_failed"
  | "password_reset"
  | "role_change"
  | "permission_denied"
  | "content_create"
  | "content_delete"
  | "settings_update"

/**
 * Log security-related events for compliance
 */
export async function logAuditEvent(params: {
  userId?: string
  action: AuditAction
  resource?: string
  resourceId?: string
  details?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}): Promise<void> {
  try {
    await supabaseAdmin.rpc("log_audit_event", {
      p_user_id: params.userId || null,
      p_action: params.action,
      p_resource: params.resource || null,
      p_resource_id: params.resourceId || null,
      p_details: params.details ? JSON.stringify(params.details) : null,
      p_ip_address: params.ipAddress || null,
      p_user_agent: params.userAgent || null,
    })
  } catch (error) {
    console.error("Audit log error:", error)
  }
}

// Usage in login API:
// await logAuditEvent({
//   userId: user.id,
//   action: "login",
//   details: { method: "password" },
//   ipAddress: request.headers.get("x-forwarded-for"),
// })
```

### 19a.8 Session Token Rotation (NEW - Security Enhancement)

```typescript
// lib/session.ts - Session rotation functions

/**
 * Rotate session token (call on sensitive operations)
 * Per Architecture Review: Rotate tokens after role changes
 */
export async function rotateSessionToken(
  oldTokenHash: string,
  newToken: string
): Promise<boolean> {
  const newTokenHash = await hashToken(newToken)

  const { data, error } = await supabaseAdmin.rpc("rotate_session_token", {
    p_old_token_hash: oldTokenHash,
    p_new_token_hash: newTokenHash,
  })

  if (error) {
    console.error("Session rotation error:", error)
    return false
  }

  return data === true
}

// When to rotate tokens:
// 1. After password change
// 2. After role/permission changes
// 3. After X time (optional - e.g., every 24 hours)
```

### 19a.9 Centralized Auth Middleware with All Features

```typescript
// lib/auth-middleware.ts - Complete implementation

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "./session"
import { hasPermissionCached, getCachedPermissions } from "./roles"
import { isLoginRateLimited } from "./rate-limit"
import { logAuditEvent } from "./audit"

type AuthOptions = {
  requireAuth?: boolean
  requirePermission?: string | string[]
  requireRole?: string
  requireAnyRole?: string[]
  auditAction?: string
}

/**
 * Higher-order function for API route authorization
 * Implements all security features from Architecture Review
 */
export function withAuth<T>(
  handler: (req: NextRequest, context: { user: any; permissions: string[] }) => Promise<NextResponse>,
  options: AuthOptions = { requireAuth: true }
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const startTime = Date.now()
    const ipAddress = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip")
    const userAgent = req.headers.get("user-agent")

    // 1. Check authentication
    const session = await getCurrentUser()

    if (!session && options.requireAuth) {
      await logAuditEvent({
        action: "permission_denied",
        details: { reason: "not_authenticated", path: req.nextUrl.pathname },
        ipAddress: ipAddress || undefined,
        userAgent: userAgent || undefined,
      })
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!session) {
      return handler(req, { user: null, permissions: [] })
    }

    // 2. Get cached permissions (fast)
    const { permissions, roles } = await getCachedPermissions(session.user.userId)

    // 3. Check role if required
    if (options.requireRole && !roles.includes(options.requireRole)) {
      await logAuditEvent({
        userId: session.user.userId,
        action: "permission_denied",
        details: { reason: "missing_role", required: options.requireRole },
        ipAddress: ipAddress || undefined,
      })
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // 4. Check any role
    if (options.requireAnyRole && !options.requireAnyRole.some(r => roles.includes(r))) {
      await logAuditEvent({
        userId: session.user.userId,
        action: "permission_denied",
        details: { reason: "missing_any_role", required: options.requireAnyRole },
      })
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // 5. Check permission(s) if required
    const requiredPerms = Array.isArray(options.requirePermission)
      ? options.requirePermission
      : options.requirePermission
      ? [options.requirePermission]
      : []

    for (const perm of requiredPerms) {
      if (!permissions.includes(perm)) {
        await logAuditEvent({
          userId: session.user.userId,
          action: "permission_denied",
          details: { reason: "missing_permission", required: perm },
        })
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
    }

    // 6. Log audit if configured
    if (options.auditAction) {
      await logAuditEvent({
        userId: session.user.userId,
        action: options.auditAction as any,
        details: { path: req.nextUrl.pathname, method: req.method },
        ipAddress: ipAddress || undefined,
      })
    }

    // 7. Call handler with user context
    return handler(req, { user: session.user, permissions })
  }
}

// Usage examples:
//
// Admin-only endpoint:
// export const GET = withAuth(handler, { requireRole: "admin" })
//
// Permission-based:
// export const POST = withAuth(handler, { requirePermission: "content:create" })
//
// Multiple permissions:
// export const DELETE = withAuth(handler, {
//   requirePermission: ["content:delete", "content:delete_own"]
// })
//
// Any role:
// export const GET = withAuth(handler, {
//   requireAnyRole: ["admin", "team_member"]
// })
```

### 19a.10 Permission Matrix Reference

```
| Permission          | Admin | User | Team Member | Viewer |
|---------------------|:-----:|:----:|:-----------:|:------:|
| content:create      |   ✓   |  ✓   |      ✓      |   ✗    |
| content:read_own    |   ✓   |  ✓   |      ✗      |   ✗    |
| content:read        |   ✓   |  ✗   |      ✓      |   ✓    |
| content:update_own  |   ✓   |  ✓   |      ✗      |   ✗    |
| content:delete_own  |   ✓   |  ✓   |      ✗      |   ✗    |
| content:publish_own |   ✓   |  ✓   |      ✗      |   ✗    |
| users:manage_roles  |   ✓   |  ✗   |      ✗      |   ✗    |
| settings:update     |   ✓   |  ✓   |      ✗      |   ✗    |
| settings:update_global | ✓  |  ✗   |      ✗      |   ✗    |
| analytics:read_all  |   ✓   |  ✗   |      ✗      |   ✗    |
```

---

## 20. Phase 2 Onboarding System

### 20.1 Onboarding Step Types

```typescript
// lib/onboarding.ts

export type OnboardingStep =
  | "profile"   // Step 1: Basic profile info
  | "persona"   // Step 2: Choose persona
  | "themes"    // Step 3: Select content themes
  | "context"   // Step 4: Theme-specific questions
  | "schedule"  // Step 5: Weekly schedule (optional)
  | "voice"     // Step 6: Voice configuration (optional)
  | "complete"  // Step 7: Done

export interface StepConfig {
  id: OnboardingStep
  title: string
  description: string
  path: string
  optional: boolean
  order: number
}

export const ONBOARDING_STEPS: StepConfig[] = [
  { id: "profile", title: "Your Profile", description: "Tell us about yourself", path: "/onboarding/profile", optional: false, order: 1 },
  { id: "persona", title: "Choose Persona", description: "How do you want to show up?", path: "/onboarding/persona", optional: false, order: 2 },
  { id: "themes", title: "Content Themes", description: "What will you talk about?", path: "/onboarding/themes", optional: false, order: 3 },
  { id: "context", title: "Your Context", description: "Help us understand your expertise", path: "/onboarding/context", optional: false, order: 4 },
  { id: "schedule", title: "Posting Schedule", description: "When do you want to post?", path: "/onboarding/schedule", optional: true, order: 5 },
  { id: "voice", title: "Your Voice", description: "How should your content sound?", path: "/onboarding/voice", optional: true, order: 6 },
  { id: "complete", title: "All Done!", description: "You're ready to create content", path: "/onboarding/complete", optional: false, order: 7 },
]
```

---

## 21. Phase 2 Persona System

### 21.1 Persona Definitions

```typescript
// lib/onboarding.ts

export type PersonaType = "thought-leader" | "builder" | "career-professional"

export interface PersonaDefinition {
  id: PersonaType
  name: string
  tagline: string
  description: string
  icon: string
  suggestedThemes: string[]
  contextQuestions: string[]
}

export const PERSONAS: PersonaDefinition[] = [
  {
    id: "thought-leader",
    name: "Thought Leader",
    tagline: "Industry expert sharing knowledge",
    description: "You have deep expertise in your field and want to establish authority by sharing insights, trends, and opinions.",
    icon: "Lightbulb",
    suggestedThemes: ["industry-insights", "trends", "thought-leadership", "how-to"],
    contextQuestions: [
      "What specific area of expertise do you want to be known for?",
      "What unique perspective or contrarian view do you hold in your industry?",
      "What common mistakes do you see people make in your field?",
    ],
  },
  {
    id: "builder",
    name: "Builder",
    tagline: "Building in public, sharing the journey",
    description: "You're building a product or company and want to share your journey, learnings, and behind-the-scenes.",
    icon: "Hammer",
    suggestedThemes: ["build-in-public", "product-updates", "founder-journey", "lessons-learned"],
    contextQuestions: [
      "What are you building and what problem does it solve?",
      "Who is your ideal customer or user?",
      "What's the most surprising thing you've learned while building this?",
    ],
  },
  {
    id: "career-professional",
    name: "Career Professional",
    tagline: "Growing your career and network",
    description: "You want to grow your professional brand, find new opportunities, and connect with peers in your industry.",
    icon: "Briefcase",
    suggestedThemes: ["career-advice", "industry-news", "personal-stories", "networking"],
    contextQuestions: [
      "What role or industry are you targeting for your next move?",
      "What unique skills or experiences set you apart from others?",
      "What career lessons would you share with your younger self?",
    ],
  },
]
```

### 21.2 AI Persona Recommendation Algorithm

```typescript
// app/onboarding/persona/page.tsx

function recommendPersona(profile: UserProfile): {
  persona: PersonaType
  confidence: number
  reasoning: string
}[] {
  const text = `${profile.profession} ${profile.industry} ${profile.goals} ${profile.bio}`.toLowerCase()

  const scores: Record<PersonaType, number> = {
    "builder": 0,
    "thought-leader": 0,
    "career-professional": 0,
  }

  // Builder keywords
  const builderKeywords = [
    "founder", "indie", "hacker", "startup", "building", "product",
    "saas", "entrepreneur", "bootstrapped", "maker", "developer",
    "engineer", "coding", "shipping", "launch", "mvp", "side project",
    "solopreneur", "build in public", "creating"
  ]

  // Thought Leader keywords
  const thoughtLeaderKeywords = [
    "executive", "director", "vp", "head of", "ceo", "cto", "cfo", "cmo",
    "leader", "leadership", "strategy", "consulting", "advisor", "expert",
    "speaker", "thought leadership", "influence", "industry", "trends"
  ]

  // Career Professional keywords
  const careerKeywords = [
    "career", "job", "professional", "growth", "skills", "network",
    "manager", "senior", "mid-level", "corporate", "employee", "team",
    "promotion", "visibility", "personal brand"
  ]

  builderKeywords.forEach(kw => { if (text.includes(kw)) scores.builder += 1 })
  thoughtLeaderKeywords.forEach(kw => { if (text.includes(kw)) scores["thought-leader"] += 1 })
  careerKeywords.forEach(kw => { if (text.includes(kw)) scores["career-professional"] += 1 })

  // Convert to sorted recommendations
  const total = Object.values(scores).reduce((a, b) => a + b, 0) || 1
  return Object.entries(scores)
    .map(([persona, score]) => ({
      persona: persona as PersonaType,
      confidence: Math.round((score / total) * 100),
      reasoning: getReasoningForPersona(persona as PersonaType, profile)
    }))
    .sort((a, b) => b.confidence - a.confidence)
}
```

---

## 22. Phase 2 Theme Context Questions

### 22.1 Theme Templates with Context Questions

```typescript
// lib/onboarding.ts

export interface ThemeContextQuestion {
  question: string
  placeholder: string
  field: string
}

export interface ThemeTemplate {
  id: string
  name: string
  description: string
  suggestedFor: PersonaType[]
  exampleTopics: string
  hashtags: string
  contextQuestions?: ThemeContextQuestion[]
}

export const THEME_TEMPLATES: ThemeTemplate[] = [
  {
    id: "build-in-public",
    name: "Build in Public",
    description: "Share your building journey transparently",
    suggestedFor: ["builder"],
    exampleTopics: "Weekly updates, Metrics, Challenges faced",
    hashtags: "#buildinpublic #indie #startup",
    contextQuestions: [
      { question: "What are you building?", placeholder: "e.g., ContentOS - an AI content automation tool", field: "product_name" },
      { question: "What stage is your product at?", placeholder: "e.g., idea, MVP, launched, scaling", field: "product_stage" },
      { question: "What key metrics do you track?", placeholder: "e.g., MRR, users, DAU, churn rate", field: "key_metrics" },
      { question: "What tech stack are you using?", placeholder: "e.g., Next.js, Python, Claude API", field: "tech_stack" },
    ],
  },
  {
    id: "industry-insights",
    name: "Industry Insights",
    description: "Deep dives into industry trends and analysis",
    suggestedFor: ["thought-leader", "career-professional"],
    exampleTopics: "Market trends, Industry analysis, Future predictions",
    hashtags: "#industry #trends #insights",
    contextQuestions: [
      { question: "What specific area of your industry do you focus on?", placeholder: "e.g., AI in healthcare, SaaS pricing, fintech regulations", field: "industry_focus" },
      { question: "What key trends are you tracking?", placeholder: "e.g., AI agents, no-code tools, remote work", field: "trends_tracking" },
      { question: "Who are the thought leaders you admire?", placeholder: "e.g., Naval, Paul Graham, specific industry experts", field: "admired_experts" },
    ],
  },
  {
    id: "how-to",
    name: "How-To Guides",
    description: "Step-by-step tutorials and practical guides",
    suggestedFor: ["thought-leader", "builder"],
    exampleTopics: "Tutorials, Best practices, Tips and tricks",
    hashtags: "#howto #tutorial #tips",
    contextQuestions: [
      { question: "What tools or technologies do you commonly teach?", placeholder: "e.g., React, Python, Figma, specific frameworks", field: "teaching_tools" },
      { question: "Who is your typical learner?", placeholder: "e.g., beginners, mid-level developers, designers", field: "target_learners" },
    ],
  },
  {
    id: "personal-stories",
    name: "Personal Stories",
    description: "Your experiences, failures, and lessons learned",
    suggestedFor: ["career-professional", "builder"],
    exampleTopics: "Career journey, Lessons learned, Personal growth",
    hashtags: "#mystory #lessons #growth",
    contextQuestions: [
      { question: "What pivotal moments shaped your career?", placeholder: "e.g., first job, career pivot, key project", field: "pivotal_moments" },
      { question: "What challenges have you overcome?", placeholder: "e.g., imposter syndrome, layoff, failure", field: "challenges_overcome" },
    ],
  },
  {
    id: "founder-journey",
    name: "Founder Journey",
    description: "The ups and downs of entrepreneurship",
    suggestedFor: ["builder"],
    exampleTopics: "Startup life, Founder lessons, Team building",
    hashtags: "#founder #entrepreneur #startuplife",
    contextQuestions: [
      { question: "How long have you been building this?", placeholder: "e.g., 6 months, 2 years", field: "building_duration" },
      { question: "Are you solo or have co-founders/team?", placeholder: "e.g., solo founder, 2 co-founders, team of 5", field: "team_structure" },
      { question: "What's your funding situation?", placeholder: "e.g., bootstrapped, raised seed, revenue funded", field: "funding_status" },
    ],
  },
  {
    id: "career-advice",
    name: "Career Advice",
    description: "Tips for professional growth and success",
    suggestedFor: ["career-professional", "thought-leader"],
    exampleTopics: "Career tips, Job search, Skill development",
    hashtags: "#career #jobsearch #professionalgrowth",
    contextQuestions: [
      { question: "What career transitions have you made?", placeholder: "e.g., developer → tech lead → founder", field: "career_transitions" },
      { question: "What key skills have helped your career?", placeholder: "e.g., communication, coding, leadership", field: "key_skills" },
      { question: "What mistakes should others avoid?", placeholder: "e.g., not negotiating salary, staying too long", field: "career_mistakes" },
    ],
  },
  {
    id: "product-updates",
    name: "Product Updates",
    description: "Share what you're shipping and launching",
    suggestedFor: ["builder"],
    exampleTopics: "Feature launches, Product improvements, Roadmap",
    hashtags: "#product #launch #shipping",
    contextQuestions: [
      { question: "What features are you most proud of?", placeholder: "e.g., AI generation, calendar view, integrations", field: "proud_features" },
      { question: "What's on your roadmap?", placeholder: "e.g., mobile app, team features, analytics", field: "roadmap_items" },
    ],
  },
  {
    id: "thought-leadership",
    name: "Thought Leadership",
    description: "Bold opinions and unique perspectives",
    suggestedFor: ["thought-leader"],
    exampleTopics: "Hot takes, Predictions, Industry opinions",
    hashtags: "#thoughtleadership #opinion #perspective",
    contextQuestions: [
      { question: "What contrarian views do you hold?", placeholder: "e.g., AI won't replace developers, remote work is overhyped", field: "contrarian_views" },
      { question: "What predictions would you make for your industry?", placeholder: "e.g., all code will be AI-generated by 2030", field: "industry_predictions" },
    ],
  },
  {
    id: "trends",
    name: "Trends & News",
    description: "Commentary on current events and news",
    suggestedFor: ["thought-leader", "career-professional"],
    exampleTopics: "News analysis, Trend commentary, What's next",
    hashtags: "#news #trends #analysis",
    contextQuestions: [
      { question: "What news sources do you follow?", placeholder: "e.g., Hacker News, TechCrunch, specific newsletters", field: "news_sources" },
      { question: "What topics do you comment on most?", placeholder: "e.g., AI announcements, startup funding, tech layoffs", field: "commentary_topics" },
    ],
  },
  {
    id: "networking",
    name: "Networking",
    description: "Community building and connections",
    suggestedFor: ["career-professional"],
    exampleTopics: "Community tips, Networking strategies, Relationship building",
    hashtags: "#networking #community #connections",
    contextQuestions: [
      { question: "What communities are you part of?", placeholder: "e.g., Indie Hackers, specific Slack groups, meetups", field: "communities" },
      { question: "What networking strategies work for you?", placeholder: "e.g., DMs, coffee chats, events", field: "networking_strategies" },
    ],
  },
  {
    id: "lessons-learned",
    name: "Lessons Learned",
    description: "Mistakes, failures, and what you learned",
    suggestedFor: ["builder", "career-professional"],
    exampleTopics: "Failures, Mistakes to avoid, Retrospectives",
    hashtags: "#lessons #failure #learning",
    contextQuestions: [
      { question: "What's your biggest professional failure?", placeholder: "e.g., failed startup, project that flopped", field: "biggest_failure" },
      { question: "What would you do differently?", placeholder: "e.g., validate earlier, hire slower", field: "do_differently" },
    ],
  },
  {
    id: "industry-news",
    name: "Industry News",
    description: "Keep your audience informed about your industry",
    suggestedFor: ["thought-leader", "career-professional"],
    exampleTopics: "Breaking news, Industry updates, Market changes",
    hashtags: "#industrynews #updates #market",
    contextQuestions: [
      { question: "What segment of industry news do you cover?", placeholder: "e.g., AI/ML news, startup ecosystem, enterprise tech", field: "news_segment" },
      { question: "What's your unique angle on news?", placeholder: "e.g., practical implications, skeptical view", field: "news_angle" },
    ],
  },
]
```

---

## 23. Phase 2 Voice Configuration

### 23.1 Voice Options

```typescript
// lib/onboarding.ts

export const VOICE_TONES = [
  { id: "professional", label: "Professional", description: "Formal and polished" },
  { id: "casual", label: "Casual", description: "Relaxed and conversational" },
  { id: "friendly", label: "Friendly", description: "Warm and approachable" },
  { id: "authoritative", label: "Authoritative", description: "Expert and confident" },
  { id: "inspirational", label: "Inspirational", description: "Motivating and uplifting" },
  { id: "humorous", label: "Humorous", description: "Light and entertaining" },
]

export const VOICE_STYLES = [
  { id: "analytical", label: "Analytical", description: "Data-driven and logical" },
  { id: "storytelling", label: "Storytelling", description: "Narrative and engaging" },
  { id: "conversational", label: "Conversational", description: "Like talking to a friend" },
  { id: "educational", label: "Educational", description: "Teaching and informative" },
  { id: "provocative", label: "Provocative", description: "Challenging and bold" },
]
```

### 23.2 Default Voice by Persona

```typescript
// lib/onboarding.ts

export const DEFAULT_VOICE_BY_PERSONA: Record<PersonaType, Partial<VoiceConfig>> = {
  "thought-leader": {
    tone: "authoritative",
    style: "analytical",
    vocabulary: "Use industry terminology, be precise",
  },
  "builder": {
    tone: "casual",
    style: "conversational",
    vocabulary: "Use simple language, be relatable",
  },
  "career-professional": {
    tone: "professional",
    style: "friendly",
    vocabulary: "Balance formal and approachable language",
  },
}
```

---

## 24. Phase 2 AI Prompt Templates

### 24.1 Topic Generation Prompt

```typescript
// app/api/generate/topics/route.ts

function buildTopicPrompt(
  pillar: Pillar,
  angle: Angle | undefined,
  voice: Record<string, string>,
  count: number,
  date: string,
  themeContext: ThemeContext[] = [],
  userProfile: UserProfile | null = null
): string {
  // Build user context section
  let userContextSection = ""
  if (userProfile) {
    const profileDetails: string[] = []
    if (userProfile.profession) profileDetails.push(`- Profession: ${userProfile.profession}`)
    if (userProfile.industry) profileDetails.push(`- Industry: ${userProfile.industry}`)
    if (userProfile.experienceYears) profileDetails.push(`- Experience: ${userProfile.experienceYears} years`)
    if (userProfile.companyName) profileDetails.push(`- Company: ${userProfile.companyName}`)
    if (userProfile.productName) profileDetails.push(`- Product: ${userProfile.productName}`)
    if (userProfile.productDescription) profileDetails.push(`- Product Description: ${userProfile.productDescription}`)
    if (userProfile.targetAudience) profileDetails.push(`- Target Audience: ${userProfile.targetAudience}`)
    if (userProfile.bio) profileDetails.push(`- Bio: ${userProfile.bio}`)
    if (userProfile.goals) profileDetails.push(`- Goals: ${userProfile.goals}`)

    if (profileDetails.length > 0) {
      userContextSection = `
USER PROFILE:
${profileDetails.join("\n")}
`
    }
  }

  // Build theme context section
  let themeContextSection = ""
  if (themeContext.length > 0) {
    const contextEntries = themeContext
      .filter(tc => tc.answer && tc.answer.trim() !== "")
      .map(tc => `- ${tc.question}: ${tc.answer}`)
      .join("\n")

    if (contextEntries) {
      themeContextSection = `
THEME-SPECIFIC CONTEXT:
${contextEntries}
`
    }
  }

  const voiceGuidelines = Object.entries(voice)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n")

  return `You are a content strategist helping create social media topics for a professional.
${userContextSection}
PILLAR: ${pillar.name}
Description: ${pillar.description}
Example Topics: ${pillar.exampleTopics}
${themeContextSection}
${angle ? `ANGLE: ${angle.name}
Description: ${angle.description}
Guidelines: ${angle.guidelines}` : ""}

VOICE GUIDELINES:
${voiceGuidelines || "Professional, insightful, authentic"}

Generate ${count} unique topic ideas for ${date}. The topics should be:
- Highly personalized to the user's background and context
- Relevant to their target audience
- Aligned with their goals and expertise
- Fresh and engaging, not generic

For each topic provide:
1. A compelling topic title (max 100 chars)
2. A hook line that creates curiosity (max 200 chars)
3. Why this topic works for engagement

Return as JSON array:
[
  {
    "topic": "Topic title here",
    "hook": "Hook line here",
    "whyThisWorks": "Explanation here"
  }
]

Only return the JSON array, no other text.`
}
```

### 24.2 LinkedIn Content Generation Prompt

```typescript
// app/api/generate/content/route.ts

function buildLinkedInPrompt(
  topic: string,
  hook: string,
  pillar: Pillar | undefined,
  angle: Angle | undefined,
  voice: Record<string, string>,
  themeContext: ThemeContext[] = [],
  userProfile: UserProfile | null = null
): string {
  const userContextSection = buildUserContextSection(userProfile)
  const themeContextSection = buildThemeContextSection(themeContext)
  const voiceGuidelines = Object.entries(voice)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n")

  return `Write a LinkedIn post about: ${topic}

Hook to use as inspiration: ${hook}
${userContextSection}
${pillar ? `Content Pillar: ${pillar.name}
Description: ${pillar.description}` : ""}
${themeContextSection}
${angle ? `Angle: ${angle.name}
Guidelines: ${angle.guidelines}` : ""}

Voice Guidelines:
${voiceGuidelines || "Professional, insightful, authentic"}

Requirements:
- Length: 1200-1500 characters (LinkedIn's sweet spot)
- Start with a strong hook (first 2 lines are crucial)
- Use line breaks for readability
- Include 2-3 relevant hashtags at the end
- End with a conversation-starter question or CTA
- Be authentic, share real insights from the author's experience
- Reference specific details from the author's background when relevant
- No emojis unless absolutely necessary

Write only the post content, no explanations.`
}
```

### 24.3 Twitter Content Generation Prompt

```typescript
// app/api/generate/content/route.ts

function buildTwitterPrompt(
  topic: string,
  hook: string,
  pillar: Pillar | undefined,
  angle: Angle | undefined,
  voice: Record<string, string>,
  themeContext: ThemeContext[] = [],
  userProfile: UserProfile | null = null
): string {
  const userContextSection = buildUserContextSection(userProfile)
  const themeContextSection = buildThemeContextSection(themeContext)
  const voiceGuidelines = Object.entries(voice)
    .map(([key, value]) => `- ${key}: ${value}`)
    .join("\n")

  return `Write a Twitter/X post about: ${topic}

Hook to use as inspiration: ${hook}
${userContextSection}
${pillar ? `Content Pillar: ${pillar.name}` : ""}
${themeContextSection}
${angle ? `Angle: ${angle.name}` : ""}

Voice Guidelines:
${voiceGuidelines || "Concise, punchy, authentic"}

Requirements:
- If the topic can be covered concisely: single tweet (max 280 characters)
- If more depth needed: thread format (3-5 tweets, each max 280 chars)
- Start with strongest insight
- Reference the author's specific experience when relevant
- No hashtags unless highly relevant
- Be direct, no filler words

Return format:
TYPE: single OR thread
CONTENT:
[the tweet content]

For threads, separate tweets with ---`
}
```

---

## 25. Phase 2 API User Isolation

### 25.1 Protected API Route Pattern

```typescript
// Example: app/api/pillars/route.ts

import { getCurrentUser } from "@/lib/session"

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const sessionData = await getCurrentUser()
    if (!sessionData?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = sessionData.user.userId

    // Filter data by userId
    const pillars = await sheetsClient.getPillars(userId)

    return NextResponse.json(pillars)
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
```

### 25.2 Tables with User Isolation

| Table | userId Column | Isolation Method |
|-------|--------------|------------------|
| Config_Pillars | Yes | Filter by userId |
| Config_Schedule | Yes | Filter by userId |
| Config_Voice | Yes | Filter by userId |
| Config_Angles | Yes | Filter by userId |
| Config_ThemeContext | Yes | Filter by userId |
| Content_Calendar | Yes | Filter by userId |
| Config_Settings | Yes | Filter by userId |

---

## 26. Phase 3: User Context Blob (Planned)

### 26.1 Context Blob Schema

```typescript
// Future: lib/context.ts

export interface UserContextBlob {
  profile: {
    profession: string
    industry: string
    experienceYears: number
    companyName: string
    productName: string
    productDescription: string
    targetAudience: string
    bio: string
    goals: string
  }
  themes: Array<{
    id: string
    name: string
    description: string
    context: Array<{ question: string; answer: string }>
  }>
  voice: {
    tone: string
    style: string
    vocabulary: string
    avoid: string
  }
  schedule: Record<string, string>  // DAY -> themeId
  updatedAt: string
}

// Google Sheets Column Mapping (Sheet: "Config_UserContext")
// A: userId
// B: contextJson (JSON stringified)
// C: updatedAt
```

### 26.2 Context Blob Rebuild Triggers

```typescript
// Future implementation

async function rebuildUserContext(userId: string): Promise<void> {
  const [profile, pillars, themeContexts, voice, schedule] = await Promise.all([
    sheetsClient.getUserProfile(userId),
    sheetsClient.getPillars(userId),
    sheetsClient.getThemeContexts(userId),
    sheetsClient.getVoice(userId),
    sheetsClient.getSchedule(userId),
  ])

  const contextBlob: UserContextBlob = {
    profile: { ... },
    themes: pillars.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      context: themeContexts.filter(tc => tc.themeId === p.id),
    })),
    voice: { ... },
    schedule: { ... },
    updatedAt: new Date().toISOString(),
  }

  await sheetsClient.saveUserContext(userId, JSON.stringify(contextBlob))
}

// Call after:
// - Profile save (onboarding or settings)
// - Theme context save
// - Voice settings save
// - Pillar/schedule changes
```

---

# PHASE 3: GROWTH FEATURES IMPLEMENTATION

---

## 28. Phase 3 Content Repurposing

### 28.1 Repurposing API

```typescript
// POST /api/generate/repurpose
// Request Body:
{
  contentId: string        // ID of content to repurpose
  targetPlatform: "linkedin" | "twitter"  // Target platform
}

// Response:
{
  success: true,
  content: string,         // Repurposed content
  contentType?: "tweet" | "thread"  // For Twitter
}
```

### 28.2 Repurposing Prompts

```typescript
// app/api/generate/repurpose/route.ts

function buildLinkedInToTwitterPrompt(
  linkedInContent: string,
  voice: Record<string, string>,
  userProfile: UserProfile | null
): string {
  return `Convert this LinkedIn post to Twitter format.

ORIGINAL LINKEDIN POST:
${linkedInContent}

${userProfile ? `AUTHOR CONTEXT:
- Industry: ${userProfile.industry}
- Target audience: ${userProfile.targetAudience}` : ""}

VOICE GUIDELINES:
${Object.entries(voice).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

CONVERSION RULES:
- Extract the core insight/message
- Make it punchy and concise
- If content is substantial, create a thread (3-5 tweets max)
- First tweet must hook the reader
- Remove corporate fluff
- Keep authentic voice
- No hashtags unless highly relevant
- Each tweet max 280 characters

Return format:
TYPE: single OR thread
CONTENT:
[tweet content]

For threads, separate tweets with ---`
}

function buildTwitterToLinkedInPrompt(
  twitterContent: string,
  voice: Record<string, string>,
  userProfile: UserProfile | null
): string {
  return `Expand this Twitter post into a LinkedIn post.

ORIGINAL TWITTER CONTENT:
${twitterContent}

${userProfile ? `AUTHOR CONTEXT:
- Profession: ${userProfile.profession}
- Industry: ${userProfile.industry}
- Target audience: ${userProfile.targetAudience}` : ""}

VOICE GUIDELINES:
${Object.entries(voice).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

EXPANSION RULES:
- Keep the core message intact
- Add context and depth
- Use professional LinkedIn tone
- Add a personal perspective or story element
- Include a call-to-action or question at the end
- Target 1200-1500 characters
- Use line breaks for readability
- Add 2-3 relevant hashtags at the end

Write only the LinkedIn post, no explanations.`
}
```

### 28.3 UI Component for Repurposing

```typescript
// components/content/repurpose-button.tsx

interface RepurposeButtonProps {
  contentId: string
  hasLinkedIn: boolean
  hasTwitter: boolean
  onRepurpose: (platform: "linkedin" | "twitter", content: string) => void
}

// Shows "Convert to Twitter" if has LinkedIn but no Twitter
// Shows "Convert to LinkedIn" if has Twitter but no LinkedIn
```

---

## 29. Phase 3 Trend Analysis

### 29.1 Trend Analysis API

```typescript
// POST /api/generate/trends
// Request Body:
{
  count?: number  // Number of trends to generate (default: 5)
}

// Response:
{
  success: true,
  trends: Array<{
    topic: string
    relevance: string       // Why it's relevant to the user
    contentAngle: string    // How to approach this topic
    hashtags: string[]      // Suggested hashtags
    urgency: "high" | "medium" | "low"  // Time sensitivity
  }>
}
```

### 29.2 Trend Analysis Prompt

```typescript
// app/api/generate/trends/route.ts

function buildTrendAnalysisPrompt(
  userProfile: UserProfile,
  pillars: Pillar[],
  count: number = 5
): string {
  const pillarNames = pillars.map(p => p.name).join(", ")

  return `You are a trend analyst for social media content creators.

USER PROFILE:
- Profession: ${userProfile.profession}
- Industry: ${userProfile.industry}
- Experience: ${userProfile.experienceYears} years
- Target Audience: ${userProfile.targetAudience}
- Content Goals: ${userProfile.goals}
${userProfile.companyName ? `- Company: ${userProfile.companyName}` : ""}
${userProfile.productName ? `- Product: ${userProfile.productName}` : ""}

CONTENT THEMES: ${pillarNames}

TASK:
Identify ${count} current trends or timely topics that would resonate with this user's audience. Consider:
- Recent industry developments
- Seasonal or cyclical patterns
- Emerging technologies or practices
- Current debates or discussions
- Upcoming events or milestones

For each trend, provide:
1. Topic: A specific, actionable content topic (not just a broad trend)
2. Relevance: Why this matters to the user's specific audience
3. Content Angle: A unique perspective the user could take
4. Hashtags: 2-3 relevant hashtags
5. Urgency: high (post within days), medium (within 2 weeks), low (anytime)

Return as JSON array:
[
  {
    "topic": "Topic title here",
    "relevance": "Why this matters to your audience",
    "contentAngle": "Suggested approach",
    "hashtags": ["#tag1", "#tag2"],
    "urgency": "high"
  }
]

Only return the JSON array, no other text.`
}
```

### 29.3 Trend Card Component

```typescript
// components/trends/trend-card.tsx

interface TrendCardProps {
  trend: {
    topic: string
    relevance: string
    contentAngle: string
    hashtags: string[]
    urgency: "high" | "medium" | "low"
  }
  onAddAsTopic: (topic: string, hook: string) => void
}

// Displays trend with urgency badge
// "Add as Topic" button creates content item
```

---

## 30. Phase 3 Voice Learning

### 30.1 Voice Sample Storage

```typescript
// Extended Config_Voice sheet columns:
// User_ID | Key | Value

// New keys:
// - voice_samples: JSON array of sample posts
// - voice_analysis: JSON object with extracted patterns
// - voice_learning_enabled: "true" | "false"

interface VoiceSample {
  id: string
  content: string
  platform: "linkedin" | "twitter"
  addedAt: string
}

interface VoiceAnalysis {
  sentenceLength: "short" | "medium" | "long"
  vocabularyLevel: "simple" | "moderate" | "complex"
  tonePatterns: string[]
  structuralPatterns: string[]
  emojiUsage: "none" | "minimal" | "moderate" | "heavy"
  hashtagStyle: string
  uniquePhrases: string[]
  analyzedAt: string
}
```

### 30.2 Voice Analysis API

```typescript
// POST /api/voice/analyze
// Request Body:
{
  samples: VoiceSample[]
}

// Response:
{
  success: true,
  analysis: VoiceAnalysis
}
```

### 30.3 Voice Analysis Prompt

```typescript
// app/api/voice/analyze/route.ts

function buildVoiceAnalysisPrompt(samples: VoiceSample[]): string {
  const sampleText = samples
    .map((s, i) => `Sample ${i + 1} (${s.platform}):\n${s.content}`)
    .join("\n\n---\n\n")

  return `Analyze these writing samples to extract the author's unique voice and style.

WRITING SAMPLES:
${sampleText}

ANALYZE AND EXTRACT:
1. Sentence Length: Do they write short, punchy sentences or longer, complex ones?
2. Vocabulary Level: Simple, moderate, or complex vocabulary?
3. Tone Patterns: What emotions/attitudes come through? (e.g., optimistic, analytical, witty)
4. Structural Patterns: How do they structure content? (e.g., lists, stories, questions)
5. Emoji Usage: None, minimal, moderate, or heavy?
6. Hashtag Style: Do they use hashtags? How many? At end or inline?
7. Unique Phrases: Any recurring phrases or expressions?

Return as JSON:
{
  "sentenceLength": "short" | "medium" | "long",
  "vocabularyLevel": "simple" | "moderate" | "complex",
  "tonePatterns": ["pattern1", "pattern2"],
  "structuralPatterns": ["pattern1", "pattern2"],
  "emojiUsage": "none" | "minimal" | "moderate" | "heavy",
  "hashtagStyle": "description of their hashtag usage",
  "uniquePhrases": ["phrase1", "phrase2"],
  "writingGuidelines": "A 2-3 sentence summary of how to write like this person"
}

Only return the JSON, no other text.`
}
```

### 30.4 Enhanced Content Generation with Voice Learning

```typescript
// When generating content, include voice analysis in prompt:

function buildContentPromptWithVoiceLearning(
  basePrompt: string,
  voiceAnalysis: VoiceAnalysis | null
): string {
  if (!voiceAnalysis) return basePrompt

  const voiceLearningSection = `
LEARNED VOICE PATTERNS (from author's past posts):
- Sentence length: ${voiceAnalysis.sentenceLength}
- Vocabulary: ${voiceAnalysis.vocabularyLevel}
- Tone: ${voiceAnalysis.tonePatterns.join(", ")}
- Structure: ${voiceAnalysis.structuralPatterns.join(", ")}
- Emoji usage: ${voiceAnalysis.emojiUsage}
- Unique phrases to incorporate: ${voiceAnalysis.uniquePhrases.slice(0, 3).join(", ")}

IMPORTANT: Mimic the author's authentic voice based on these patterns.
`

  return basePrompt + "\n" + voiceLearningSection
}
```

---

## 31. Phase 3 Engagement Metrics

### 31.1 Analytics Data Model

```typescript
// New sheet: Config_Analytics
// Columns: ID | User_ID | Content_ID | Platform | Impressions | Likes | Comments | Shares | Clicks | Fetched_At

interface ContentAnalytics {
  id: string
  userId: string
  contentId: string
  platform: "linkedin" | "twitter"
  impressions: number
  likes: number
  comments: number
  shares: number
  clicks: number
  fetchedAt: string
}

// Aggregated metrics for dashboard
interface AnalyticsSummary {
  totalImpressions: number
  totalEngagement: number  // likes + comments + shares
  engagementRate: number   // (engagement / impressions) * 100
  postCount: number
  avgEngagementPerPost: number
  topPerformingTheme: string
  bestPostingTime: string
  platformBreakdown: {
    linkedin: { posts: number, engagement: number }
    twitter: { posts: number, engagement: number }
  }
  themeBreakdown: Array<{
    theme: string
    posts: number
    avgEngagement: number
  }>
}
```

### 31.2 Analytics API

```typescript
// GET /api/analytics
// Response: AnalyticsSummary

// GET /api/analytics/content/:contentId
// Response: ContentAnalytics

// POST /api/analytics/sync
// Fetches latest analytics from Typefully (if available)
// Falls back to mock data
// Response: { success: true, updated: number }
```

### 31.3 Mock Data Generator (for when Typefully API unavailable)

```typescript
// lib/analytics-mock.ts

function generateMockAnalytics(
  content: ContentItem[],
  userId: string
): ContentAnalytics[] {
  return content
    .filter(c => c.status === "published")
    .map(c => ({
      id: generateId(),
      userId,
      contentId: c.id,
      platform: c.liTypefullyId ? "linkedin" : "twitter",
      impressions: randomBetween(500, 5000),
      likes: randomBetween(10, 200),
      comments: randomBetween(2, 50),
      shares: randomBetween(1, 30),
      clicks: randomBetween(5, 100),
      fetchedAt: new Date().toISOString(),
    }))
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}
```

### 31.4 Analytics Dashboard Component

```typescript
// app/analytics/page.tsx

// Dashboard sections:
// 1. Overview Cards (impressions, engagement rate, posts)
// 2. Theme Performance Chart (bar chart by pillar)
// 3. Platform Comparison (LinkedIn vs Twitter)
// 4. Top Performing Posts (table)
// 5. Best Times Heat Map (optional, future)
```

---

## 32. Phase 3 User Context Blob (Expanded)

### 32.1 Context Blob Sheet Schema

```typescript
// Sheet: Config_UserContext
// Columns: User_ID | Context_JSON | Updated_At

// The Context_JSON field stores a stringified UserContextBlob
```

### 32.2 Context Blob Service

```typescript
// lib/context-blob.ts

export async function getUserContextBlob(
  userId: string
): Promise<UserContextBlob | null> {
  const stored = await sheetsClient.getUserContext(userId)
  if (!stored) return null
  return JSON.parse(stored.contextJson)
}

export async function rebuildUserContextBlob(
  userId: string
): Promise<UserContextBlob> {
  // Fetch all user data in parallel
  const [profile, pillars, themeContexts, voice, schedule] = await Promise.all([
    sheetsClient.getUserProfile(userId),
    sheetsClient.getPillars(userId),
    sheetsClient.getThemeContexts(userId),
    sheetsClient.getVoice(userId),
    sheetsClient.getSchedule(userId),
  ])

  // Get voice analysis if available
  const voiceAnalysis = voice.find(v => v.key === "voice_analysis")
  const voiceSamples = voice.find(v => v.key === "voice_samples")

  const contextBlob: UserContextBlob = {
    profile: {
      profession: profile?.profession || "",
      industry: profile?.industry || "",
      experienceYears: profile?.experienceYears || 0,
      companyName: profile?.companyName || "",
      productName: profile?.productName || "",
      productDescription: profile?.productDescription || "",
      targetAudience: profile?.targetAudience || "",
      bio: profile?.bio || "",
      goals: profile?.goals || "",
    },
    themes: pillars.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      context: themeContexts
        .filter(tc => tc.themeId === p.id)
        .map(tc => ({ question: tc.question, answer: tc.answer })),
    })),
    voice: {
      tone: voice.find(v => v.key === "tone")?.value || "professional",
      style: voice.find(v => v.key === "style")?.value || "conversational",
      vocabulary: voice.find(v => v.key === "vocabulary")?.value || "",
      avoid: voice.find(v => v.key === "avoid")?.value || "",
      analysis: voiceAnalysis ? JSON.parse(voiceAnalysis.value) : null,
      sampleCount: voiceSamples ? JSON.parse(voiceSamples.value).length : 0,
    },
    schedule: schedule.reduce((acc, s) => {
      acc[s.day] = s.pillarId
      return acc
    }, {} as Record<string, string>),
    updatedAt: new Date().toISOString(),
  }

  // Save to sheet
  await sheetsClient.saveUserContext(userId, JSON.stringify(contextBlob))

  return contextBlob
}

// Trigger rebuild after changes
export async function invalidateUserContext(userId: string): Promise<void> {
  await sheetsClient.deleteUserContext(userId)
}
```

### 32.3 Optimized Content Generation

```typescript
// app/api/generate/topics/route.ts (optimized version)

export async function POST(request: NextRequest) {
  const sessionData = await getCurrentUser()
  if (!sessionData?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const userId = sessionData.user.userId

  // Try to get pre-built context blob (1 API call)
  let contextBlob = await getUserContextBlob(userId)

  // If not available, build it (6+ API calls, but caches for next time)
  if (!contextBlob) {
    contextBlob = await rebuildUserContextBlob(userId)
  }

  // Build prompt using context blob
  const prompt = buildTopicPromptFromBlob(contextBlob, pillarId, count, date)

  // Generate with Claude
  const topics = await claudeClient.generateTopics(prompt)

  return NextResponse.json({ topics })
}
```

---

## 33. Phase 3 New API Routes Summary

| Route | Method | Description |
|-------|--------|-------------|
| `/api/generate/repurpose` | POST | Convert content between platforms |
| `/api/generate/trends` | POST | Generate industry trend topics |
| `/api/voice/samples` | GET, POST, DELETE | Manage voice samples |
| `/api/voice/analyze` | POST | Analyze samples and extract voice |
| `/api/analytics` | GET | Get analytics summary |
| `/api/analytics/content/:id` | GET | Get content-specific analytics |
| `/api/analytics/sync` | POST | Sync analytics from Typefully |
| `/api/context` | GET | Get user context blob |
| `/api/context/rebuild` | POST | Force rebuild context blob |

---

## 34. Phase 4: LLM Guardrails Implementation

### 34.1 AI Usage Table Schema

```sql
-- supabase/migrations/xxx_ai_usage.sql

CREATE TABLE ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,           -- 'generate/topics', 'generate/content', etc.
  model TEXT NOT NULL,              -- 'claude-sonnet-4-20250514'
  tokens_input INTEGER NOT NULL,
  tokens_output INTEGER NOT NULL,
  cost_usd DECIMAL(10,6) NOT NULL,
  request_metadata JSONB,           -- Optional: prompt hash, content_id, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_usage_user_id ON ai_usage(user_id);
CREATE INDEX idx_ai_usage_created_at ON ai_usage(created_at);
CREATE INDEX idx_ai_usage_user_date ON ai_usage(user_id, created_at);

CREATE TABLE ai_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  window_start TIMESTAMPTZ NOT NULL,
  call_count INTEGER DEFAULT 1,
  UNIQUE(user_id, window_start)
);
```

### 34.2 Rate Limiting Implementation

```typescript
// lib/ai-rate-limit.ts

const RATE_LIMITS = {
  free: { maxCallsPerMinute: 5, maxCallsPerDay: 50, maxTokensPerMonth: 50000 },
  pro: { maxCallsPerMinute: 20, maxCallsPerDay: 500, maxTokensPerMonth: 500000 },
  admin: { maxCallsPerMinute: 1000, maxCallsPerDay: 10000, maxTokensPerMonth: 10000000 },
}

export async function checkAIRateLimit(userId: string, userRole: string = "free"): Promise<{
  allowed: boolean
  reason?: string
  remaining?: number
}> {
  const limits = RATE_LIMITS[userRole] || RATE_LIMITS.free

  // Check per-minute, per-day, and monthly token quotas
  // Return { allowed: false, reason: "..." } if any limit exceeded
  // Return { allowed: true, remaining: X } if within limits
}
```

### 34.3 Usage Tracking Implementation

```typescript
// lib/ai-usage.ts

const PRICING = {
  "claude-sonnet-4-20250514": {
    input: 3.0 / 1_000_000,   // $3 per 1M input tokens
    output: 15.0 / 1_000_000, // $15 per 1M output tokens
  },
}

export async function trackAIUsage(usage: {
  userId: string
  endpoint: string
  model: string
  tokensInput: number
  tokensOutput: number
}): Promise<void> {
  const cost = (usage.tokensInput * pricing.input) + (usage.tokensOutput * pricing.output)
  await supabaseAdmin.from("ai_usage").insert({ ...usage, cost_usd: cost })
}
```

### 34.4 Guardrails Higher-Order Function

```typescript
// lib/ai-guardrails.ts

export function withAIGuardrails(endpoint: string, handler: AIRouteHandler) {
  return async (request: NextRequest): Promise<NextResponse> => {
    // 1. Authentication check
    // 2. Rate limit check → return 429 if exceeded
    // 3. Execute handler
    // 4. Track usage from response.usage
    // 5. Return response
  }
}
```

### 34.5 Prompt Injection Protection

```typescript
// lib/ai-sanitize.ts

const INJECTION_PATTERNS = [
  /ignore (all |previous )?instructions/i,
  /disregard (all |previous )?instructions/i,
  /you are now/i,
  /act as/i,
  /system prompt/i,
]

export function sanitizeUserInput(input: string): { sanitized: string; flagged: boolean }
```

### 34.6 Routes Requiring Guardrails

| Route | Priority |
|-------|----------|
| `/api/generate/topics` | P0 |
| `/api/generate/content` | P0 |
| `/api/generate/template` | P0 |
| `/api/generate/repurpose` | P0 |
| `/api/generate/trends` | P0 |
| `/api/voice/analyze` | P0 |
| `/api/pillars/review` | P1 |

---

## 35. Phase 4: AI Personalization Implementation

### 35.1 AI Persona Analysis API

**Endpoint:** `POST /api/onboarding/persona/analyze`

**Purpose:** Replace keyword-matching `recommendPersona()` with true AI analysis.

**Request:**
```typescript
interface PersonaAnalysisRequest {
  profile: {
    profession: string
    industry: string
    experience: string
    goals: string
    bio?: string
  }
}
```

**Response:**
```typescript
interface PersonaAnalysisResponse {
  recommendedPersona: "builder" | "thought-leader" | "career-professional" | "personal-brand"
  confidence: number  // 0-1
  reasoning: string
  alternativePersonas: Array<{
    id: string
    confidence: number
  }>
}
```

**Prompt Template:**
```typescript
const PERSONA_ANALYSIS_PROMPT = `
Analyze this user profile and recommend the best persona for their social media presence.

USER PROFILE:
- Profession: {profession}
- Industry: {industry}
- Experience: {experience}
- Goals: {goals}
- Bio: {bio}

AVAILABLE PERSONAS:
1. "builder" - For founders, indie hackers, people building products in public
2. "thought-leader" - For executives, consultants, experts establishing authority
3. "career-professional" - For employees, job seekers, career-focused individuals
4. "personal-brand" - For professionals (developers, data scientists, designers) building their personal brand through expertise sharing (PRIMARY)

Respond in JSON format:
{
  "recommendedPersona": "<persona-id>",
  "confidence": <0-1>,
  "reasoning": "<1-2 sentence explanation>",
  "alternativePersonas": [{ "id": "<persona-id>", "confidence": <0-1> }]
}
`
```

**Implementation:**
```typescript
// lib/ai-personalization.ts

import Anthropic from "@anthropic-ai/sdk"
import { withAIGuardrails } from "./ai-guardrails"

const anthropic = new Anthropic()

export async function analyzeUserProfile(
  userId: string,
  profile: UserProfile
): Promise<PersonaAnalysisResponse> {
  return withAIGuardrails(userId, "persona/analyze", async () => {
    const prompt = PERSONA_ANALYSIS_PROMPT
      .replace("{profession}", profile.profession || "Not specified")
      .replace("{industry}", profile.industry || "Not specified")
      .replace("{experience}", profile.experience || "Not specified")
      .replace("{goals}", profile.goals || "Not specified")
      .replace("{bio}", profile.bio || "Not provided")

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }]
    })

    const text = response.content[0].type === "text"
      ? response.content[0].text
      : ""

    return JSON.parse(text)
  })
}
```

### 35.2 AI Pillar Generation API

**Endpoint:** `POST /api/onboarding/pillars/generate`

**Purpose:** Generate profession-specific pillars instead of generic templates.

**Request:**
```typescript
interface PillarGenerationRequest {
  profile: {
    profession: string
    industry: string
    experience: string
    goals: string
  }
  persona: "builder" | "thought-leader" | "career-professional" | "personal-brand"
  count?: number  // default: 5
}
```

**Response:**
```typescript
interface GeneratedPillar {
  name: string
  description: string
  exampleTopics: string[]
  platform: "linkedin" | "twitter" | "both"
}

interface PillarGenerationResponse {
  pillars: GeneratedPillar[]
  reasoning: string
}
```

**Prompt Template:**
```typescript
const PILLAR_GENERATION_PROMPT = `
Generate {count} content pillars for a {profession} in the {industry} industry.

USER CONTEXT:
- Profession: {profession}
- Industry: {industry}
- Experience: {experience}
- Goals: {goals}
- Persona: {persona}

Each pillar should be:
1. Specific to their profession and industry
2. Aligned with their goals
3. Suitable for {persona} content style

Respond in JSON format:
{
  "pillars": [
    {
      "name": "<pillar name, max 30 chars>",
      "description": "<1-2 sentence description>",
      "exampleTopics": ["<topic 1>", "<topic 2>", "<topic 3>"],
      "platform": "linkedin" | "twitter" | "both"
    }
  ],
  "reasoning": "<1-2 sentences explaining the pillar strategy>"
}

Generate exactly {count} pillars.
`
```

**Implementation:**
```typescript
// lib/ai-personalization.ts

export async function generatePersonalizedPillars(
  userId: string,
  request: PillarGenerationRequest
): Promise<PillarGenerationResponse> {
  return withAIGuardrails(userId, "pillars/generate", async () => {
    const { profile, persona, count = 5 } = request

    const prompt = PILLAR_GENERATION_PROMPT
      .replace(/{count}/g, count.toString())
      .replace("{profession}", profile.profession)
      .replace("{industry}", profile.industry)
      .replace("{experience}", profile.experience)
      .replace("{goals}", profile.goals)
      .replace(/{persona}/g, persona)

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }]
    })

    const text = response.content[0].type === "text"
      ? response.content[0].text
      : ""

    return JSON.parse(text)
  })
}
```

### 35.3 Voice Suggestion API

**Endpoint:** `POST /api/voice/suggest`

**Purpose:** Suggest voice guidelines based on persona and profile.

**Request:**
```typescript
interface VoiceSuggestionRequest {
  profile: {
    profession: string
    industry: string
  }
  persona: string
  samples?: string[]  // existing writing samples
}
```

**Response:**
```typescript
interface VoiceSuggestionResponse {
  suggestedVoice: {
    tone: string
    vocabulary: string[]
    guidelines: string[]
    avoidList: string[]
  }
  reasoning: string
}
```

### 35.4 API Route Implementation

**File:** `app/api/onboarding/persona/analyze/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { analyzeUserProfile } from "@/lib/ai-personalization"

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { profile } = await request.json()

    if (!profile?.profession) {
      return NextResponse.json(
        { error: "Profession is required" },
        { status: 400 }
      )
    }

    const result = await analyzeUserProfile(session.user.userId, profile)

    return NextResponse.json(result)
  } catch (error) {
    console.error("Persona analysis error:", error)

    // Fallback to rule-based recommendation
    return NextResponse.json({
      recommendedPersona: "builder",
      confidence: 0.5,
      reasoning: "Fallback recommendation due to AI unavailability",
      alternativePersonas: [
        { id: "thought-leader", confidence: 0.3 },
        { id: "career-professional", confidence: 0.2 }
      ]
    })
  }
}
```

### 35.5 Onboarding UI Integration

**File:** `app/onboarding/persona/page.tsx` (modifications)

```typescript
// Add AI recommendation state
const [aiRecommendation, setAiRecommendation] = useState<PersonaAnalysisResponse | null>(null)
const [isAnalyzing, setIsAnalyzing] = useState(false)

// Fetch AI recommendation on mount
useEffect(() => {
  if (userProfile) {
    fetchAIRecommendation()
  }
}, [userProfile])

async function fetchAIRecommendation() {
  setIsAnalyzing(true)
  try {
    const response = await fetch("/api/onboarding/persona/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: userProfile })
    })
    const data = await response.json()
    setAiRecommendation(data)
  } catch (error) {
    console.error("AI recommendation failed:", error)
  } finally {
    setIsAnalyzing(false)
  }
}

// In render, show AI recommendation badge
{aiRecommendation && persona.id === aiRecommendation.recommendedPersona && (
  <Badge variant="secondary">
    AI Recommended ({Math.round(aiRecommendation.confidence * 100)}% match)
  </Badge>
)}
```

---

## 36. Phase 4: LLM Test Implementation Patterns

### 36.1 Test Directory Structure

```
__tests__/
├── llm/                              # LLM-specific tests
│   ├── topics.test.ts                # Topic generation tests
│   ├── content.test.ts               # Content generation tests
│   ├── template.test.ts              # Template generation tests
│   ├── repurpose.test.ts             # Repurpose tests
│   ├── trends.test.ts                # Trend analysis tests
│   ├── voice-analyze.test.ts         # Voice analysis tests
│   ├── pillars-review.test.ts        # Pillar review tests
│   ├── guardrails.test.ts            # Rate limiting & cost tests
│   └── personalization.test.ts       # AI personalization tests
├── helpers/
│   ├── claude-mock.ts                # Claude API mock utilities
│   ├── quality-validators.ts         # Output quality validators
│   └── fixtures.ts                   # Test data fixtures
```

### 36.2 Claude Mock Utilities

**File:** `__tests__/helpers/claude-mock.ts`

```typescript
import Anthropic from "@anthropic-ai/sdk"

export interface MockUsage {
  input_tokens: number
  output_tokens: number
}

/**
 * Create a mock Claude API response
 */
export function createMockClaudeResponse(
  text: string,
  usage: MockUsage = { input_tokens: 500, output_tokens: 300 }
): Anthropic.Message {
  return {
    id: `msg_mock_${Date.now()}`,
    type: "message",
    role: "assistant",
    content: [{ type: "text", text }],
    model: "claude-sonnet-4-20250514",
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: {
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
    },
  }
}

/**
 * Create mock response for topic generation
 */
export function createTopicsResponse(
  topics: Array<{ topic: string; hook: string; day: number }>
): Anthropic.Message {
  return createMockClaudeResponse(
    JSON.stringify(topics),
    { input_tokens: 800, output_tokens: 600 }
  )
}

/**
 * Create mock response for content generation
 */
export function createContentResponse(content: {
  linkedInDraft: string
  twitterDraft: string | string[]
  imagePrompt: string
}): Anthropic.Message {
  return createMockClaudeResponse(
    JSON.stringify(content),
    { input_tokens: 1200, output_tokens: 800 }
  )
}

/**
 * Create mock response for persona analysis
 */
export function createPersonaAnalysisResponse(
  persona: "builder" | "thought-leader" | "career-professional",
  confidence: number = 0.85
): Anthropic.Message {
  return createMockClaudeResponse(
    JSON.stringify({
      recommendedPersona: persona,
      confidence,
      reasoning: "Based on profile analysis",
      alternativePersonas: []
    }),
    { input_tokens: 400, output_tokens: 200 }
  )
}

/**
 * Create mock rate limit error
 */
export function createRateLimitError(): Error {
  const error = new Error("Rate limit exceeded")
  error.name = "APIError"
  ;(error as any).status = 429
  return error
}

/**
 * Create mock timeout error
 */
export function createTimeoutError(): Error {
  const error = new Error("Request timeout")
  error.name = "TimeoutError"
  return error
}

/**
 * Create mock invalid JSON response
 */
export function createInvalidJSONResponse(): Anthropic.Message {
  return createMockClaudeResponse(
    "This is not valid JSON {broken syntax",
    { input_tokens: 500, output_tokens: 50 }
  )
}

/**
 * Mock quality levels for regression testing
 */
export function createQualityMock(
  quality: "high" | "medium" | "low"
): Anthropic.Message {
  const templates = {
    high: {
      topic: "5 Advanced ML Techniques for Production Systems in 2026",
      hook: "After deploying 50+ ML models across Fortune 500 companies, here are the patterns that actually work in production environments...",
    },
    medium: {
      topic: "ML Tips for Developers",
      hook: "Some useful tips about machine learning that developers should know.",
    },
    low: {
      topic: "ML",
      hook: "tips",
    },
  }
  return createTopicsResponse([{ ...templates[quality], day: 1 }])
}
```

### 36.3 Quality Validators

**File:** `__tests__/helpers/quality-validators.ts`

```typescript
export interface QualityScore {
  score: number     // 0-100
  passed: boolean   // score >= threshold
  details: Record<string, boolean | number>
}

const GENERIC_PHRASES = [
  "5 tips",
  "the ultimate guide",
  "you won't believe",
  "game changer",
  "mind blowing",
  "everything you need to know",
]

/**
 * Validate topic generation output quality
 */
export function validateTopicQuality(topic: {
  topic: string
  hook: string
  day: number
}): QualityScore {
  const checks = {
    hasRequiredFields: !!(topic.topic && topic.hook && topic.day !== undefined),
    topicLength: topic.topic?.length <= 100,
    hookLength: topic.hook?.length >= 20 && topic.hook?.length <= 200,
    notGeneric: !GENERIC_PHRASES.some(phrase =>
      topic.topic?.toLowerCase().includes(phrase.toLowerCase())
    ),
    hasActionableHook: topic.hook?.length >= 20,
    validDay: typeof topic.day === "number" && topic.day >= 1 && topic.day <= 7,
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

/**
 * Validate LinkedIn post quality
 */
export function validateLinkedInPost(post: string): QualityScore {
  const checks = {
    lengthMin: post.length >= 1200,
    lengthMax: post.length <= 1500,
    hasHashtags: /#\w+/.test(post),
    hashtags3to5: (post.match(/#\w+/g) || []).length >= 3 &&
                  (post.match(/#\w+/g) || []).length <= 5,
    hasCTA: /\?|comment|share|thoughts|agree|disagree/i.test(post),
    noBrokenMarkdown: !/\[.*\]\(\)/.test(post),
    noPlaceholders: !/\{[^}]+\}/.test(post),
    hasStructure: /\n\n/.test(post),  // Has paragraph breaks
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

/**
 * Validate Twitter post/thread quality
 */
export function validateTwitterPost(
  post: string | string[]
): QualityScore {
  const tweets = Array.isArray(post) ? post : [post]

  const checks = {
    allUnder280: tweets.every(t => t.length <= 280),
    notEmpty: tweets.every(t => t.length > 0),
    noOrphanedThreads: tweets.length === 1 || tweets.length >= 2,
    hasContent: tweets.join("").length >= 50,
    threadNumbered: tweets.length <= 1 ||
                    tweets.every((t, i) => t.includes(`(${i + 1}/`)),
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

/**
 * Validate persona analysis response
 */
export function validatePersonaAnalysis(response: {
  recommendedPersona: string
  confidence: number
  reasoning: string
}): QualityScore {
  const validPersonas = ["builder", "thought-leader", "career-professional"]

  const checks = {
    validPersona: validPersonas.includes(response.recommendedPersona),
    confidenceInRange: response.confidence >= 0 && response.confidence <= 1,
    hasReasoning: response.reasoning?.length >= 10,
    reasonableConfidence: response.confidence >= 0.5,  // Not too uncertain
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

/**
 * Validate pillar generation response
 */
export function validateGeneratedPillars(pillars: Array<{
  name: string
  description: string
  exampleTopics: string[]
}>): QualityScore {
  const checks = {
    hasCorrectCount: pillars.length >= 3 && pillars.length <= 7,
    allHaveNames: pillars.every(p => p.name?.length >= 3 && p.name?.length <= 30),
    allHaveDescriptions: pillars.every(p => p.description?.length >= 20),
    allHaveExamples: pillars.every(p => p.exampleTopics?.length >= 2),
    noDuplicateNames: new Set(pillars.map(p => p.name)).size === pillars.length,
    notGeneric: pillars.every(p =>
      !["content", "updates", "news", "thoughts"].includes(p.name?.toLowerCase())
    ),
  }

  const passed = Object.values(checks).filter(Boolean).length
  const total = Object.keys(checks).length
  const score = Math.round((passed / total) * 100)

  return {
    score,
    passed: score >= 80,
    details: checks,
  }
}

/**
 * Calculate aggregate quality score for multiple items
 */
export function calculateAggregateQuality(
  scores: QualityScore[]
): QualityScore {
  const avgScore = scores.reduce((sum, s) => sum + s.score, 0) / scores.length
  const passRate = scores.filter(s => s.passed).length / scores.length

  return {
    score: Math.round(avgScore),
    passed: passRate >= 0.8,
    details: {
      itemCount: scores.length,
      passRate,
      avgScore,
    },
  }
}
```

### 36.4 Test Fixtures

**File:** `__tests__/helpers/fixtures.ts`

```typescript
// Mock user profiles for testing
export const mockUserProfiles = {
  dataScientist: {
    userId: "user-ds-001",
    name: "Alex Chen",
    profession: "Senior Data Scientist",
    industry: "AI/ML",
    experience: "8 years",
    goals: "Establish thought leadership in ML engineering",
    bio: "Building ML systems at scale. Previously at Google, now at a startup.",
  },
  founder: {
    userId: "user-founder-001",
    name: "Sam Builder",
    profession: "Founder & CEO",
    industry: "SaaS",
    experience: "5 years",
    goals: "Build in public and connect with other founders",
    bio: "Building my second SaaS. First one acquired.",
  },
  cyberSecurity: {
    userId: "user-cyber-001",
    name: "Jordan Security",
    profession: "CISO",
    industry: "Financial Services",
    experience: "15 years",
    goals: "Share security insights for finance sector",
    bio: "Chief Information Security Officer at a major bank.",
  },
  minimal: {
    userId: "user-minimal-001",
    name: "Test User",
    profession: "",
    industry: "",
    experience: "",
    goals: "",
    bio: "",
  },
}

// Mock pillars for testing
export const mockPillars = {
  mlInsights: {
    id: "pillar-ml-001",
    name: "ML Model Insights",
    description: "Deep dives into ML architecture decisions",
    userId: mockUserProfiles.dataScientist.userId,
  },
  buildInPublic: {
    id: "pillar-bip-001",
    name: "Build in Public",
    description: "Sharing the journey of building a product",
    userId: mockUserProfiles.founder.userId,
  },
}

// Mock content for testing
export const mockContent = {
  linkedInPost: `The biggest mistake I see ML teams make?

Optimizing for the wrong metric.

Here's what I learned after shipping 50+ models to production:

1. Start with the business metric, not the ML metric
2. Agree on success criteria BEFORE training begins
3. A/B test everything - offline metrics lie
4. Monitor for data drift from day one
5. Build rollback mechanisms into your pipeline

The best model isn't the one with highest accuracy.
It's the one that moves the business needle.

What metrics do you optimize for?

#MachineLearning #MLOps #DataScience`,

  twitterThread: [
    "(1/5) The biggest mistake ML teams make? Optimizing for the wrong metric. Here's what I learned after shipping 50+ models to production...",
    "(2/5) Start with the business metric, not the ML metric. Agree on success criteria BEFORE training begins.",
    "(3/5) A/B test everything - offline metrics lie. Monitor for data drift from day one.",
    "(4/5) Build rollback mechanisms into your pipeline. The best model isn't the one with highest accuracy.",
    "(5/5) It's the one that moves the business needle. What metrics do you optimize for? #MachineLearning"
  ],

  singleTweet: "The best ML model isn't the one with highest accuracy—it's the one that moves the business needle. What metrics do you optimize for? #MachineLearning",
}

// Mock API responses
export const mockAPIResponses = {
  topicsSuccess: [
    { topic: "5 ML Metrics That Actually Matter", hook: "After shipping 50+ models...", day: 1 },
    { topic: "Why Your Model Works Offline But Fails Online", hook: "The production gap is real...", day: 2 },
    { topic: "Data Drift Detection Strategies", hook: "Your model degrading? Here's why...", day: 3 },
  ],
  personaSuccess: {
    recommendedPersona: "thought-leader",
    confidence: 0.87,
    reasoning: "Profile indicates senior technical role with leadership aspirations",
    alternativePersonas: [{ id: "builder", confidence: 0.65 }],
  },
  pillarsSuccess: {
    pillars: [
      {
        name: "ML Model Insights",
        description: "Deep dives into ML architecture decisions and trade-offs",
        exampleTopics: ["Why we chose transformers", "Scaling challenges in production"],
        platform: "both",
      },
      {
        name: "Data Storytelling",
        description: "Making complex data analyses accessible",
        exampleTopics: ["Visualizing model performance", "Explaining predictions to stakeholders"],
        platform: "linkedin",
      },
    ],
    reasoning: "Pillars focused on technical leadership and communication",
  },
}
```

### 36.5 Example Test File

**File:** `__tests__/llm/topics.test.ts`

```typescript
import { POST } from "@/app/api/generate/topics/route"
import {
  createTopicsResponse,
  createRateLimitError,
  createInvalidJSONResponse
} from "../helpers/claude-mock"
import { validateTopicQuality, calculateAggregateQuality } from "../helpers/quality-validators"
import { mockUserProfiles, mockPillars, mockAPIResponses } from "../helpers/fixtures"

// Mock dependencies
jest.mock("@/lib/session", () => ({
  getCurrentUser: jest.fn()
}))

jest.mock("@anthropic-ai/sdk", () => ({
  default: jest.fn()
}))

jest.mock("@/lib/supabase-db", () => ({
  supabaseDb: {
    getPillar: jest.fn(),
    getUserProfile: jest.fn(),
    getVoice: jest.fn(),
  }
}))

const { getCurrentUser } = require("@/lib/session")
const { supabaseDb } = require("@/lib/supabase-db")
const Anthropic = require("@anthropic-ai/sdk").default

describe("Topic Generation API", () => {
  beforeEach(() => {
    jest.clearAllMocks()

    // Default mocks
    getCurrentUser.mockResolvedValue({
      user: mockUserProfiles.dataScientist,
      session: { sessionId: "test-session" }
    })

    supabaseDb.getPillar.mockResolvedValue(mockPillars.mlInsights)
    supabaseDb.getUserProfile.mockResolvedValue(mockUserProfiles.dataScientist)
    supabaseDb.getVoice.mockResolvedValue({ tone: "professional" })
  })

  describe("Output Structure", () => {
    it("should return valid JSON array", async () => {
      Anthropic.mockImplementation(() => ({
        messages: {
          create: jest.fn().mockResolvedValue(
            createTopicsResponse(mockAPIResponses.topicsSuccess)
          )
        }
      }))

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 3,
          topicsPerDay: 1,
          pillarId: mockPillars.mlInsights.id,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(Array.isArray(data.topics)).toBe(true)
    })

    it("each topic should have required fields", async () => {
      Anthropic.mockImplementation(() => ({
        messages: {
          create: jest.fn().mockResolvedValue(
            createTopicsResponse(mockAPIResponses.topicsSuccess)
          )
        }
      }))

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 3,
          topicsPerDay: 1,
          pillarId: mockPillars.mlInsights.id,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      data.topics.forEach((topic: any) => {
        expect(topic).toHaveProperty("topic")
        expect(topic).toHaveProperty("hook")
        expect(topic).toHaveProperty("day")
        expect(typeof topic.topic).toBe("string")
        expect(typeof topic.hook).toBe("string")
        expect(typeof topic.day).toBe("number")
      })
    })
  })

  describe("Output Quality", () => {
    it("topics should meet quality threshold", async () => {
      Anthropic.mockImplementation(() => ({
        messages: {
          create: jest.fn().mockResolvedValue(
            createTopicsResponse(mockAPIResponses.topicsSuccess)
          )
        }
      }))

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 3,
          topicsPerDay: 1,
          pillarId: mockPillars.mlInsights.id,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      const qualityScores = data.topics.map(validateTopicQuality)
      const aggregate = calculateAggregateQuality(qualityScores)

      expect(aggregate.score).toBeGreaterThanOrEqual(80)
      expect(aggregate.passed).toBe(true)
    })
  })

  describe("Error Handling", () => {
    it("should return 401 when not authenticated", async () => {
      getCurrentUser.mockResolvedValue(null)

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 7,
          topicsPerDay: 3,
          pillarId: mockPillars.mlInsights.id,
        }),
      })

      const response = await POST(request)

      expect(response.status).toBe(401)
    })

    it("should handle rate limit gracefully", async () => {
      Anthropic.mockImplementation(() => ({
        messages: {
          create: jest.fn().mockRejectedValue(createRateLimitError())
        }
      }))

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 7,
          topicsPerDay: 3,
          pillarId: mockPillars.mlInsights.id,
        }),
      })

      const response = await POST(request)

      expect(response.status).toBe(429)
    })

    it("should handle invalid JSON response", async () => {
      Anthropic.mockImplementation(() => ({
        messages: {
          create: jest.fn().mockResolvedValue(createInvalidJSONResponse())
        }
      }))

      const request = new Request("http://localhost/api/generate/topics", {
        method: "POST",
        body: JSON.stringify({
          days: 7,
          topicsPerDay: 3,
          pillarId: mockPillars.mlInsights.id,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBeDefined()
    })
  })
})
```

### 36.6 Guardrail Tests

**File:** `__tests__/llm/guardrails.test.ts`

```typescript
import { checkAIRateLimit, trackAIUsage } from "@/lib/ai-usage"
import { withAIGuardrails } from "@/lib/ai-guardrails"

jest.mock("@/lib/supabase-db")

const { supabaseDb } = require("@/lib/supabase-db")

describe("AI Guardrails", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe("Rate Limiting", () => {
    it("should allow calls under daily limit", async () => {
      supabaseDb.getAIUsageToday.mockResolvedValue({ calls: 5, tokens: 2500 })

      const result = await checkAIRateLimit("user-001", 50)

      expect(result.allowed).toBe(true)
      expect(result.remaining).toBe(45)
    })

    it("should block calls at daily limit", async () => {
      supabaseDb.getAIUsageToday.mockResolvedValue({ calls: 50, tokens: 25000 })

      const result = await checkAIRateLimit("user-001", 50)

      expect(result.allowed).toBe(false)
      expect(result.remaining).toBe(0)
    })

    it("should return reset time when blocked", async () => {
      supabaseDb.getAIUsageToday.mockResolvedValue({ calls: 50, tokens: 25000 })

      const result = await checkAIRateLimit("user-001", 50)

      expect(result.resetsAt).toBeDefined()
      expect(new Date(result.resetsAt).getTime()).toBeGreaterThan(Date.now())
    })
  })

  describe("Usage Tracking", () => {
    it("should track token usage after successful call", async () => {
      supabaseDb.trackAIUsage.mockResolvedValue(true)

      await trackAIUsage("user-001", "generate/topics", 1500, 0.03)

      expect(supabaseDb.trackAIUsage).toHaveBeenCalledWith(
        "user-001",
        "generate/topics",
        1500,
        0.03
      )
    })

    it("should calculate cost correctly", async () => {
      // Input: 1000 tokens @ $3/1M = $0.003
      // Output: 500 tokens @ $15/1M = $0.0075
      // Total: $0.0105

      const inputTokens = 1000
      const outputTokens = 500
      const expectedCost = (inputTokens * 3 + outputTokens * 15) / 1_000_000

      expect(expectedCost).toBeCloseTo(0.0105, 4)
    })
  })

  describe("withAIGuardrails HOF", () => {
    it("should execute function when under rate limit", async () => {
      supabaseDb.getAIUsageToday.mockResolvedValue({ calls: 5, tokens: 2500 })
      supabaseDb.trackAIUsage.mockResolvedValue(true)

      const mockFn = jest.fn().mockResolvedValue({ result: "success" })

      const result = await withAIGuardrails("user-001", "generate/topics", mockFn)

      expect(mockFn).toHaveBeenCalled()
      expect(result).toEqual({ result: "success" })
    })

    it("should throw when rate limit exceeded", async () => {
      supabaseDb.getAIUsageToday.mockResolvedValue({ calls: 50, tokens: 25000 })

      const mockFn = jest.fn()

      await expect(
        withAIGuardrails("user-001", "generate/topics", mockFn)
      ).rejects.toThrow("Rate limit exceeded")

      expect(mockFn).not.toHaveBeenCalled()
    })
  })
})
```

---

## 37. Phase 4: Priya (Personal Brand Builder) E2E Implementation

This section provides implementation specifications specific to the Priya persona end-to-end flow in Phase 4.

### 37.1 Personal-Brand Persona Code Specifications

**File:** `lib/onboarding.ts`

```typescript
// Add to PersonaType union
export type PersonaType = "builder" | "thought-leader" | "career-professional" | "personal-brand"

// Add to PERSONA_DEFINITIONS
export const PERSONA_DEFINITIONS: Record<PersonaType, PersonaDefinition> = {
  // ... existing personas ...

  "personal-brand": {
    id: "personal-brand",
    name: "Personal Brand Builder",
    description: "Build your professional identity through expertise sharing",
    icon: "UserCircle",
    primaryPlatform: "linkedin",
    secondaryPlatform: "twitter",
    defaultThemes: [
      // These are OVERRIDDEN by AI-generated pillars in Phase 4
      "Expertise & Skills",
      "Career Journey",
      "Industry Insights",
      "Personal Stories",
      "How-To Guides"
    ],
    contentFocus: "Position yourself as an expert in your field",
    targetAudience: "Peers, potential employers, professional network",
    suggestedFrequency: { linkedin: 3, twitter: 4 },
    keywords: [
      "developer", "engineer", "data scientist", "designer",
      "analyst", "consultant", "specialist", "professional",
      "personal brand", "visibility", "career growth", "expertise"
    ]
  }
}

// Add to DEFAULT_VOICE_CONFIGS
export const DEFAULT_VOICE_CONFIGS: Record<PersonaType, VoiceConfig> = {
  // ... existing configs ...

  "personal-brand": {
    tone: "Professional yet approachable, confident but humble",
    vocabulary: ["insights", "learnings", "experience", "practical"],
    emojiUsage: "minimal",
    hashtagStyle: "2-3 relevant professional hashtags",
    callToAction: "subtle, focused on engagement",
    guidelines: [
      "Share real experiences and lessons learned",
      "Be specific about your expertise areas",
      "Balance professional and personal content",
      "Engage authentically with your network",
      "Show your thought process, not just outcomes"
    ]
  }
}
```

### 37.2 Priya AI Pillar Generation Example

**Input Profile (Priya - Data Scientist):**
```json
{
  "profession": "Data Scientist",
  "industry": "Tech",
  "experience": "Senior (5+ years)",
  "goals": "Build thought leadership, attract speaking opportunities"
}
```

**AI-Generated Pillars (Expected Output):**
```json
{
  "pillars": [
    {
      "name": "ML in Production",
      "description": "Real-world challenges of deploying machine learning models at scale",
      "exampleTopics": [
        "MLOps best practices I learned the hard way",
        "Why 90% of ML models never make it to production",
        "Data drift: The silent killer of production ML"
      ],
      "platform": "linkedin"
    },
    {
      "name": "Data Career Growth",
      "description": "Career advice and growth strategies for data professionals",
      "exampleTopics": [
        "From IC to lead: My transition story",
        "Skills that matter beyond coding",
        "How I negotiate data science salaries"
      ],
      "platform": "both"
    },
    {
      "name": "Technical Deep Dives",
      "description": "Accessible explanations of complex data science concepts",
      "exampleTopics": [
        "Explaining transformers to my manager",
        "Feature stores: Why you probably need one",
        "The real cost of technical debt in ML"
      ],
      "platform": "twitter"
    },
    {
      "name": "Industry Trends",
      "description": "Commentary on AI/ML trends and their practical implications",
      "exampleTopics": [
        "What LLMs mean for data scientists",
        "The skills gap in responsible AI",
        "Hot take: AutoML won't replace us"
      ],
      "platform": "linkedin"
    },
    {
      "name": "Behind the Scenes",
      "description": "Day-to-day life and authentic stories from the field",
      "exampleTopics": [
        "What my actual day looks like",
        "The project that taught me humility",
        "Failed experiments and what they taught me"
      ],
      "platform": "both"
    }
  ],
  "reasoning": "Pillars designed to establish Priya as a thought leader in data science, balancing technical depth with accessible insights. Focus on LinkedIn for professional content, Twitter for quick technical threads."
}
```

### 37.3 Priya Content Generation Prompts

**Enhanced Topic Generation Prompt (Phase 4):**
```typescript
const PRIYA_TOPIC_PROMPT = `
You are generating content topics for a ${profession} building their personal brand.

USER CONTEXT:
- Profession: ${profile.profession}
- Industry: ${profile.industry}
- Experience Level: ${profile.experience}
- Goals: ${profile.goals}
- Selected Pillar: ${pillar.name}
- Pillar Description: ${pillar.description}
- Platform: ${platform}

VOICE GUIDELINES:
${voice.guidelines.join("\n")}

Generate ${count} topic ideas that:
1. Are SPECIFIC to their profession (e.g., "MLOps tips" not "tech tips")
2. Show their expertise level appropriately
3. Align with their pillar and goals
4. Use language natural for ${platform}

Format as JSON array:
[
  {
    "topic": "<compelling topic title>",
    "hook": "<attention-grabbing first line>",
    "keyPoints": ["<point 1>", "<point 2>", "<point 3>"]
  }
]
`
```

**Enhanced Content Generation Prompt (Phase 4):**
```typescript
const PRIYA_CONTENT_PROMPT = `
Write a ${platform} post for a ${profession} on this topic: ${topic}

USER VOICE:
- Tone: ${voice.tone}
- Vocabulary: ${voice.vocabulary.join(", ")}
- Emoji Usage: ${voice.emojiUsage}
- Hashtag Style: ${voice.hashtagStyle}

CONTENT REQUIREMENTS:
- Hook: Start with an attention-grabbing first line
- Body: Share specific insights from their experience level (${experience})
- CTA: ${voice.callToAction}
- Length: ${platform === 'linkedin' ? '150-250 words' : '< 280 characters'}

Respond with just the post content, no explanations.
`
```

### 37.4 Test Account Specifications

**Primary Test Account:**
| Field | Value |
|-------|-------|
| Email | `personalbrand@test.com` |
| Password | _set via `E2E_PASSWORD` env var_ |
| Persona | `personal-brand` |
| Profession | Data Scientist |
| Industry | Tech |
| Experience | Senior (5+ years) |
| Goals | Build thought leadership |

**E2E Test Scenario:**
```typescript
// e2e/priya-e2e.spec.ts

test.describe("Priya E2E Flow", () => {
  test("complete personal brand setup with AI", async ({ page }) => {
    // 1. Register as Priya
    await page.goto("/register")
    await page.fill('[name="email"]', "personalbrand@test.com")
    await page.fill('[name="password"]', process.env.E2E_PASSWORD || "")
    await page.click('button[type="submit"]')

    // 2. Complete profile
    await page.fill('[name="profession"]', "Data Scientist")
    await page.fill('[name="industry"]', "Tech")
    await page.selectOption('[name="experience"]', "Senior (5+ years)")
    await page.fill('[name="goals"]', "Build thought leadership")
    await page.click('button:has-text("Continue")')

    // 3. Verify AI recommends personal-brand
    await expect(page.locator('[data-persona="personal-brand"]')).toHaveAttribute(
      'data-recommended', 'true'
    )
    await page.click('[data-persona="personal-brand"]')

    // 4. Verify AI generates profession-specific pillars
    await expect(page.locator('.pillar-card')).toContainText("ML")

    // 5. Generate topics and verify relevance
    await page.click('button:has-text("Generate Topics")')
    await expect(page.locator('.topic-card').first()).toContainText(/data|ML|model/i)

    // 6. Generate content and verify voice
    await page.click('.topic-card:first-child')
    await page.click('button:has-text("Generate Content")')
    const content = await page.locator('.content-preview').textContent()
    expect(content).toMatch(/insights|learned|experience/i)
  })
})
```

### 37.5 Basic AI Rate Limiting (Phase 4 Minimal)

For Phase 4 Priya E2E, implement simplified rate limiting:

**File:** `lib/ai-rate-limit.ts` (Minimal Version)

```typescript
// Simple in-memory rate limiting for Phase 4
// Full database-backed version in Phase 5

const userCallCounts = new Map<string, { count: number; resetAt: number }>()

const DAILY_LIMIT = 50  // calls per day per user
const RESET_INTERVAL = 24 * 60 * 60 * 1000  // 24 hours

export function checkRateLimit(userId: string): {
  allowed: boolean
  remaining: number
  resetsAt: Date
} {
  const now = Date.now()
  const userState = userCallCounts.get(userId)

  // Reset if past reset time or new user
  if (!userState || now > userState.resetAt) {
    userCallCounts.set(userId, { count: 1, resetAt: now + RESET_INTERVAL })
    return { allowed: true, remaining: DAILY_LIMIT - 1, resetsAt: new Date(now + RESET_INTERVAL) }
  }

  // Check limit
  if (userState.count >= DAILY_LIMIT) {
    return { allowed: false, remaining: 0, resetsAt: new Date(userState.resetAt) }
  }

  // Increment and allow
  userState.count++
  return {
    allowed: true,
    remaining: DAILY_LIMIT - userState.count,
    resetsAt: new Date(userState.resetAt)
  }
}

export function withRateLimit<T>(
  userId: string,
  fn: () => Promise<T>
): Promise<T> {
  const check = checkRateLimit(userId)
  if (!check.allowed) {
    throw new Error(`Rate limit exceeded. Resets at ${check.resetsAt.toISOString()}`)
  }
  return fn()
}
```

### 37.6 Priya-Specific Validation Criteria

**Topic Generation Quality:**
- Topics must include profession-specific keywords
- At least 3/5 topics should reference Data Science/ML concepts
- Hook must be attention-grabbing (< 15 words)

**Content Generation Quality:**
- Content matches platform length requirements
- Voice tone matches configuration
- Includes relevant hashtags for platform
- No generic placeholder content

**Pillar Generation Quality:**
- Pillars are specific to Data Science/ML
- Example topics are actionable, not vague
- Platform recommendations align with content type

---

## 38. Multi-Agent Implementation (Phase 4A/B/C)

### 38.1 Overview

This section details the implementation of the Hybrid Multi-Agent Architecture using LangGraph.js for orchestration and direct Anthropic SDK for AI calls.

**Key Files to Create:**
- `lib/agents/state.ts` - Zod schema for agent state
- `lib/agents/orchestrator.ts` - LangGraph StateGraph
- `lib/agents/profile-agent.ts` - User analysis
- `lib/agents/strategy-agent.ts` - Content planning
- `lib/agents/creator-agent.ts` - Content generation
- `lib/agents/optimizer-agent.ts` - Algorithm scoring
- `lib/agents/voice-agent.ts` - Voice learning
- `lib/templates/linkedin-templates.ts` - 10 templates
- `lib/templates/twitter-templates.ts` - 10 templates

### 38.2 Dependencies

```bash
npm install @langchain/langgraph @langchain/core
```

### 38.3 State Schema

See [STRATEGIC_DECISIONS_2026-02-09.md](./STRATEGIC_DECISIONS_2026-02-09.md) for full schema.

Key state properties:
- `profile` - User professional details
- `persona` - AI-detected persona with confidence
- `voiceSignature` - Learned voice patterns
- `pillars` - AI-generated content themes
- `content` - Generated LinkedIn/Twitter drafts
- `scores` - Algorithm compliance scores (0-100)
- `currentStep` - Workflow position
- `metadata` - Token usage, agents invoked

### 38.4 Agent Implementations

Each agent follows this pattern:

```typescript
export async function agentName(state: ContentState): Promise<Partial<ContentState>> {
  // 1. Extract needed state
  const { profile, persona } = state;

  // 2. Call Claude API directly (not via LangChain)
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }]
  });

  // 3. Parse response
  const result = JSON.parse(response.content[0].text);

  // 4. Return state update
  return {
    newField: result.value,
    currentStep: "next_step",
    metadata: {
      ...state.metadata,
      agentsInvoked: [...state.metadata?.agentsInvoked, "agent-name"],
      tokensUsed: state.metadata?.tokensUsed + response.usage.total_tokens,
    }
  };
}
```

### 38.5 LangGraph Orchestrator Pattern

```typescript
const workflow = new StateGraph(ContentAnnotation)
  .addNode("analyze_profile", profileAgent)
  .addNode("learn_voice", voiceAgent)
  .addNode("generate_pillars", strategyAgent)
  .addNode("create_content", creatorAgent)
  .addNode("optimize_content", optimizerAgent)

  .addEdge("__start__", "analyze_profile")
  .addEdge("analyze_profile", "learn_voice")
  .addEdge("learn_voice", "generate_pillars")
  .addConditionalEdges("generate_pillars", (state) =>
    state.topic ? "create_content" : END
  )
  .addEdge("create_content", "optimize_content")
  .addEdge("optimize_content", END);

export const contentOrchestrator = workflow.compile();
```

### 38.6 API Endpoints

| Endpoint | Method | Agent(s) | Purpose |
|----------|--------|----------|---------|
| `/api/agents/analyze-persona` | POST | Profile | Detect persona from profile |
| `/api/agents/generate-pillars` | POST | Strategy | Generate profession-specific pillars |
| `/api/agents/generate-content` | POST | All 5 | Full content pipeline |
| `/api/agents/score-content` | POST | Optimizer | Check algorithm compliance |
| `/api/agents/learn-voice` | POST | Voice | Analyze writing patterns |

### 38.7 Algorithm Scoring

The Optimizer Agent scores content 0-100 based on:

**LinkedIn (2026 factors):**
- Hook strength (first line effectiveness)
- Engagement potential (comment likelihood)
- Format compliance (length, structure)
- Penalty detection (links, hashtags, weak hooks)

**X/Twitter (2026 factors):**
- Retweet potential
- Reply potential
- Bookmark worthiness
- Premium vs non-Premium considerations

### 38.8 Template System

Templates are stored in `lib/templates/` with this structure:

```typescript
interface Template {
  id: string;
  name: string;
  avgEngagement: string;
  structure: string;
  example: string;
  platforms: ("linkedin" | "twitter")[];
}
```

10 LinkedIn templates + 10 Twitter templates provided.

### 38.9 Testing Strategy

**Unit Tests (per agent):**
- Mock Anthropic SDK
- Test state transformations
- Verify token tracking

**Integration Tests (orchestrator):**
- Full pipeline execution
- Error handling
- Checkpoint resume

**E2E Tests (API endpoints):**
- Authentication
- Rate limiting
- Response format

---

## 39. Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | Jan 2026 | System | Initial LLD for MVP |
| 2.0 | Jan 2026 | System | Phase 2: Auth, personas, theme context, AI prompts, user isolation |
| 3.0 | Jan 2026 | System | Phase 3: Content repurposing, trend analysis, voice learning, engagement metrics, context blob |
| 3.1 | Jan 2026 | System | Phase 4: LLM Guardrails - rate limiting, usage tracking, cost monitoring |
| 3.2 | Jan 2026 | System | Phase 4: AI Personalization - persona analysis, pillar generation APIs |
| 3.3 | Jan 2026 | System | Phase 4: LLM Test Implementation - mocks, validators, test patterns |
| 3.4 | Jan 2026 | System | Phase 4: Priya E2E - personal-brand persona, enhanced prompts, E2E specs, basic rate limiting |
| 3.5 | Feb 2026 | System | Phase 4A/B/C: Multi-Agent Implementation - LangGraph orchestrator, 5 agents, templates, API endpoints |

---

*This document provides detailed implementation specifications. For architectural overview, refer to the High-Level Design (HLD) document.*
