# ContentOS - Product Requirements Document (PRD)

> **Version:** 1.1
> **Last Updated:** January 17, 2026
> **Status:** MVP Development

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Phase 1 - MVP Requirements](#2-phase-1---mvp-requirements)
3. [Phase 2 - Future Enhancements](#3-phase-2---future-enhancements)
4. [Business Rules](#4-business-rules)
5. [User Personas](#5-user-personas)

---

## 1. Product Overview

### Vision
ContentOS automates social media content creation for LinkedIn and Twitter/X, enabling thought leaders to maintain consistent posting with AI-generated content.

### Core Value Proposition
- Save 5+ hours/week on content creation
- Maintain consistent posting schedule
- AI-powered topic and content generation
- One-click publishing to Typefully

---

## 2. Phase 1 - MVP Requirements

### 2.1 Topic Generation

| Requirement | Description | Status |
|-------------|-------------|--------|
| Generate Week | Generate 7 days of topics (3 per day = 21 topics) | Implemented |
| Auto-Continue | Detect last content date and continue from there | Implemented |
| **3-Week Limit** | Max 21 days of open ideas ahead of today | Implemented |
| Theme-Based | Topics generated based on configured themes/pillars | Implemented |
| Schedule-Driven | Use weekly schedule to assign themes per day | Implemented |

#### 3-Week Limit Business Rule

```
┌─────────────────────────────────────────────────────────────────┐
│  RULE: User can have maximum 21 days of open topics ahead      │
│                                                                 │
│  Example Timeline:                                              │
│                                                                 │
│  Today: Jan 1                                                   │
│  Max allowed date: Jan 21 (Today + 21 days)                    │
│                                                                 │
│  Scenario 1: No existing topics                                │
│  → User clicks "Generate Week" → Creates Jan 1-7               │
│  → User clicks again → Creates Jan 8-14                        │
│  → User clicks again → Creates Jan 15-21                       │
│  → User clicks again → ERROR: "Cannot generate beyond 3 weeks" │
│                                                                 │
│  Scenario 2: On Jan 8 (window moves)                           │
│  → Max allowed date: Jan 28 (Jan 8 + 21 days)                  │
│  → User can now generate Jan 22-28                             │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Content Generation

| Requirement | Description | Status |
|-------------|-------------|--------|
| Generate from Selected | Create LI + Twitter drafts for selected topics | Implemented |
| Single Button | "Generate All Content" for batch processing | Implemented |
| **3-Week Limit** | Can only generate content for topics within 3 weeks | Implemented |
| Platform-Specific | Separate drafts optimized for each platform | Implemented |

### 2.3 Content Management

| Requirement | Description | Status |
|-------------|-------------|--------|
| Status Flow | idea → selected → draft → ready → scheduled → published | Implemented |
| Archive | Auto-archive past/completed content | Implemented |
| Filters | Tab-style filters with auto-navigation to relevant dates | Implemented |
| Edit | Edit drafts before publishing | Implemented |
| Calendar View | Monthly calendar with clickable dates (1 month back, 3 ahead) | Implemented |
| Day Detail Modal | Full-screen modal for managing all content on a date | Implemented |
| Channel Filter | Filter by LinkedIn, Twitter, Both, or None | Implemented |
| Bulk Actions | Generate All, Mark All Ready for batch operations | Implemented |

### 2.4 Scheduling & Publishing

| Requirement | Description | Status |
|-------------|-------------|--------|
| Typefully Integration | Create drafts in Typefully queue | Implemented |
| Platform Selection | Choose LinkedIn or Twitter for each post | Implemented |
| **Status Sync** | Sync published status from Typefully | Implemented |

### 2.5 Archive Feature

```
┌─────────────────────────────────────────────────────────────────┐
│  AUTO-ARCHIVE RULES                                             │
│                                                                 │
│  Move to "Archived" when:                                       │
│  ┌──────────────────┬────────────────────────────────────────┐ │
│  │ Status           │ Archive Condition                      │ │
│  ├──────────────────┼────────────────────────────────────────┤ │
│  │ idea             │ Date < Today (expired/skipped)         │ │
│  │ selected         │ Date < Today (missed deadline)         │ │
│  │ draft            │ Date < Today - 7 days (stale)          │ │
│  │ ready            │ Date < Today - 7 days (not published)  │ │
│  │ scheduled        │ Date < Today (assumed published)       │ │
│  │ published        │ Date < Today (completed)               │ │
│  └──────────────────┴────────────────────────────────────────┘ │
│                                                                 │
│  Archive Labels:                                                │
│  - "Expired" - Ideas that were never selected                  │
│  - "Completed" - Successfully published content                │
│  - "Missed" - Selected but never published                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Phase 2 - Future Enhancements

### 3.1 Plan-Based Limits (Subscription Tiers)

```
┌─────────────────────────────────────────────────────────────────┐
│  SUBSCRIPTION TIERS                                             │
│                                                                 │
│  Free Tier:                                                     │
│  - 7 days topic generation (1 week)                            │
│  - 5 content generations per week                              │
│  - Manual publishing only                                       │
│                                                                 │
│  Pro Tier ($X/month):                                          │
│  - 21 days topic generation (3 weeks)                          │
│  - Unlimited content generation                                │
│  - Auto-scheduling via Typefully                               │
│  - Analytics dashboard                                          │
│                                                                 │
│  Enterprise Tier:                                               │
│  - 90 days topic generation (quarterly)                        │
│  - Multiple social accounts                                     │
│  - Team collaboration                                           │
│  - Custom AI training                                           │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 User Personas for Testing

| Persona | Description | Limits |
|---------|-------------|--------|
| Free User | Testing/trial user | 7 days, 5 generations |
| Pro User | Individual creator | 21 days, unlimited |
| Team User | Agency/team member | 90 days, team features |
| Admin | Account administrator | Full access |

### 3.3 Additional Phase 2 Features

- [ ] Multi-account support (multiple LinkedIn/Twitter accounts)
- [ ] Team collaboration (shared content calendar)
- [ ] Analytics dashboard (post performance tracking)
- [ ] Custom AI training (learn from user's style)
- [ ] Webhook notifications (Telegram/Slack alerts)
- [ ] Bulk import/export (CSV, API)
- [ ] Content repurposing (convert blog to social posts)
- [ ] A/B testing (multiple versions per topic)

---

## 4. Business Rules

### 4.1 Generation Limits

| Rule | Phase 1 (MVP) | Phase 2 |
|------|---------------|---------|
| Max days ahead for topics | 21 days (3 weeks) | Based on plan |
| Max days ahead for content | 21 days (3 weeks) | Based on plan |
| Topics per day | 3 | Configurable |
| Content generations per day | Unlimited | Based on plan |

### 4.2 Validation Messages

```javascript
// Topic generation limit
"You've reached the 3-week limit. You can generate topics for dates up to {maxDate}.
Please wait until {nextAvailableDate} or select/archive existing topics."

// Content generation limit
"Content can only be generated for topics within the next 3 weeks."

// Plan limit (Phase 2)
"You've reached your plan limit. Upgrade to Pro for unlimited generations."
```

### 4.3 Data Retention

| Data Type | Retention | Archive Location |
|-----------|-----------|------------------|
| Active Topics | Until archived | Main view |
| Archived Content | 90 days | Archive view |
| Analytics | 1 year | Analytics tab |
| Generated Drafts | Until published | Content page |

---

## 5. User Personas

### 5.1 Primary Persona: Solo Creator

**Name:** Alex, Tech Lead
**Goal:** Build personal brand on LinkedIn
**Pain Points:**
- No time to write content daily
- Inconsistent posting schedule
- Writer's block on topic ideas

**Usage Pattern:**
- Monday: Generate week's topics (5 min)
- Monday: Select best topics (10 min)
- Monday: Generate all content (2 min)
- Monday: Review and approve (15 min)
- Monday: Schedule to Typefully (5 min)
- **Total: ~40 min/week for 7 posts**

### 5.2 Secondary Persona: Agency Manager (Phase 2)

**Name:** Sarah, Social Media Manager
**Goal:** Manage content for multiple clients
**Pain Points:**
- Managing multiple accounts
- Client approvals workflow
- Reporting and analytics

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.2 | 2026-01-17 | Added Status Sync from Typefully - Phase 1 complete |
| 1.1 | 2026-01-17 | Updated status: 3-week limits, archive, calendar view, filters, channel filter, day modal |
| 1.0 | 2026-01-16 | Initial PRD with MVP requirements |

---

*This document will be updated as requirements evolve.*
