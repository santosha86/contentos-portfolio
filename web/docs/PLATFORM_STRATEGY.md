# Platform Strategy - LinkedIn vs X/Twitter

> **Purpose:** Document the platform-specific content strategy that enables users to optimize their content for their primary platform.

**Last Updated:** 2026-02-19
**Task ID:** P5-PLAT-00

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Platform Comparison](#platform-comparison)
3. [User Flow](#user-flow)
4. [Technical Implementation](#technical-implementation)
5. [Database Changes](#database-changes)
6. [API Changes](#api-changes)
7. [UI Components](#ui-components)

---

## Executive Summary

LinkedIn and X/Twitter are fundamentally different platforms with different algorithms, audiences, and content formats. ContentOS should optimize content generation for the user's primary platform rather than treating both platforms equally.

### Key Insight

- **LinkedIn users** post 3-5 times per week with long-form, professional content
- **X/Twitter users** post 3-5 times per day with punchy, conversational threads

A one-size-fits-all approach results in suboptimal content for both platforms.

---

## Platform Comparison

| Aspect | LinkedIn | X/Twitter |
|--------|----------|-----------|
| **Audience** | B2B professionals, recruiters, executives | Builders, tech community, general public |
| **Tone** | Professional, authoritative, insightful | Casual, punchy, conversational |
| **Format** | Long-form posts, carousels, articles | Threads, single tweets, memes |
| **Ideal Length** | 1,200-1,500 characters | 280 characters (threads: 3-7 tweets) |
| **Posting Cadence** | 3-5 posts/week | 3-5 posts/day |
| **Best Times** | Tue-Thu 8-10am, 12pm | Morning + Evening peaks |
| **Hashtags** | 3-5 at end of post | 0-2 inline or none |
| **Engagement** | Comments, shares | Replies, retweets, quotes |
| **Algorithm** | Favors comments, dwell time | Favors replies, engagement velocity |

### Content Pillars by Platform

#### LinkedIn-Optimized Pillars
1. **Thought Leadership** - Industry insights and trends
2. **Career Wisdom** - Professional advice and lessons
3. **Case Studies** - Success stories with data
4. **Behind the Scenes** - Company culture, team wins
5. **Opinion Pieces** - Hot takes with professional framing

#### X/Twitter-Optimized Pillars
1. **Build in Public** - Product updates, metrics, learnings
2. **Technical Deep Dives** - Code snippets, architecture decisions
3. **Hot Takes** - Industry opinions, controversial views
4. **Community** - Replies, quote tweets, engagement
5. **Personal Stories** - Founder journey, failures, wins

---

## User Flow

### 1. Onboarding - Platform Selection

```
Step 1: Profile Collection
  └── [Existing fields: name, profession, industry, etc.]

Step 2: Platform Selection (NEW)
  ├── "Which platforms do you want to post on?"
  │   ├── ☑ LinkedIn (B2B, thought leadership, professional networking)
  │   │     Strategy: 3-5 posts/week, professional tone
  │   │
  │   └── ☑ X/Twitter (Builders, tech community, casual engagement)
  │         Strategy: 3-5 posts/day, conversational tone
  │
  └── Users can select ONE or BOTH platforms
      Each selected platform gets its own full strategy

Step 3: Persona Selection
  └── [Informed by platform selection]

Step 4: Theme Selection
  └── [AI recommends platform-optimized pillars for EACH selected platform]

Step 5: Schedule Setup
  └── [Separate schedule per platform if both selected]
```

**Key Insight:** Users who select BOTH platforms get:
- Separate content strategies for each
- Different posting cadences (LinkedIn: weekly, Twitter: daily)
- Platform-optimized content generation
- Separate calendar views

### 2. Content Generation Flow

```
User clicks "Generate Content"
        │
        ▼
┌─────────────────────────┐
│ Check user's primary    │
│ platform from profile   │
└───────────┬─────────────┘
            │
    ┌───────┴───────┐
    ▼               ▼
[LinkedIn]      [X/Twitter]
    │               │
    ▼               ▼
Long-form       Thread-first
generation      generation
(1200-1500      (3-7 tweets,
characters)     punchy hooks)
    │               │
    └───────┬───────┘
            ▼
┌─────────────────────────┐
│ Optional: Generate for  │
│ secondary platform      │
└─────────────────────────┘
```

### 3. Calendar View

```
┌─────────────────────────────────────────┐
│  Content Calendar                       │
│  [LinkedIn ▼] [X/Twitter] [All]        │  <- Platform filter tabs
├─────────────────────────────────────────┤
│  Mon    Tue    Wed    Thu    Fri       │
│  ┌──┐   ┌──┐   ┌──┐   ┌──┐   ┌──┐     │
│  │LI│   │LI│   │LI│   │LI│   │LI│     │  <- LinkedIn: 5 posts/week
│  └──┘   └──┘   └──┘   └──┘   └──┘     │
│  ┌──┐   ┌──┐   ┌──┐   ┌──┐   ┌──┐     │
│  │X │   │X │   │X │   │X │   │X │     │  <- X: multiple/day
│  │X │   │X │   │X │   │X │   │X │     │
│  │X │   │X │   │X │   │X │   │X │     │
│  └──┘   └──┘   └──┘   └──┘   └──┘     │
└─────────────────────────────────────────┘
```

---

## Technical Implementation

### Phase 1: Platform Selection in Onboarding

**Files to modify:**
- `app/(onboarding)/onboarding/profile/page.tsx` - Add platform selection
- `lib/auth.ts` - Already has `platformPrimary` field
- `app/api/onboarding/profile/route.ts` - Save platform preference

### Phase 2: Platform-Specific Pillars

**Files to modify:**
- `lib/agents/strategy-agent.ts` - Platform-aware pillar generation
- `lib/persona-config.ts` - Platform-specific persona defaults

### Phase 3: Separate Schedules

**Database changes:**
- Add `platform` column to `schedule` table
- Separate schedule templates per platform

### Phase 4: Platform-Specific Content Generation

**Files to modify:**
- `lib/agents/creator-agent.ts` - Platform-aware content generation
- `app/api/generate/content/route.ts` - Platform parameter

### Phase 5: Calendar Platform Filter

**Files to modify:**
- `components/content-calendar.tsx` - Add platform filter tabs
- `app/api/content/route.ts` - Filter by platform

---

## Database Changes

### Existing Fields (Already in place)

```sql
-- user_profiles table
platform_primary VARCHAR(20) DEFAULT 'linkedin',  -- 'linkedin' | 'twitter'
platform_secondary VARCHAR(20) DEFAULT NULL       -- 'linkedin' | 'twitter' | null
```

### New Fields Required

```sql
-- schedule table - add platform column
ALTER TABLE schedule
ADD COLUMN platform VARCHAR(20) DEFAULT 'linkedin';

-- content_calendar table - ensure platform tracking
-- (li_draft and x_draft already exist, so content is platform-aware)
```

### Schedule Templates

```sql
-- LinkedIn default schedule (3-5 posts/week)
INSERT INTO schedule (user_id, day_of_week, pillar_id, platform) VALUES
  (?, 'monday', ?, 'linkedin'),
  (?, 'tuesday', ?, 'linkedin'),
  (?, 'wednesday', ?, 'linkedin'),
  (?, 'thursday', ?, 'linkedin'),
  (?, 'friday', ?, 'linkedin');

-- X/Twitter default schedule (3 posts/day)
INSERT INTO schedule (user_id, day_of_week, pillar_id, platform, slot_number) VALUES
  (?, 'monday', ?, 'twitter', 1),
  (?, 'monday', ?, 'twitter', 2),
  (?, 'monday', ?, 'twitter', 3),
  -- ... repeat for each day
```

---

## API Changes

### GET /api/schedule

Add optional `platform` query parameter:
```typescript
GET /api/schedule?platform=linkedin
GET /api/schedule?platform=twitter
GET /api/schedule  // Returns all
```

### POST /api/generate/content

Add optional `platform` parameter:
```typescript
POST /api/generate/content
{
  "pillarId": "...",
  "platform": "linkedin"  // Optional, defaults to user's primary
}
```

### GET /api/content

Add optional `platform` filter:
```typescript
GET /api/content?platform=linkedin
GET /api/content?platform=twitter
GET /api/content  // Returns all
```

---

## UI Components

### PlatformSelector Component

```tsx
interface PlatformSelectorProps {
  value: 'linkedin' | 'twitter'
  onChange: (platform: 'linkedin' | 'twitter') => void
}

function PlatformSelector({ value, onChange }: PlatformSelectorProps) {
  return (
    <RadioGroup value={value} onValueChange={onChange}>
      <div className="flex gap-4">
        <RadioGroupItem value="linkedin" id="linkedin">
          <LinkedInIcon />
          <Label>LinkedIn</Label>
          <span className="text-muted-foreground text-sm">
            B2B, thought leadership, professional networking
          </span>
        </RadioGroupItem>
        <RadioGroupItem value="twitter" id="twitter">
          <TwitterIcon />
          <Label>X/Twitter</Label>
          <span className="text-muted-foreground text-sm">
            Builders, tech community, casual engagement
          </span>
        </RadioGroupItem>
      </div>
    </RadioGroup>
  )
}
```

### PlatformFilterTabs Component

```tsx
function PlatformFilterTabs({ selected, onSelect }) {
  return (
    <Tabs value={selected} onValueChange={onSelect}>
      <TabsList>
        <TabsTrigger value="all">All</TabsTrigger>
        <TabsTrigger value="linkedin">
          <LinkedInIcon className="w-4 h-4 mr-1" />
          LinkedIn
        </TabsTrigger>
        <TabsTrigger value="twitter">
          <TwitterIcon className="w-4 h-4 mr-1" />
          X/Twitter
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
```

---

## Implementation Order

| Priority | Task ID | Description | Effort |
|----------|---------|-------------|--------|
| 1 | P5-PLAT-01 | Platform Selection in Onboarding | 2h |
| 2 | P5-PLAT-02 | Platform-Specific Pillars | 3h |
| 3 | P5-PLAT-03 | Separate Posting Schedules | 4h |
| 4 | P5-PLAT-04 | Platform-Specific Content Generation | 3h |
| 5 | P5-PLAT-05 | Content Calendar Platform Filter | 2h |
| 6 | P5-PLAT-06 | HLD Update | 1h |
| 7 | P5-PLAT-07 | LLD Update | 1h |

**Total Estimated Effort:** ~16 hours

---

## Success Metrics

1. **User Activation:** Users complete onboarding with platform selection
2. **Content Quality:** Platform-appropriate content generated
3. **Posting Frequency:** LinkedIn users post 3-5/week, X users post 3-5/day
4. **User Satisfaction:** Positive feedback on content relevance

---

## References

- [LinkedIn Algorithm Guide](https://www.linkedin.com/help/linkedin/answer/a1334169)
- [X/Twitter Best Practices](https://help.twitter.com/en/using-twitter/how-to-tweet)
- PRD Section: Persona-Based Content Strategy
- HLD Section 27: Multi-Agent Architecture
