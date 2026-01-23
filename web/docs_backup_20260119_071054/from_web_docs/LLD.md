# ContentOS - Low-Level Design (LLD)

**Version:** 2.0
**Last Updated:** January 2026
**Status:** Phase 2 (Multi-User & Persona-Based)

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

export type UserRole = "user" | "admin"

export interface User {
  id: string              // UUID v4
  email: string           // Unique email address
  passwordHash: string    // bcrypt hashed password
  name: string            // Display name
  role: UserRole          // User role (user/admin)
  persona: string | null  // Selected persona ID
  onboardingStep: string  // Current onboarding step
  createdAt: string       // ISO 8601 timestamp
  updatedAt: string       // ISO 8601 timestamp
}

// Google Sheets Column Mapping (Sheet: "Config_Users")
// A: id
// B: email
// C: passwordHash
// D: name
// E: role
// F: persona
// G: onboardingStep
// H: createdAt
// I: updatedAt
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

## 27. Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | Jan 2026 | System | Initial LLD for MVP |
| 2.0 | Jan 2026 | System | Phase 2: Auth, personas, theme context, AI prompts, user isolation |

---

*This document provides detailed implementation specifications. For architectural overview, refer to the High-Level Design (HLD) document.*
