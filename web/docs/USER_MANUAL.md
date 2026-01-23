# ContentOS - User Manual

> **Version:** 1.1 (MVP)
> **Last Updated:** January 17, 2026
> **Status:** Work in Progress

---

## Table of Contents

1. [Overview](#1-overview)
2. [Getting Started](#2-getting-started)
3. [Core Workflows](#3-core-workflows)
4. [Page-by-Page Guide](#4-page-by-page-guide)
5. [Test Results & Reports](#5-test-results--reports)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Overview

ContentOS is a social media content automation platform that helps you:
- Generate topic ideas using AI (Claude)
- Create LinkedIn and Twitter/X content
- Schedule posts via Typefully
- Manage your content calendar

### Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | Next.js 14, React, Tailwind CSS |
| Backend | Next.js API Routes |
| AI | Claude API (Anthropic) |
| Data Storage | Google Sheets API |
| Publishing | Typefully API |
| Testing | Jest (Unit), Playwright (E2E) |

---

## 2. Getting Started

### Prerequisites

1. Node.js 18+ installed
2. Google Cloud Service Account with Sheets API enabled
3. Claude API key from Anthropic
4. Typefully API key

### Installation

```bash
cd sm_automation/web
npm install
```

### Environment Setup

Create a `.env.local` file:

```env
GOOGLE_CREDENTIALS_FILE=credentials.json
GOOGLE_SHEET_ID=your_sheet_id
CLAUDE_API_KEY=sk-ant-...
TYPEFULLY_API_KEY=your_typefully_key
```

### Running the Application

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## 3. Core Workflows

### 3.1 Complete Content Creation Flow

```
┌─────────────────────────────────────────────────────────────────┐
│  STEP 1: Generate Topics                                        │
│  Page: /topics                                                  │
│  Action: Click "Generate Week"                                  │
│  Result: 21 topic ideas (3 per day × 7 days)                   │
│  Status: idea                                                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  STEP 2: Select Topics                                          │
│  Page: /topics                                                  │
│  Action: Click "Select" on ONE topic per day                   │
│  Result: Selected topics ready for content generation          │
│  Status: idea → selected                                        │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  STEP 3: Generate Content                                       │
│  Page: /content (filter: "Selected")                           │
│  Action: Click "Generate Content" for each topic               │
│  Result: LinkedIn + Twitter drafts created                     │
│  Status: selected → draft                                       │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  STEP 4: Review & Approve                                       │
│  Page: /content (filter: "Draft")                              │
│  Action: Review drafts, edit if needed, click "Mark Ready"     │
│  Result: Content approved for publishing                       │
│  Status: draft → ready                                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  STEP 5: Schedule to Typefully                                  │
│  Page: /content (filter: "Ready")                              │
│  Action: Click "Schedule" → Choose LinkedIn or Twitter         │
│  Result: Draft created in Typefully                            │
│  Status: ready → scheduled                                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  STEP 6: View in Calendar                                       │
│  Page: /calendar                                                │
│  Action: Browse calendar or list view                          │
│  Result: See all scheduled content                             │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 Status Flow

```
idea → selected → draft → ready → scheduled → published
```

| Status | Meaning | Next Action |
|--------|---------|-------------|
| `idea` | AI-generated topic suggestion | Select or skip |
| `selected` | User chose this topic | Generate content |
| `draft` | AI-generated LinkedIn + Twitter content | Review & approve |
| `ready` | User approved the content | Schedule to Typefully |
| `scheduled` | Posted to Typefully queue | Set publish time in Typefully |
| `published` | Live on social media | Done |

### 3.3 Auto-Continue Logic (Generate Week)

The system intelligently continues from where you left off:

```
┌─────────────────────────────────────────────────────────────────┐
│  First click: No existing content                               │
│  → Generates topics for TODAY + next 6 days                    │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Second click: Content exists through Jan 22                   │
│  → Generates topics for Jan 23 - Jan 29                        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Third click: Content exists through Jan 29                    │
│  → Generates topics for Jan 30 - Feb 5                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Page-by-Page Guide

### 4.1 Dashboard (`/`)

**Purpose:** Overview of your content pipeline

**Features:**
- Stats cards showing content counts by status
- Quick actions to generate topics
- Recent content preview

---

### 4.2 Topics (`/topics`)

**Purpose:** Generate and select topic ideas

**Features:**
- **Generate Week** button - Creates 21 topic ideas (3 per day × 7 days)
- **Tab-style filters** - Active, Selected, Archived (with count badges)
- **Auto-navigation** - Clicking a filter navigates to the week/month with matching content
- **View modes** - List view (week navigation) and Calendar view (month navigation)
- **Calendar view** - Monthly grid (1 month back, 3 months ahead)
- **Theme filter** - Filter by pillar/theme (calendar view only)
- **Day Detail Modal** - Click any date to see full-screen management view
- Topics grouped by date with:
  - Topic title
  - Hook line
  - Why this works (AI reasoning)
  - Select/Reject buttons

**Actions:**
| Action | Result |
|--------|--------|
| Click "Generate Week" | Generates topics for next 7 days (max 3 weeks ahead) |
| Click "Select" | Marks topic as selected (status: idea → selected) |
| Click "X" | Removes topic from view |
| Click filter tab | Auto-navigates to show matching content |
| Click date (calendar) | Opens Day Detail Modal with all topics for that date |
| "Select All" (modal) | Selects all idea-status topics for that day |

**3-Week Limit:** Topics can only be generated up to 21 days ahead.

---

### 4.3 Content (`/content`)

**Purpose:** Manage content drafts and publishing

**Features:**
- **Tab-style filters** - Active, Draft, Ready, Scheduled, Published, Archived (with count badges)
- **Auto-navigation** - Clicking a filter navigates to the week/month with matching content
- **View modes** - List view (week navigation) and Calendar view (month navigation)
- **Calendar view** - Monthly grid (1 month back, 3 months ahead)
- **Channel filter** - Filter by LinkedIn, Twitter, Both, or None (calendar view)
- **Day Detail Modal** - Click any date to see full-screen management view with:
  - Stats bar showing status counts
  - Bulk actions: Generate All, Mark All Ready
  - LinkedIn and Twitter content side-by-side (or single channel based on filter)
- Content cards showing:
  - Topic and date
  - LinkedIn preview
  - Twitter preview
  - Status badge

**Actions by Status:**

| Status | Available Actions |
|--------|-------------------|
| `selected` | Generate Content |
| `draft` | Edit, Mark Ready, Delete |
| `ready` | Edit, Schedule (LinkedIn/Twitter), Delete |
| `scheduled` | View details, Delete |

**Channel Filter Behavior:**
- **All Channels** (default) - Shows both LinkedIn and Twitter columns
- **LinkedIn** - Shows only LinkedIn column (full width)
- **Twitter/X** - Shows only Twitter column (full width)
- **Both Platforms** - Shows items with content for both channels
- **No Content Yet** - Shows items awaiting content generation

**3-Week Limit:** Content can only be generated for topics within 21 days.

---

### 4.4 Calendar (`/calendar`)

**Purpose:** Visual content schedule overview

**Features:**
- **Tab-style filters** - Active, Draft, Ready, Scheduled, Published, Archived (with count badges)
- **Auto-navigation** - Clicking a filter navigates to the month with matching content
- **Channel filter** - Filter by LinkedIn, Twitter, Both, or None
- **Day Detail Modal** - Click any date to see full-screen management view with:
  - Stats bar showing status counts
  - Bulk actions: Generate All, Mark All Ready
  - LinkedIn and Twitter content (respects channel filter)
  - Edit, Schedule, Delete actions
- Monthly calendar navigation (1 month back, 3 months ahead)
- List view toggle for chronological view

**Views:**
- **Calendar View** - Monthly grid with content items, status badges, and click-to-manage
- **List View** - Chronological list of content for the month

**Channel Filter Behavior:**
- **All Channels** (default) - Shows both LinkedIn and Twitter columns in Day Modal
- **LinkedIn** - Shows only LinkedIn column (full width)
- **Twitter/X** - Shows only Twitter column (full width)

---

### 4.5 Templates (`/templates`)

**Purpose:** Generate content using predefined templates

**Features:**
- Platform tabs (LinkedIn/Twitter)
- Theme selection dropdown
- Angle selection dropdown
- Context input field
- Generate button

---

### 4.6 Themes (`/pillars`)

**Purpose:** Manage content themes/pillars

**Features:**
- Add new theme
- Edit existing themes
- Delete themes
- View weekly schedule assignment

**Theme Fields:**
- ID (e.g., P1, P2)
- Name (e.g., "Enterprise AI")
- Description
- Example Topics
- Hashtags

---

### 4.7 Settings (`/settings`)

**Purpose:** Configure application settings

**Features:**
- API connection status (Google Sheets, Typefully, Claude)
- Status Sync from Typefully (sync published posts)
- Voice/Brand settings (key-value pairs)
- Timezone display

**Status Sync:**
The Status Sync feature allows you to synchronize published status from Typefully. When content is published via Typefully, click "Sync Now" in Settings to update our records:
- Checks all scheduled content with Typefully IDs
- Updates status from "scheduled" to "published" when posts go live
- Captures published URLs for LinkedIn and Twitter/X

---

## 5. Test Results & Reports

### 5.1 Test Results Location

All test results are stored in `/test-results/`:

```
test-results/
├── unit/                    # Jest unit test results
│   ├── junit.xml           # JUnit XML format
│   └── report.html         # HTML report (open in browser)
│
├── coverage/               # Code coverage reports
│   ├── index.html         # Coverage overview (open in browser)
│   ├── lcov.info          # LCOV format for CI tools
│   └── lcov-report/       # Detailed file-by-file coverage
│
└── e2e/                    # Playwright E2E results
    ├── html-report/       # Visual HTML report
    │   └── index.html     # Open in browser
    ├── results.json       # JSON format
    ├── junit.xml          # JUnit XML format
    └── artifacts/         # Screenshots, videos, traces
```

### 5.2 Running Tests

```bash
# Unit tests
npm test

# Unit tests with coverage
npm run test:coverage

# E2E tests
npm run test:e2e

# E2E tests with UI
npm run test:e2e:ui

# All tests
npm run test:all
```

### 5.3 Viewing Reports

```bash
# Open unit test report
open test-results/unit/report.html

# Open coverage report
open test-results/coverage/index.html

# Open E2E report
npx playwright show-report test-results/e2e/html-report
```

---

## 6. Troubleshooting

### 6.1 Common Issues

| Issue | Solution |
|-------|----------|
| Page stuck loading | Check if dev server is running (`npm run dev`) |
| "No themes configured" error | Add themes in Settings or Themes page |
| Topics not generating | Check Claude API key in `.env.local` |
| Content not saving | Check Google Sheets API credentials |
| Schedule failing | Check Typefully API key |

### 6.2 Logs

- Browser console: Right-click → Inspect → Console
- Server logs: Check terminal running `npm run dev`

### 6.3 Reset Data

To clear all content, delete rows from the Google Sheet's `Content_Calendar` tab.

---

## Appendix: Google Sheets Schema

### Content_Calendar

| Column | Description |
|--------|-------------|
| ID | Unique identifier |
| Date | Target publish date |
| Weekday | Day of week (MON, TUE, etc.) |
| Pillar_ID | Reference to theme |
| Angle_ID | Reference to content angle |
| Topic | Topic title |
| Hook | Opening hook line |
| Why_This_Works | AI reasoning |
| LI_Draft | LinkedIn post content |
| X_Draft | Twitter content |
| Status | Current status |

### Config_Pillars (Themes)

| Column | Description |
|--------|-------------|
| Pillar_ID | Unique ID (P1, P2, etc.) |
| Name | Theme name |
| Description | Full description |
| Example_Topics | Sample topics |
| Hashtags | Associated hashtags |

### Config_Schedule

| Column | Description |
|--------|-------------|
| Day | Day of week |
| Pillar_ID | Assigned theme (or OFF) |
| Angle_ID | Assigned angle (or OFF) |

---

*This document will be converted to PDF once MVP is complete.*
