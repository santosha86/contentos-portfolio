# ContentOS - High-Level Design (HLD)

**Version:** 3.0
**Last Updated:** January 2026
**Status:** Phase 3 (Database Migration + RBAC)

---

## 1. Executive Summary

ContentOS is a social media content automation platform designed for personal brand builders, indie hackers, and solo founders. The system automates the content creation workflow from theme definition to social media publishing.

### 1.1 Design Goals

- **Multi-User Ready**: Support multiple users with isolated data (Phase 2)
- **Persona-Based**: Tailored experience based on user type (Builder, Thought Leader, Career Professional)
- **AI-Native**: Leverage Claude API for intelligent, personalized content generation
- **Integration-Centric**: Seamless connection with existing tools (Google Sheets, Typefully)
- **Low Infrastructure**: Serverless-first, minimal operational overhead

---

## 2. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              PRESENTATION LAYER                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     Next.js 14 Web Application                       │   │
│  │                                                                      │   │
│  │  PUBLIC ROUTES              PROTECTED ROUTES (Dashboard)             │   │
│  │  ┌──────────┐ ┌──────────┐  ┌──────────┐ ┌──────────┐ ┌──────────┐ │   │
│  │  │  Login   │ │ Register │  │Dashboard │ │ Topics   │ │ Content  │ │   │
│  │  │  Page    │ │  Page    │  │  Page    │ │  Page    │ │  Page    │ │   │
│  │  └──────────┘ └──────────┘  └──────────┘ └──────────┘ └──────────┘ │   │
│  │                             ┌──────────┐ ┌──────────┐ ┌──────────┐ │   │
│  │  ONBOARDING ROUTES          │ Calendar │ │Templates │ │ Settings │ │   │
│  │  ┌──────────┐ ┌──────────┐  │  Page    │ │  Page    │ │  Page    │ │   │
│  │  │ Profile  │ │ Persona  │  └──────────┘ └──────────┘ └──────────┘ │   │
│  │  │ Themes   │ │ Context  │                                         │   │
│  │  │ Schedule │ │  Voice   │                                         │   │
│  │  └──────────┘ └──────────┘                                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           AUTHENTICATION LAYER                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  Middleware (middleware.ts)                                          │   │
│  │  ├── Session Token Validation                                        │   │
│  │  ├── Route Protection (dashboard routes)                             │   │
│  │  └── Onboarding State Check                                          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              APPLICATION LAYER                               │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      Next.js API Routes                              │   │
│  │  AUTH APIs           DATA APIs             GENERATION APIs           │   │
│  │  ┌──────────┐       ┌──────────┐          ┌──────────┐              │   │
│  │  │/api/auth │       │/api/     │          │/api/     │              │   │
│  │  │ login    │       │pillars   │          │generate/ │              │   │
│  │  │ register │       │content   │          │ topics   │              │   │
│  │  │ logout   │       │schedule  │          │ content  │              │   │
│  │  │ me       │       │voice     │          │ template │              │   │
│  │  └──────────┘       │settings  │          └──────────┘              │   │
│  │                     └──────────┘                                     │   │
│  │  ONBOARDING APIs                                                     │   │
│  │  ┌───────────────────────────────────────────────────────────────┐  │   │
│  │  │/api/onboarding/{profile, persona, themes, context, schedule,  │  │   │
│  │  │                  voice}                                        │  │   │
│  │  └───────────────────────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
┌─────────────────────────┐ ┌─────────────────┐ ┌─────────────────────────┐
│    DATA LAYER           │ │   AI LAYER      │ │   PUBLISHING LAYER      │
│  ┌───────────────────┐  │ │ ┌─────────────┐ │ │  ┌───────────────────┐  │
│  │   Google Sheets   │  │ │ │ Claude API  │ │ │  │   Typefully API   │  │
│  │                   │  │ │ │  (Anthropic)│ │ │  │                   │  │
│  │  Config Tables:   │  │ │ │             │ │ │  │  Per-User Keys    │  │
│  │  ├─ Config_Users  │  │ │ │ Personalized│ │ │  │  (from Settings)  │  │
│  │  ├─ Config_Profiles│ │ │ │ Prompts w/  │ │ │  │                   │  │
│  │  ├─ Config_Sessions│ │ │ │ User Context│ │ │  │   ┌───────────┐   │  │
│  │  ├─ Config_Pillars │ │ │ └─────────────┘ │ │  │   │ LinkedIn  │   │  │
│  │  ├─ Config_ThemeCtx│ │ └─────────────────┘ │  │   │ Twitter/X │   │  │
│  │  ├─ Config_Schedule│ │                     │  │   └───────────┘   │  │
│  │  ├─ Config_Voice  │  │                     │  └───────────────────┘  │
│  │  └─ Content_Calendar│ │                     └─────────────────────────┘
│  └───────────────────┘  │
└─────────────────────────┘
```

---

## 3. Component Architecture

### 3.1 Frontend Components

```
┌─────────────────────────────────────────────────────────────────────┐
│                        COMPONENT HIERARCHY                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  RootLayout                                                          │
│  ├── Sidebar (Navigation)                                            │
│  │   ├── Logo                                                        │
│  │   ├── NavLinks                                                    │
│  │   └── UserMenu                                                    │
│  │                                                                   │
│  └── MainContent                                                     │
│      ├── DashboardPage                                               │
│      │   ├── StatsCards                                              │
│      │   ├── RecentContent                                           │
│      │   └── QuickActions                                            │
│      │                                                               │
│      ├── ThemesPage (Pillars)                                        │
│      │   ├── ThemeList                                               │
│      │   ├── ThemeCard                                               │
│      │   └── ThemeDialog (Create/Edit)                               │
│      │                                                               │
│      ├── ContentPage                                                 │
│      │   ├── ContentWorkflow                                         │
│      │   │   ├── TopicGenerator                                      │
│      │   │   ├── ContentEditor                                       │
│      │   │   └── PreviewPane                                         │
│      │   └── ContentList                                             │
│      │                                                               │
│      ├── CalendarPage                                                │
│      │   ├── MonthNavigation                                         │
│      │   ├── CalendarGrid                                            │
│      │   ├── ListView                                                │
│      │   └── ContentDetailModal                                      │
│      │                                                               │
│      └── SettingsPage                                                │
│          ├── ProfileSettings                                         │
│          ├── IntegrationSettings                                     │
│          └── PreferenceSettings                                      │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 Backend Services

| Service | Responsibility | Dependencies |
|---------|---------------|--------------|
| `sheetsClient` | Google Sheets CRUD operations | Google Sheets API |
| `typefullyClient` | Social media scheduling | Typefully API v2 |
| `claudeClient` | AI content generation | Anthropic Claude API |

---

## 4. Data Architecture

### 4.1 Data Model Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         GOOGLE SHEETS STRUCTURE                      │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Spreadsheet: "ContentOS Data"                                       │
│  │                                                                   │
│  ├── Sheet: "Pillars" (Themes)                                       │
│  │   └── id, name, description, keywords, targetAudience, createdAt  │
│  │                                                                   │
│  ├── Sheet: "Content"                                                │
│  │   └── id, pillarId, topic, hook, liDraft, xDraft, xContentType,  │
│  │       status, date, liTypefullyId, xTypefullyId, liUrl, xUrl,    │
│  │       createdAt, updatedAt                                        │
│  │                                                                   │
│  └── Sheet: "Settings"                                               │
│      └── key, value, updatedAt                                       │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 4.2 Entity Relationships

```
┌──────────────┐         1:N         ┌──────────────┐
│    Pillar    │─────────────────────│   Content    │
│   (Theme)    │                     │              │
├──────────────┤                     ├──────────────┤
│ id           │                     │ id           │
│ name         │                     │ pillarId (FK)│
│ description  │                     │ topic        │
│ keywords     │                     │ hook         │
│ targetAudience                     │ liDraft      │
│ createdAt    │                     │ xDraft       │
└──────────────┘                     │ status       │
                                     │ date         │
                                     │ ...          │
                                     └──────────────┘
```

---

## 5. Integration Architecture

### 5.1 External API Integrations

```
┌─────────────────────────────────────────────────────────────────────┐
│                        INTEGRATION FLOW                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐    OAuth 2.0     ┌─────────────────────────────┐   │
│  │ ContentOS   │◄────────────────►│     Google Sheets API        │   │
│  │             │   Service Acct   │  - Read/Write spreadsheets   │   │
│  │             │                  └─────────────────────────────┘   │
│  │             │                                                     │
│  │             │    Bearer Token  ┌─────────────────────────────┐   │
│  │             │◄────────────────►│     Typefully API v2         │   │
│  │             │   X-API-KEY      │  - Create drafts             │   │
│  │             │                  │  - Schedule posts            │   │
│  │             │                  └─────────────────────────────┘   │
│  │             │                                                     │
│  │             │    API Key       ┌─────────────────────────────┐   │
│  │             │◄────────────────►│     Claude API (Anthropic)   │   │
│  │             │   x-api-key      │  - Generate topics           │   │
│  └─────────────┘                  │  - Generate content          │   │
│                                   └─────────────────────────────┘   │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.2 API Authentication Methods

| Integration | Auth Method | Credentials Location |
|------------|-------------|---------------------|
| Google Sheets | Service Account OAuth 2.0 | `credentials.json` |
| Typefully | Bearer Token | `TYPEFULLY_API_KEY` env |
| Claude | API Key | `ANTHROPIC_API_KEY` env |

---

## 6. User Flow Architecture

### 6.1 Content Creation Flow

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  Start  │────►│ Select  │────►│Generate │────►│  Edit   │────►│Schedule │
│         │     │  Theme  │     │ Topics  │     │ Content │     │  Post   │
└─────────┘     └─────────┘     └─────────┘     └─────────┘     └─────────┘
                    │               │               │               │
                    ▼               ▼               ▼               ▼
              ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
              │ Sheets  │     │ Claude  │     │ Sheets  │     │Typefully│
              │   API   │     │   API   │     │   API   │     │   API   │
              └─────────┘     └─────────┘     └─────────┘     └─────────┘
```

### 6.2 Content Status State Machine

```
┌────────┐     ┌──────────┐     ┌───────┐     ┌───────┐     ┌───────────┐     ┌───────────┐
│  idea  │────►│ selected │────►│ draft │────►│ ready │────►│ scheduled │────►│ published │
└────────┘     └──────────┘     └───────┘     └───────┘     └───────────┘     └───────────┘
    │               │               │             │               │
    └───────────────┴───────────────┴─────────────┘               │
                         (can return to earlier status)           │
                                                                  │
                                                    (final - cannot change)
```

---

## 7. Deployment Architecture

### 7.1 MVP Deployment (Single Instance)

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DEPLOYMENT TOPOLOGY                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    Docker Container                          │    │
│  │  ┌─────────────────────────────────────────────────────┐    │    │
│  │  │              Next.js Application                     │    │    │
│  │  │                                                      │    │    │
│  │  │  ┌──────────────┐    ┌──────────────────────────┐   │    │    │
│  │  │  │   Frontend   │    │      API Routes          │   │    │    │
│  │  │  │   (React)    │    │  (Server Functions)      │   │    │    │
│  │  │  └──────────────┘    └──────────────────────────┘   │    │    │
│  │  │                                                      │    │    │
│  │  │  Port: 3001                                          │    │    │
│  │  └─────────────────────────────────────────────────────┘    │    │
│  │                                                              │    │
│  │  Environment Variables:                                      │    │
│  │  - GOOGLE_SHEETS_ID                                          │    │
│  │  - GOOGLE_SERVICE_ACCOUNT_EMAIL                              │    │
│  │  - GOOGLE_PRIVATE_KEY                                        │    │
│  │  - TYPEFULLY_API_KEY                                         │    │
│  │  - ANTHROPIC_API_KEY                                         │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
│  Host: localhost / VPS / Cloud Run                                  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.2 Future Scaling Architecture (Post-MVP)

```
┌─────────────────────────────────────────────────────────────────────┐
│                     FUTURE MULTI-TENANT ARCHITECTURE                 │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐                                                     │
│  │   Vercel    │◄──── CDN + Edge Functions                          │
│  │   (Next.js) │                                                     │
│  └──────┬──────┘                                                     │
│         │                                                            │
│         ▼                                                            │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐            │
│  │  Supabase   │     │   Redis     │     │  Stripe     │            │
│  │  (Postgres) │     │   (Cache)   │     │  (Billing)  │            │
│  └─────────────┘     └─────────────┘     └─────────────┘            │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 8. Security Architecture

### 8.1 Security Layers

| Layer | Implementation |
|-------|---------------|
| Transport | HTTPS (TLS 1.3) |
| API Authentication | API Keys (env variables) |
| Data at Rest | Google's encryption |
| Secrets Management | Environment variables |
| Input Validation | Zod schema validation |

### 8.2 Security Boundaries

```
┌─────────────────────────────────────────────────────────────────────┐
│                        TRUST BOUNDARIES                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  TRUSTED ZONE                    │    UNTRUSTED ZONE                │
│  ─────────────                   │    ──────────────                │
│                                  │                                   │
│  ┌─────────────┐                 │    ┌─────────────┐               │
│  │ API Routes  │◄────────────────┼────│   Browser   │               │
│  └─────────────┘   Validation    │    └─────────────┘               │
│         │                        │                                   │
│         ▼                        │                                   │
│  ┌─────────────┐                 │                                   │
│  │ Service     │                 │                                   │
│  │ Clients     │                 │                                   │
│  └─────────────┘                 │                                   │
│         │                        │                                   │
│         ▼                        │                                   │
│  ┌─────────────────────────────┐ │                                   │
│  │    External APIs            │ │                                   │
│  │  (Google, Typefully, Claude)│ │                                   │
│  └─────────────────────────────┘ │                                   │
│                                  │                                   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 9. Error Handling Strategy

### 9.1 Error Categories

| Category | Handling | User Feedback |
|----------|----------|---------------|
| Network Errors | Retry with backoff | "Connection issue, retrying..." |
| API Rate Limits | Queue and retry | "Processing, please wait..." |
| Validation Errors | Immediate reject | Specific field error message |
| External API Failures | Graceful degradation | "Service temporarily unavailable" |

### 9.2 Fallback Strategies

```
┌─────────────────────────────────────────────────────────────────────┐
│                      FAILURE HANDLING FLOW                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  API Call ──► Success ──► Return Result                              │
│     │                                                                │
│     └──► Failure                                                     │
│            │                                                         │
│            ├──► Retry (up to 3 times)                               │
│            │         │                                               │
│            │         └──► Success ──► Return Result                  │
│            │                                                         │
│            └──► All Retries Failed                                   │
│                      │                                               │
│                      ├──► Cache Available ──► Return Cached          │
│                      │                                               │
│                      └──► No Cache ──► Return Error + UI Feedback    │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 10. Performance Considerations

### 10.1 Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load (FCP) | < 1.5s | Lighthouse |
| API Response | < 500ms | Server timing |
| AI Generation | < 30s | User expectation |
| Time to Interactive | < 3s | Lighthouse |

### 10.2 Optimization Strategies

- **React Server Components**: Reduce client-side JavaScript
- **Incremental Static Regeneration**: Cache static content
- **API Response Caching**: Cache Sheets data (5-min TTL)
- **Lazy Loading**: Load components on demand
- **Image Optimization**: Next.js Image component

---

## 11. Monitoring & Observability (Future)

### 11.1 Observability Stack

| Concern | Tool | Purpose |
|---------|------|---------|
| Error Tracking | Sentry | Runtime error capture |
| Analytics | PostHog | User behavior analytics |
| Uptime | UptimeRobot | Availability monitoring |
| Logs | Console (MVP) | Debug logging |

---

## 12. Technology Stack Summary

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend Framework | Next.js | 14.x |
| UI Library | React | 18.x |
| Styling | Tailwind CSS | 3.x |
| Component Library | shadcn/ui | Latest |
| Language | TypeScript | 5.x |
| Runtime | Node.js | 20.x |
| Database | Google Sheets | API v4 |
| AI | Claude (Anthropic) | Latest |
| Publishing | Typefully | API v2 |
| Deployment | Docker | Latest |

---

## 13. Phase 2: Authentication Architecture

### 13.1 Session-Based Authentication

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        AUTHENTICATION FLOW                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  REGISTRATION                          LOGIN                                 │
│  ───────────                           ─────                                 │
│  1. User submits email/password        1. User submits email/password        │
│  2. Validate email uniqueness          2. Verify credentials (bcrypt)        │
│  3. Hash password (bcrypt)             3. Generate session token             │
│  4. Create user in Config_Users        4. Store session in Config_Sessions   │
│  5. Create profile in Config_Profiles  5. Set HTTP-only cookie               │
│  6. Generate session token             6. Redirect to dashboard/onboarding   │
│  7. Redirect to onboarding                                                   │
│                                                                              │
│  SESSION VALIDATION                    LOGOUT                                │
│  ──────────────────                    ──────                                │
│  1. Read session_token cookie          1. Delete session from Config_Sessions│
│  2. Lookup in Config_Sessions          2. Clear HTTP-only cookie             │
│  3. Check expiry (7 days)              3. Redirect to login                  │
│  4. Return user data if valid                                                │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 13.2 Route Protection Strategy

| Route Type | Protection | Redirect |
|------------|-----------|----------|
| Public (`/login`, `/register`) | None | If logged in → Dashboard |
| Onboarding (`/onboarding/*`) | Session required | If no session → Login |
| Dashboard (`/*`) | Session + Onboarding complete | If incomplete → Onboarding step |

---

## 14. Phase 3: Role-Based Access Control (RBAC)

### 14.1 RBAC Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     ROLE-BASED ACCESS CONTROL (RBAC)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ROLES                          USERS                                        │
│  ─────                          ─────                                        │
│  ┌─────────────────┐            ┌─────────────────┐                         │
│  │ admin           │◄───────────│ User A          │ (Admin)                 │
│  │ priority: 100   │            └─────────────────┘                         │
│  └─────────────────┘                                                        │
│                                                                              │
│  ┌─────────────────┐            ┌─────────────────┐                         │
│  │ user            │◄───────────│ User B          │ (Standard User)         │
│  │ priority: 50    │            │ User C          │                         │
│  └─────────────────┘            │ User D          │                         │
│                                 └─────────────────┘                         │
│  ┌─────────────────┐                                                        │
│  │ team_member     │◄─────────── (Future: Team collaboration)               │
│  │ priority: 40    │                                                        │
│  └─────────────────┘                                                        │
│                                                                              │
│  ┌─────────────────┐                                                        │
│  │ viewer          │◄─────────── (Future: Read-only sharing)                │
│  │ priority: 10    │                                                        │
│  └─────────────────┘                                                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 14.2 Role Definitions

| Role | Priority | Access Level | Use Case |
|------|----------|--------------|----------|
| **admin** | 100 | Full system access | Platform administrators, super users |
| **user** | 50 | Own content only | Standard users, primary role |
| **team_member** | 40 | Shared workspace | Team collaboration (future) |
| **viewer** | 10 | Read-only | Content reviewers, stakeholders |

### 14.3 Permission Model

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        PERMISSION MODEL                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  PERMISSION STRUCTURE:                                                       │
│  {resource}:{action}                                                         │
│                                                                              │
│  Examples:                                                                   │
│  • content:create      - Create new content                                  │
│  • content:read_own    - Read own content only                               │
│  • content:read        - Read all content (admin/team)                       │
│  • users:manage_roles  - Assign roles to users                               │
│  • settings:update_global - Modify global app settings                       │
│                                                                              │
│  PERMISSION CATEGORIES:                                                      │
│  ┌───────────┬───────────────────────────────────────────────────────────┐  │
│  │ Resource  │ Actions                                                    │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ content   │ create, read, read_own, update, update_own,              │  │
│  │           │ delete, delete_own, publish, publish_own                 │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ users     │ create, read, update, delete, manage_roles               │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ profile   │ read, update                                              │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ pillars   │ create, read, update, delete                              │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ settings  │ read, update, read_global, update_global                  │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ templates │ read, create, update, delete, manage_system               │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ analytics │ read, read_all                                            │  │
│  ├───────────┼───────────────────────────────────────────────────────────┤  │
│  │ team      │ invite, remove, manage                                    │  │
│  └───────────┴───────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 14.4 Role-Permission Matrix

| Permission | Admin | User | Team Member | Viewer |
|------------|:-----:|:----:|:-----------:|:------:|
| **Content** |
| content:create | ✓ | ✓ | ✓ | ✗ |
| content:read | ✓ | ✗ | ✓ | ✓ |
| content:read_own | ✓ | ✓ | ✗ | ✗ |
| content:update | ✓ | ✗ | ✓ | ✗ |
| content:update_own | ✓ | ✓ | ✗ | ✗ |
| content:delete | ✓ | ✗ | ✗ | ✗ |
| content:delete_own | ✓ | ✓ | ✗ | ✗ |
| content:publish | ✓ | ✗ | ✓ | ✗ |
| content:publish_own | ✓ | ✓ | ✗ | ✗ |
| **Users** |
| users:create | ✓ | ✗ | ✗ | ✗ |
| users:read | ✓ | ✗ | ✗ | ✗ |
| users:update | ✓ | ✗ | ✗ | ✗ |
| users:delete | ✓ | ✗ | ✗ | ✗ |
| users:manage_roles | ✓ | ✗ | ✗ | ✗ |
| **Settings** |
| settings:read | ✓ | ✓ | ✓ | ✓ |
| settings:update | ✓ | ✓ | ✗ | ✗ |
| settings:update_global | ✓ | ✗ | ✗ | ✗ |
| **Analytics** |
| analytics:read | ✓ | ✓ | ✓ | ✓ |
| analytics:read_all | ✓ | ✗ | ✗ | ✗ |

### 14.5 Authorization Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     AUTHORIZATION FLOW                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  API Request                                                                 │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ 1. Authenticate │ → Validate session token                               │
│  └─────────────────┘                                                        │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ 2. Get User     │ → Load user from session                               │
│  │    Roles        │ → user_has_role(userId, 'admin')                       │
│  └─────────────────┘                                                        │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────┐                                                        │
│  │ 3. Check        │ → user_has_permission(userId, 'content:create')        │
│  │    Permission   │                                                        │
│  └─────────────────┘                                                        │
│       │                                                                      │
│       ├── Permission Granted ──► Process Request                            │
│       │                                                                      │
│       └── Permission Denied ──► Return 403 Forbidden                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 14.6 Database Helper Functions

| Function | Purpose | Example |
|----------|---------|---------|
| `user_has_role(user_id, role_name)` | Check if user has role | `user_has_role('uuid', 'admin')` |
| `user_has_permission(user_id, perm)` | Check if user has permission | `user_has_permission('uuid', 'content:create')` |
| `get_user_permissions(user_id)` | Get all user permissions | Returns list of permissions |
| `get_user_roles(user_id)` | Get all user roles | Returns list of roles |

---

## 15. Phase 2: Persona-Based Onboarding

### 14.1 Onboarding Flow Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        7-STEP ONBOARDING WIZARD                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Step 1: PROFILE          Step 2: PERSONA         Step 3: THEMES            │
│  ┌───────────────┐        ┌───────────────┐       ┌───────────────┐         │
│  │ • Name        │───────►│ AI Recommends │──────►│ Select 1-5    │         │
│  │ • Profession  │        │ based on      │       │ themes from   │         │
│  │ • Industry    │        │ profile text  │       │ suggested +   │         │
│  │ • Experience  │        │               │       │ all available │         │
│  │ • Goals       │        │ 3 Personas:   │       │               │         │
│  │ • Audience    │        │ • Builder     │       │ Can add       │         │
│  │ • Company     │        │ • Thought Ldr │       │ custom themes │         │
│  │ • Product     │        │ • Career Prof │       │               │         │
│  └───────────────┘        └───────────────┘       └───────────────┘         │
│         │                        │                       │                   │
│         ▼                        ▼                       ▼                   │
│  Step 4: CONTEXT          Step 5: SCHEDULE        Step 6: VOICE             │
│  ┌───────────────┐        ┌───────────────┐       ┌───────────────┐         │
│  │ Theme-specific│        │ Assign themes │       │ • Tone        │         │
│  │ Q&A for each  │───────►│ to weekdays   │──────►│ • Style       │         │
│  │ selected theme│        │               │       │ • Words avoid │         │
│  │               │        │ Or use        │       │ • Examples    │         │
│  │ (2-4 questions│        │ recommended   │       │               │         │
│  │  per theme)   │        │ defaults      │       │ Pre-filled by │         │
│  └───────────────┘        └───────────────┘       │ persona       │         │
│                                                   └───────────────┘         │
│                                  │                                           │
│                                  ▼                                           │
│                           Step 7: COMPLETE                                   │
│                           ┌───────────────┐                                  │
│                           │ Success!      │                                  │
│                           │ → Dashboard   │                                  │
│                           └───────────────┘                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 14.2 Persona System

| Persona | Target User | Primary Platform | Default Themes |
|---------|-------------|------------------|----------------|
| **Personal Brand Builder** | Professionals wanting to be known in their field (Priya - PRIMARY) | LinkedIn | Industry Insights, Personal Stories, How-To, Thought Leadership |
| **Builder** | Indie hackers, founders building products (Alex) | Twitter | Build-in-Public, Product Updates, Founder Journey, Lessons Learned |
| **Thought Leader** | Industry experts, executives (Raj) | LinkedIn | Industry Insights, Trends, Thought Leadership, How-To Guides |
| **Career Professional** | Job seekers, career-focused professionals | LinkedIn | Career Advice, Industry News, Personal Stories, Networking |

**Phase 4 Focus:** Personal Brand Builder (Priya) is the primary persona for E2E validation with full AI features.

### 14.3 AI Persona Recommendation Algorithm

**Current State (Phase 3):** Rule-based keyword matching

```
USER PROFILE TEXT
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│              KEYWORD MATCHING (Current)                  │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Personal Brand Keywords:                                │
│  personal brand, reputation, known for, expertise,      │
│  visibility, opportunities, speaking, thought leader    │
│                                                          │
│  Builder Keywords:                                       │
│  founder, indie, hacker, startup, building, product,    │
│  saas, entrepreneur, bootstrapped, maker, developer,    │
│  engineer, coding, shipping, launch, mvp, side project  │
│                                                          │
│  Thought Leader Keywords:                                │
│  executive, director, vp, head of, ceo, cto, leader,   │
│  leadership, strategy, consulting, advisor, expert,     │
│  speaker, thought leadership, influence, industry       │
│                                                          │
│  Career Professional Keywords:                           │
│  career, job, professional, growth, skills, network,    │
│  manager, senior, corporate, employee, promotion        │
│                                                          │
└─────────────────────────────────────────────────────────┘
      │
      ▼
   RECOMMENDED PERSONA (basic match)
```

**Target State (Phase 4):** AI-powered analysis with confidence scores

```
USER PROFILE
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│              CLAUDE API ANALYSIS (Phase 4)               │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Input:                                                  │
│  - Profession: "Senior Data Scientist"                  │
│  - Industry: "AI/ML"                                    │
│  - Goals: "Build thought leadership, speaking gigs"     │
│  - Experience: "8 years"                                │
│                                                          │
│  AI Analysis:                                            │
│  - Understands career trajectory                        │
│  - Identifies expertise areas                           │
│  - Matches goals to persona characteristics             │
│                                                          │
└─────────────────────────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│  Output:                                                 │
│  {                                                       │
│    "recommendedPersona": "personal-brand",              │
│    "confidence": 0.89,                                  │
│    "reasoning": "Goals focus on building reputation     │
│                  and speaking opportunities...",        │
│    "alternativePersonas": [                             │
│      { "id": "thought-leader", "confidence": 0.72 }    │
│    ]                                                     │
│  }                                                       │
└─────────────────────────────────────────────────────────┘
```

---

## 16. Phase 2: AI Context Injection

### 15.1 Context Flow for Content Generation

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     AI PROMPT CONTEXT INJECTION                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  DATA SOURCES                              AI PROMPT                         │
│  ────────────                              ─────────                         │
│                                                                              │
│  ┌─────────────────┐                      ┌────────────────────────────┐    │
│  │ Config_Profiles │──┐                   │ USER PROFILE:              │    │
│  │ • profession    │  │                   │ - Profession: {value}      │    │
│  │ • industry      │  │                   │ - Industry: {value}        │    │
│  │ • experience    │  ├─────────────────► │ - Experience: {value}      │    │
│  │ • company       │  │                   │ - Company: {value}         │    │
│  │ • product       │  │                   │ - Product: {value}         │    │
│  │ • goals         │  │                   │ - Goals: {value}           │    │
│  │ • audience      │──┘                   │                            │    │
│  └─────────────────┘                      │ PILLAR: {theme name}       │    │
│                                           │ Description: {desc}        │    │
│  ┌─────────────────┐                      │                            │    │
│  │ Config_Pillars  │─────────────────────►│ THEME-SPECIFIC CONTEXT:    │    │
│  │ • name          │                      │ - Q: What are you building?│    │
│  │ • description   │                      │   A: {user's answer}       │    │
│  └─────────────────┘                      │ - Q: What metrics?         │    │
│                                           │   A: {user's answer}       │    │
│  ┌─────────────────┐                      │                            │    │
│  │Config_ThemeCtx  │─────────────────────►│ VOICE GUIDELINES:          │    │
│  │ • question      │                      │ - tone: {casual}           │    │
│  │ • answer        │                      │ - style: {conversational}  │    │
│  └─────────────────┘                      │                            │    │
│                                           │ Generate personalized      │    │
│  ┌─────────────────┐                      │ content...                 │    │
│  │ Config_Voice    │─────────────────────►│                            │    │
│  │ • tone          │                      └────────────────────────────┘    │
│  │ • style         │                                                        │
│  └─────────────────┘                                                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 15.2 Personalization Impact

| Without Context | With Context |
|-----------------|--------------|
| "5 Tips for Building a Startup" | "How I used Next.js + Claude API to ship ContentOS MVP in 2 weeks" |
| "Why Failure Matters" | "Why my first SaaS failed at $0 MRR (and what I'd tell my 25-year-old self)" |
| "Industry Trends to Watch" | "3 AI agent trends every SaaS founder building dev tools should prepare for" |

---

## 17. Phase 2: Data Isolation Architecture

### 16.1 Multi-Tenant Data Model

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        USER DATA ISOLATION                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  User A (user_123)                    User B (user_456)                     │
│  ┌─────────────────────┐              ┌─────────────────────┐               │
│  │ Config_Pillars      │              │ Config_Pillars      │               │
│  │ WHERE userId=123    │              │ WHERE userId=456    │               │
│  ├─────────────────────┤              ├─────────────────────┤               │
│  │ • Build-in-Public   │              │ • Industry Insights │               │
│  │ • Technical         │              │ • Career Advice     │               │
│  │ • Product Updates   │              │ • Thought Leadership│               │
│  └─────────────────────┘              └─────────────────────┘               │
│                                                                              │
│  ┌─────────────────────┐              ┌─────────────────────┐               │
│  │ Content_Calendar    │              │ Content_Calendar    │               │
│  │ WHERE userId=123    │              │ WHERE userId=456    │               │
│  ├─────────────────────┤              ├─────────────────────┤               │
│  │ • 54 content items  │              │ • 12 content items  │               │
│  └─────────────────────┘              └─────────────────────┘               │
│                                                                              │
│  ALL API QUERIES FILTER BY userId FROM SESSION                              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 18. Phase 3: Performance Optimization (Planned)

### 17.1 User Context Blob Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     CONTEXT BLOB OPTIMIZATION                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  CURRENT (Phase 2)                     FUTURE (Phase 3)                     │
│  ─────────────────                     ────────────────                     │
│                                                                              │
│  Content Generation Request            Content Generation Request            │
│         │                                      │                             │
│         ▼                                      ▼                             │
│  ┌─────────────────┐                   ┌─────────────────┐                  │
│  │ 6+ Sheet Reads: │                   │ 1 Sheet Read:   │                  │
│  │ • Profile       │                   │ • Context Blob  │                  │
│  │ • Pillars       │                   │   (pre-compiled)│                  │
│  │ • ThemeContext  │                   └─────────────────┘                  │
│  │ • Schedule      │                            │                            │
│  │ • Voice         │                            ▼                            │
│  │ • Angles        │                   Build prompt from blob                │
│  └─────────────────┘                            │                            │
│         │                                       ▼                            │
│         ▼                              Generate content                      │
│  Build prompt                                                                │
│         │                                                                    │
│         ▼                              BLOB REBUILT ON:                      │
│  Generate content                      • Profile save                        │
│                                        • Theme context save                  │
│  ~6 API calls                          • Voice settings save                 │
│  Higher latency                        • Pillar/schedule changes             │
│  Risk of rate limits                                                         │
│                                        ~1 API call                           │
│                                        Lower latency                         │
│                                        Better for scale                      │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 19. Phase 3: Content Repurposing Architecture

### 18.1 Repurposing Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     CONTENT REPURPOSING FLOW                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  SOURCE CONTENT                      REPURPOSED CONTENT                      │
│  ──────────────                      ───────────────────                     │
│                                                                              │
│  ┌─────────────────┐                 ┌─────────────────┐                    │
│  │ LinkedIn Post   │ ──────────────► │ Twitter Thread  │                    │
│  │ (1200-1500 char)│   AI Adapts     │ (3-5 tweets)    │                    │
│  │                 │   for platform  │                 │                    │
│  └─────────────────┘                 └─────────────────┘                    │
│                                                                              │
│  ┌─────────────────┐                 ┌─────────────────┐                    │
│  │ Twitter Thread  │ ──────────────► │ LinkedIn Post   │                    │
│  │ (3-5 tweets)    │   AI Expands    │ (1200-1500 char)│                    │
│  │                 │   content       │                 │                    │
│  └─────────────────┘                 └─────────────────┘                    │
│                                                                              │
│  ADAPTATION RULES:                                                           │
│  • LinkedIn → Twitter: Condense, remove fluff, make punchy                   │
│  • Twitter → LinkedIn: Expand, add context, professional tone               │
│  • Preserve core message and insights                                        │
│  • Adjust for platform-specific conventions                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 18.2 UI Integration

| Location | Feature | Action |
|----------|---------|--------|
| Content Page | "Convert to Twitter" button | Shows on LinkedIn-only content |
| Content Page | "Convert to LinkedIn" button | Shows on Twitter-only content |
| Day Detail Modal | Conversion options | Available per content item |

---

## 20. Phase 3: Trend Analysis Architecture

### 19.1 Trend Analysis Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        TREND ANALYSIS FLOW                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  INPUT                               OUTPUT                                  │
│  ─────                               ──────                                  │
│                                                                              │
│  ┌─────────────────┐                 ┌─────────────────────────────────┐    │
│  │ User Profile    │                 │ Trending Topics                  │    │
│  │ • Industry      │                 │ • Topic + relevance explanation  │    │
│  │ • Expertise     │ ──► AI ──────►  │ • Why it matters to you          │    │
│  │ • Target audience│    Analysis    │ • Content angle suggestions      │    │
│  │ • Goals         │                 │ • Hashtags to use                │    │
│  └─────────────────┘                 └─────────────────────────────────┘    │
│                                                                              │
│  TREND SOURCES (via AI knowledge):                                           │
│  • Industry news and developments                                            │
│  • Technology announcements                                                  │
│  • Market shifts and patterns                                                │
│  • Seasonal/cyclical trends                                                  │
│                                                                              │
│  PERSONALIZATION:                                                            │
│  • Filtered by user's industry                                               │
│  • Relevant to user's expertise                                              │
│  • Aligned with user's content themes                                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 19.2 Trend Analysis UI

| Feature | Location | Description |
|---------|----------|-------------|
| "What's Trending" button | Topics Page | Generates industry-relevant trends |
| Trend Cards | Topics Page | Display trending topics with relevance |
| Quick Add | Trend Card | Add trend as topic idea |

---

## 21. Phase 3: Voice Learning Architecture

### 20.1 Voice Learning Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        VOICE LEARNING FLOW                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  SAMPLE COLLECTION                   VOICE ANALYSIS                          │
│  ─────────────────                   ──────────────                          │
│                                                                              │
│  ┌─────────────────┐                 ┌─────────────────────────────────┐    │
│  │ User's Past     │                 │ Extracted Voice Profile          │    │
│  │ Posts (3-5)     │ ──► AI ──────►  │ • Typical sentence length        │    │
│  │                 │    Analyzes     │ • Vocabulary preferences         │    │
│  │ LinkedIn + X    │                 │ • Tone patterns                  │    │
│  └─────────────────┘                 │ • Structural patterns            │    │
│                                      │ • Emoji/hashtag usage            │    │
│                                      └─────────────────────────────────┘    │
│                                                   │                          │
│                                                   ▼                          │
│                                      ┌─────────────────────────────────┐    │
│                                      │ Enhanced Content Generation      │    │
│                                      │ • Mimics user's writing style   │    │
│                                      │ • Maintains consistency          │    │
│                                      │ • Feels authentic                │    │
│                                      └─────────────────────────────────┘    │
│                                                                              │
│  STORAGE:                                                                    │
│  • Config_Voice sheet: voice_samples (JSON array)                           │
│  • Analyzed patterns stored as voice configuration                          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 20.2 Voice Sample Management

| Feature | Description |
|---------|-------------|
| Add Sample | Paste LinkedIn/Twitter post URL or content |
| Analyze Voice | AI extracts patterns from samples |
| Voice Preview | Generate sample content to preview voice |
| Clear Samples | Remove all samples and reset voice |

---

## 22. Phase 3: Engagement Metrics Architecture

### 21.1 Metrics Data Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     ENGAGEMENT METRICS FLOW                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  TYPEFULLY API                       CONTENTOS DASHBOARD                     │
│  ─────────────                       ───────────────────                     │
│                                                                              │
│  ┌─────────────────┐                 ┌─────────────────────────────────┐    │
│  │ Draft Status    │                 │ Post Performance                 │    │
│  │ • Scheduled     │                 │ • Impressions                    │    │
│  │ • Published     │ ──► Sync ────►  │ • Engagement rate                │    │
│  │ • Draft ID      │                 │ • Likes/Comments/Shares          │    │
│  └─────────────────┘                 │ • Click-through rate             │    │
│                                      └─────────────────────────────────┘    │
│                                                   │                          │
│  Note: Typefully API may have                     ▼                          │
│  limited analytics support.         ┌─────────────────────────────────┐    │
│  Mock data used if unavailable.     │ Analytics Dashboard              │    │
│                                      │ • Theme performance              │    │
│                                      │ • Best posting times             │    │
│                                      │ • Content type comparison        │    │
│                                      │ • Growth trends                  │    │
│                                      └─────────────────────────────────┘    │
│                                                                              │
│  DATA STORAGE:                                                               │
│  • New sheet: Config_Analytics                                               │
│  • Columns: contentId, platform, impressions, likes, comments, shares, date │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 21.2 Analytics Dashboard Components

| Component | Metrics Displayed |
|-----------|-------------------|
| Overview Cards | Total impressions, engagement rate, followers gained |
| Theme Performance | Engagement by content theme (pillar) |
| Platform Comparison | LinkedIn vs Twitter performance |
| Best Times | Heat map of best posting times |
| Top Posts | Highest performing content |

---

## 23. Phase 4: LLM Guardrails & Cost Control Architecture

### 23.1 Overview

As an LLM-powered product, ContentOS requires robust guardrails to:
- **Prevent cost explosion** from unlimited AI calls
- **Track usage** for billing and analytics
- **Protect against abuse** (rate limiting)
- **Ensure content safety** (moderation)
- **Handle failures gracefully** (fallbacks)

### 23.2 LLM Guardrails Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     LLM GUARDRAILS ARCHITECTURE                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  USER REQUEST                         AI GENERATION                          │
│  ────────────                         ─────────────                          │
│                                                                              │
│  ┌─────────────────┐                                                        │
│  │ Generate Topics │                                                        │
│  │ Generate Content│                                                        │
│  │ Analyze Voice   │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                    GUARDRAILS MIDDLEWARE                         │       │
│  ├─────────────────────────────────────────────────────────────────┤       │
│  │                                                                   │       │
│  │  1. RATE LIMIT CHECK                                              │       │
│  │     ├─ Daily call limit per user                                  │       │
│  │     ├─ Per-minute burst limit                                     │       │
│  │     └─ Return 429 if exceeded                                     │       │
│  │                                                                   │       │
│  │  2. QUOTA CHECK                                                   │       │
│  │     ├─ Monthly token quota per plan                               │       │
│  │     ├─ Free: 50K tokens/month                                     │       │
│  │     ├─ Pro: 500K tokens/month                                     │       │
│  │     └─ Return quota_exceeded if limit hit                         │       │
│  │                                                                   │       │
│  │  3. INPUT SANITIZATION                                            │       │
│  │     ├─ Check for prompt injection patterns                        │       │
│  │     ├─ Sanitize user-provided content                             │       │
│  │     └─ Block malicious inputs                                     │       │
│  │                                                                   │       │
│  └─────────────────────────────────────────────────────────────────┘       │
│           │                                                                  │
│           ▼ (If all checks pass)                                            │
│  ┌─────────────────┐                                                        │
│  │ Claude API Call │                                                        │
│  └────────┬────────┘                                                        │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                    POST-GENERATION                               │       │
│  ├─────────────────────────────────────────────────────────────────┤       │
│  │                                                                   │       │
│  │  4. USAGE TRACKING                                                │       │
│  │     ├─ Record input_tokens + output_tokens                        │       │
│  │     ├─ Calculate cost (tokens × rate)                             │       │
│  │     └─ Update user's monthly usage                                │       │
│  │                                                                   │       │
│  │  5. OUTPUT VALIDATION                                             │       │
│  │     ├─ Check for inappropriate content                            │       │
│  │     ├─ Validate response structure                                │       │
│  │     └─ Fallback if invalid                                        │       │
│  │                                                                   │       │
│  │  6. RESPONSE CACHING (optional)                                   │       │
│  │     ├─ Cache similar prompts                                      │       │
│  │     └─ Reduce redundant API calls                                 │       │
│  │                                                                   │       │
│  └─────────────────────────────────────────────────────────────────┘       │
│           │                                                                  │
│           ▼                                                                  │
│  ┌─────────────────┐                                                        │
│  │ Return Response │                                                        │
│  └─────────────────┘                                                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 23.3 Rate Limiting Strategy

| Limit Type | Free Tier | Pro Tier | Admin |
|------------|-----------|----------|-------|
| Calls per minute | 5 | 20 | Unlimited |
| Calls per day | 50 | 500 | Unlimited |
| Tokens per month | 50,000 | 500,000 | Unlimited |

### 23.4 Cost Monitoring Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     COST MONITORING FLOW                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  AI API CALL                          TRACKING                               │
│  ───────────                          ────────                               │
│                                                                              │
│  ┌─────────────────┐                 ┌─────────────────────────────────┐    │
│  │ Claude Response │                 │ ai_usage Table                   │    │
│  │ • input_tokens  │ ──► Record ──►  │ • user_id                        │    │
│  │ • output_tokens │                 │ • endpoint                       │    │
│  │ • model         │                 │ • tokens_input                   │    │
│  └─────────────────┘                 │ • tokens_output                  │    │
│                                      │ • cost_usd                       │    │
│                                      │ • model                          │    │
│                                      │ • created_at                     │    │
│                                      └─────────────────────────────────┘    │
│                                                   │                          │
│                                                   ▼                          │
│  ALERTS                              ┌─────────────────────────────────┐    │
│  ──────                              │ Admin Dashboard                  │    │
│  • Daily cost > $10 → Email admin    │ • Daily/monthly spend            │    │
│  • User cost > $5/day → Notify       │ • Per-user breakdown             │    │
│  • Unusual spike → Alert             │ • Per-endpoint breakdown         │    │
│                                      │ • Cost trends                    │    │
│                                      └─────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 23.5 Files and Components

| Component | File | Purpose |
|-----------|------|---------|
| Rate Limit Middleware | `lib/ai-rate-limit.ts` | Check and enforce rate limits |
| Usage Tracker | `lib/ai-usage.ts` | Record token usage and costs |
| Guardrails HOF | `lib/ai-guardrails.ts` | Wrap AI routes with all checks |
| Admin Dashboard | `app/(dashboard)/admin/ai-usage/page.tsx` | View usage analytics |
| Database Migration | `supabase/migrations/xxx_ai_usage.sql` | ai_usage table |

### 23.6 Token Pricing Reference (Claude Sonnet 4)

| Metric | Cost |
|--------|------|
| Input tokens | $3 per 1M tokens |
| Output tokens | $15 per 1M tokens |
| Average content generation | ~2,500 tokens = ~$0.04 |
| Average topic generation (7 days) | ~5,000 tokens = ~$0.08 |

---

## 24. Phase 4: AI Personalization Architecture

### 24.1 Overview

**Current State (Rule-Based):**
- `recommendPersona()` uses basic keyword matching (not AI)
- `THEME_TEMPLATES` are the same for all users regardless of profession
- Profile context is injected into prompts but pillars are not personalized

**Target State (True AI Personalization):**
- AI analyzes user profile to recommend persona with confidence scores
- AI generates profession-specific pillars based on profile
- Content generation deeply leverages user's expertise and industry

### 24.2 AI Personalization Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      AI PERSONALIZATION ARCHITECTURE                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  USER PROFILE INPUT                    AI ANALYSIS LAYER                     │
│  ──────────────────                    ──────────────────                     │
│  ┌──────────────────┐                  ┌────────────────────────────────┐   │
│  │ • Profession     │                  │         CLAUDE API              │   │
│  │ • Industry       │    ──────────►   │  ┌────────────────────────┐   │   │
│  │ • Experience     │                  │  │ Persona Analysis       │   │   │
│  │ • Goals          │                  │  │ - Profile keywords     │   │   │
│  │ • Bio (optional) │                  │  │ - Industry patterns    │   │   │
│  └──────────────────┘                  │  │ - Goal alignment       │   │   │
│                                        │  └────────────────────────┘   │   │
│                                        │              │                 │   │
│                                        │              ▼                 │   │
│                                        │  ┌────────────────────────┐   │   │
│                                        │  │ Pillar Generation      │   │   │
│                                        │  │ - Profession-specific  │   │   │
│                                        │  │ - Industry-relevant    │   │   │
│                                        │  │ - Goal-aligned         │   │   │
│                                        │  └────────────────────────┘   │   │
│                                        └────────────────────────────────┘   │
│                                                     │                        │
│                                                     ▼                        │
│  PERSONALIZATION OUTPUT                                                      │
│  ──────────────────────                                                      │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ RECOMMENDED PERSONA                    GENERATED PILLARS              │   │
│  │ ┌────────────────────┐                ┌───────────────────────────┐  │   │
│  │ │ {                  │                │ User A (Data Scientist):  │  │   │
│  │ │   persona: "thought│                │ ├─ ML Model Insights      │  │   │
│  │ │            -leader"│                │ ├─ Data Storytelling      │  │   │
│  │ │   confidence: 0.87 │                │ ├─ AI Career Growth       │  │   │
│  │ │   reasoning: "..."│                │ └─ Python/SQL Tips        │  │   │
│  │ │   alternatives: [] │                │                           │  │   │
│  │ │ }                  │                │ User B (Cyber Security):  │  │   │
│  │ └────────────────────┘                │ ├─ Threat Intelligence    │  │   │
│  │                                       │ ├─ Financial Security     │  │   │
│  │                                       │ ├─ CISO Leadership        │  │   │
│  │                                       │ └─ Compliance & Risk      │  │   │
│  │                                       └───────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 24.3 Personalization Layers

| Layer | Description | AI Involvement |
|-------|-------------|----------------|
| **1. Persona Recommendation** | Analyze profile to suggest best-fit persona | AI analyzes profession, industry, goals |
| **2. Pillar Generation** | Create profession-specific content pillars | AI generates custom pillars |
| **3. Topic Contextualization** | Topics relevant to user's expertise | Already implemented (profile context) |
| **4. Voice Learning** | Adapt to user's writing style | Partially implemented (voice analysis) |
| **5. Performance Optimization** | Suggest improvements based on engagement | Future (requires analytics) |

### 24.4 Data Flow for Personalization

```
┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│  User Profile  │────►│  AI Analysis   │────►│ Personalized   │
│  (Input)       │     │  (Claude API)  │     │ Config (Output)│
└────────────────┘     └────────────────┘     └────────────────┘
        │                      │                      │
        │                      │                      │
        ▼                      ▼                      ▼
┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│ • Profession   │     │ Persona Analysis│     │ • Recommended  │
│ • Industry     │     │ Pillar Generate │     │   Persona      │
│ • Experience   │     │ Voice Suggest   │     │ • Custom       │
│ • Goals        │     │                │     │   Pillars      │
│ • Bio          │     │                │     │ • Voice        │
└────────────────┘     └────────────────┘     │   Guidelines   │
                                              └────────────────┘
```

### 24.5 API Endpoints

| Endpoint | Purpose | Input | Output |
|----------|---------|-------|--------|
| `POST /api/onboarding/persona/analyze` | AI persona analysis | User profile | Recommended persona + confidence |
| `POST /api/onboarding/pillars/generate` | AI pillar generation | Profile + persona | Custom pillar list |
| `POST /api/voice/suggest` | AI voice suggestions | Profile + samples | Voice guidelines |

### 24.6 Guardrails Integration

All AI personalization endpoints will use the `withAIGuardrails()` wrapper:
- Rate limiting per user
- Token usage tracking
- Cost monitoring
- Error handling with fallback to rule-based logic

---

## 25. Phase 4: LLM Testing Architecture

### 25.1 Overview

Testing LLM-based features requires a different approach than traditional software testing due to:
- Non-deterministic outputs
- Quality-based validation (not exact match)
- Token costs per test run
- Prompt regression detection

### 25.2 Test Pyramid for AI Routes

```
                         ┌─────────────────┐
                         │   E2E / UAT     │  Live Claude API
                         │   (Staging)     │  Weekly, 100K budget
                        /─────────────────────\
                       │    Integration        │  Mocked Claude
                       │    (CI)               │  Every commit
                      /─────────────────────────\
                     │      Unit Tests           │  Mocked everything
                     │      (CI)                 │  Every commit
                    /─────────────────────────────\
                   │       Prompt Validation       │  No API calls
                   │       (Static analysis)       │  Every commit
                  └─────────────────────────────────┘
```

### 25.3 Test Types by Layer

| Layer | Tests Claude API? | Coverage Goal | Run Frequency | Cost |
|-------|-------------------|---------------|---------------|------|
| **Prompt Validation** | No | 100% prompts | Every commit | $0 |
| **Unit Tests** | Mocked | 100% functions | Every commit | $0 |
| **Integration Tests** | Mocked | All 7 routes | Every commit | $0 |
| **E2E Tests** | Yes (staging) | Key flows | Weekly | ~$10/run |
| **Regression Tests** | Yes (staging) | Before deploy | Pre-release | ~$20/run |

### 25.4 Quality Validation Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    QUALITY VALIDATION FLOW                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌───────────┐  │
│  │ Request  │────►│ Prompt       │────►│ Claude Mock/ │────►│ Response  │  │
│  │ Input    │     │ Builder      │     │ Live API     │     │ Parser    │  │
│  └──────────┘     └──────────────┘     └──────────────┘     └───────────┘  │
│                                                                   │          │
│                                                                   ▼          │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                     QUALITY VALIDATORS                                │   │
│  │  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐         │   │
│  │  │ Structure      │  │ Length         │  │ Relevance      │         │   │
│  │  │ Validator      │  │ Validator      │  │ Validator      │         │   │
│  │  │ - JSON valid   │  │ - Min/max      │  │ - Keywords     │         │   │
│  │  │ - Fields exist │  │ - Per platform │  │ - Context      │         │   │
│  │  └────────────────┘  └────────────────┘  └────────────────┘         │   │
│  │                                                                       │   │
│  │  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐         │   │
│  │  │ Voice          │  │ Platform       │  │ Cost           │         │   │
│  │  │ Validator      │  │ Validator      │  │ Validator      │         │   │
│  │  │ - Tone match   │  │ - LI format    │  │ - Token usage  │         │   │
│  │  │ - Style match  │  │ - Twitter fmt  │  │ - Budget check │         │   │
│  │  └────────────────┘  └────────────────┘  └────────────────┘         │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                      │                                       │
│                                      ▼                                       │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                     QUALITY SCORE (0-100)                             │   │
│  │  Pass: >= 80%    |    Warn: 60-79%    |    Fail: < 60%               │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 25.5 Test Categories

| Category | Purpose | Files |
|----------|---------|-------|
| **Prompt Validation** | Ensure prompts include context, are well-formed | Static checks |
| **Output Quality** | Validate structure, length, relevance | `quality-validators.ts` |
| **Regression Testing** | Detect quality degradation after prompt changes | Baseline comparison |
| **Cost Monitoring** | Track token usage per test | `ai-usage.ts` integration |
| **Guardrail Testing** | Verify rate limits and safety checks | `guardrails.test.ts` |
| **Edge Cases** | Empty inputs, max tokens, malformed JSON | Per-route tests |

### 25.6 Mock Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         MOCK ARCHITECTURE                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Test Files                     Mock Layer                                   │
│  ──────────                     ──────────                                   │
│                                                                              │
│  topics.test.ts  ─────────┐    ┌─────────────────────────────────────┐      │
│  content.test.ts ─────────┼───►│         claude-mock.ts               │      │
│  template.test.ts ────────┤    │  ┌─────────────────────────────────┐│      │
│  repurpose.test.ts ───────┤    │  │ createMockClaudeResponse()     ││      │
│  trends.test.ts ──────────┤    │  │ createTopicsResponse()         ││      │
│  voice.test.ts ───────────┤    │  │ createContentResponse()        ││      │
│  pillars.test.ts ─────────┘    │  │ createErrorResponse()          ││      │
│                                │  └─────────────────────────────────┘│      │
│                                └─────────────────────────────────────┘      │
│                                              │                               │
│                                              ▼                               │
│                                ┌─────────────────────────────────────┐      │
│                                │         fixtures.ts                  │      │
│                                │  • Mock user profiles                │      │
│                                │  • Mock pillars                      │      │
│                                │  • Expected output templates         │      │
│                                └─────────────────────────────────────┘      │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 25.7 Test File Structure

```
__tests__/
├── llm/                           # LLM-specific tests
│   ├── topics.test.ts             # Topic generation (8 tests)
│   ├── content.test.ts            # Content generation (10 tests)
│   ├── template.test.ts           # Template generation (6 tests)
│   ├── repurpose.test.ts          # Content repurposing (8 tests)
│   ├── trends.test.ts             # Trend analysis (6 tests)
│   ├── voice-analyze.test.ts      # Voice analysis (8 tests)
│   ├── pillars-review.test.ts     # Pillar review (10 tests)
│   └── guardrails.test.ts         # Rate limiting, costs (6 tests)
├── helpers/
│   ├── claude-mock.ts             # Mock Claude API responses
│   ├── quality-validators.ts      # Output quality validation
│   └── fixtures.ts                # Test data fixtures
```

### 25.8 CI/CD Integration

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CI/CD PIPELINE                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  EVERY COMMIT (CI)                         WEEKLY (Staging)                  │
│  ─────────────────                         ────────────────                  │
│  ┌──────────────────────────┐              ┌──────────────────────────┐     │
│  │ 1. Prompt validation     │              │ 1. Live API tests        │     │
│  │ 2. Unit tests (mocked)   │              │ 2. Quality regression    │     │
│  │ 3. Integration (mocked)  │              │ 3. Cost validation       │     │
│  │ 4. Quality validators    │              │ 4. UAT scenarios         │     │
│  └──────────────────────────┘              └──────────────────────────┘     │
│         │                                           │                        │
│         ▼                                           ▼                        │
│  Time: ~2 min                               Time: ~15 min                    │
│  Cost: $0                                   Budget: 100K tokens/week         │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 25.9 Quality Metrics

| Metric | Route | Threshold | Alert |
|--------|-------|-----------|-------|
| Structure compliance | All | 100% | Fail test |
| Length compliance | content, template | 95% | Fail test |
| Context usage | topics, content | 90% | Warn |
| Relevance score | topics | 80% | Warn |
| Token efficiency | All | < 120% | Log |
| Quality regression | All | < 5% drop | Alert |

---

## 26. Phase 4: Priya (Personal Brand Builder) E2E Scope

### 26.1 Overview

**Phase 4 Focus:** Complete end-to-end experience for Personal Brand Builder (Priya) persona with full AI features.

**Goal:** Validate if ContentOS AI actually helps users create better content before expanding to other personas.

**Primary Test User:** `personalbrand@test.com` (password set via env vars)

### 26.2 Priya Persona Definition

| Attribute | Value |
|-----------|-------|
| **Persona ID** | `personal-brand` |
| **Name** | Personal Brand Builder |
| **Target User** | Professionals wanting to be known in their field |
| **Profile** | 28-45 years old, any industry, wants to establish expertise |
| **Goals** | Build reputation, get opportunities (jobs, clients, speaking) |
| **Frustrations** | "I don't know what to post", feels inauthentic, no strategy |
| **Primary Platform** | LinkedIn |
| **Content Frequency** | 3-5 posts/week |
| **Time Available** | 15-20 min/week for content |

### 26.3 Priya's Themes (AI-Generated, Not Templates)

**Current State (Generic Templates):**
```
All users see same themes:
- Industry Insights
- Career Advice
- Personal Stories
- Networking
```

**Phase 4 Target (AI-Generated Personalized Pillars):**
```
Priya (Senior Data Scientist in AI/ML) gets:
- "ML in Production" - Real-world deployment challenges
- "Data Leadership" - IC to lead transition
- "AI Ethics & Impact" - Responsible AI perspective
- "Career in Data Science" - 8-year journey lessons
```

### 26.4 Phase 4 E2E Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PRIYA E2E FLOW (Phase 4)                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  1. REGISTER                                                                 │
│     └─► personalbrand@test.com creates account                              │
│                                                                              │
│  2. PROFILE (Onboarding Step 1)                                             │
│     └─► Profession: "Senior Data Scientist"                                 │
│     └─► Industry: "AI/ML"                                                   │
│     └─► Goals: "Build thought leadership, get speaking opportunities"       │
│                                                                              │
│  3. PERSONA (Onboarding Step 2) - AI POWERED                                │
│     └─► AI analyzes profile                                                 │
│     └─► Returns: "personal-brand" with 89% confidence                       │
│     └─► Shows reasoning: "Your goals focus on reputation..."               │
│     └─► User confirms or overrides                                          │
│                                                                              │
│  4. THEMES (Onboarding Step 3) - AI POWERED                                 │
│     └─► AI generates personalized pillars based on profession               │
│     └─► "ML in Production", "Data Leadership", "AI Ethics", "Career"       │
│     └─► User can edit or use templates as fallback                          │
│                                                                              │
│  5. CONTEXT (Onboarding Step 4)                                             │
│     └─► Answer theme-specific questions                                     │
│     └─► Context stored for content generation                               │
│                                                                              │
│  6. SCHEDULE + VOICE (Onboarding Steps 5-6)                                 │
│     └─► Timezone saved correctly (not hardcoded IST)                        │
│     └─► Voice: Professional, Storytelling style                             │
│                                                                              │
│  7. GENERATE TOPICS                                                          │
│     └─► AI generates topics using personalized pillars + context            │
│     └─► Topics are profession-specific, not generic                         │
│                                                                              │
│  8. GENERATE CONTENT                                                         │
│     └─► LinkedIn posts deeply aware of Data Science expertise               │
│     └─► Content matches professional voice                                  │
│                                                                              │
│  9. SCHEDULE POST                                                            │
│     └─► Timezone correct (user's local time, not IST)                       │
│     └─► Post scheduled to Typefully                                         │
│                                                                              │
│  10. SUCCESS VALIDATION                                                      │
│      └─► Content quality feels personalized                                 │
│      └─► AI actually helped (not just generic text generation)              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 26.5 Phase 4 Tasks Summary

| Task ID | Task | AI Feature? | Priority |
|---------|------|-------------|----------|
| P4-PRIYA-01 | Add personal-brand persona | No | P0 |
| P4-PRIYA-02 | AI Persona Analysis API | **Yes** | P0 |
| P4-PRIYA-03 | AI Pillar Generation API | **Yes** | P0 |
| P4-PRIYA-04 | AI Personalization Library | **Yes** | P0 |
| P4-PRIYA-05 | Update persona page for AI | **Yes** | P0 |
| P4-PRIYA-06 | Update themes page for AI pillars | **Yes** | P0 |
| P4-PRIYA-07 | Improve content prompts | **Yes** | P0 |
| P4-PRIYA-08 | Basic AI rate limiting | No | P0 |
| P4-PRIYA-09 | Timezone database field | No | P0 |
| P4-PRIYA-10 | Timezone settings UI | No | P0 |
| P4-PRIYA-11 | Timezone schedule API | No | P0 |
| P4-PRIYA-12 | Fix sidebar user display | No | P1 |
| P4-PRIYA-13 | E2E validation test | No | P0 |

### 26.6 Success Criteria

- [ ] Personal Brand Builder persona available in onboarding
- [ ] AI recommends persona with confidence score (not keyword matching)
- [ ] AI generates personalized pillars based on profession
- [ ] Topics are profession-specific (Data Scientist gets ML topics)
- [ ] Content deeply references user's expertise
- [ ] Timezone works correctly for scheduling
- [ ] User feels AI actually helped (subjective validation)

### 26.7 What Moves to Phase 5

| Category | Items |
|----------|-------|
| Other Personas | Builder, Thought Leader, Career Professional refinement |
| Full LLM Guardrails | Admin dashboard, cost alerts, detailed tracking |
| LLM Testing | Automated tests, mocks, validators |
| Advanced AI | Voice learning, performance recommendations |
| Infrastructure | Dev/staging environments, CI/CD |
| Performance | O(1) session validation |

---

## 27. Multi-Agent Architecture (Phase 4A/B/C - February 2026)

### 27.1 Overview

ContentOS 2.0 introduces a **Hybrid Multi-Agent Architecture** using LangGraph.js for workflow orchestration and direct Anthropic SDK for AI calls. This architecture enables intelligent, personalized content creation that surpasses generic AI tools.

### 27.2 Framework Decision

**Selected: Hybrid (LangGraph.js + Direct Claude API)**

| Component | Technology | Reason |
|-----------|------------|--------|
| Workflow Orchestration | LangGraph.js | Production-grade state management, durable execution |
| AI Calls | Direct Anthropic SDK | Full Claude feature access, no abstraction overhead |
| State Management | LangGraph StateGraph | Persistent state across agent transitions |
| Error Handling | LangGraph checkpoints | Resume from failures automatically |

**Rejected Alternatives:**
- Pure LangGraph.js (via LangChain): +50-100ms overhead per call
- CrewAI: Less workflow control, newer/less tested
- AutoGen: Better for conversational, not content pipelines

### 27.3 Agent Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     CONTENT GROWTH ORCHESTRATOR                      │
│                    (LangGraph StateGraph Router)                     │
└────────────────────────────────┬────────────────────────────────────┘
                                 │
        ┌────────────────────────┼────────────────────────────────┐
        │                        │                                │
        ▼                        ▼                                ▼
┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐
│   PROFILE AGENT   │  │  STRATEGY AGENT   │  │   CREATOR AGENT   │
│   (lib/agents/    │  │   (lib/agents/    │  │   (lib/agents/    │
│   profile-agent)  │  │   strategy-agent) │  │   creator-agent)  │
├───────────────────┤  ├───────────────────┤  ├───────────────────┤
│ • Deep profile    │  │ • Algorithm-aware │  │ • Template-based  │
│   analysis        │  │   pillar design   │  │   generation      │
│ • Persona         │  │ • Posting cadence │  │ • Voice matching  │
│   detection       │  │ • Trend surfacing │  │ • Hook optimizer  │
│ • Voice learning  │  │ • Competition     │  │ • Format selector │
│                   │  │   analysis        │  │                   │
└───────────────────┘  └───────────────────┘  └───────────────────┘
        │                        │                                │
        └────────────────────────┼────────────────────────────────┘
                                 ▼
                  ┌───────────────────────────┐
                  │      OPTIMIZER AGENT      │
                  │   (lib/agents/optimizer)  │
                  ├───────────────────────────┤
                  │ • Algorithm compliance    │
                  │ • Engagement prediction   │
                  │ • A/B variant creation    │
                  │ • Hook scoring (0-100)    │
                  └───────────────────────────┘
                                 │
                                 ▼
                  ┌───────────────────────────┐
                  │      ANALYST AGENT        │
                  │   (lib/agents/analyst)    │
                  ├───────────────────────────┤
                  │ • Engagement tracking     │
                  │ • Strategy refinement     │
                  │ • Week-over-week insights │
                  │ • Growth trajectory       │
                  └───────────────────────────┘
```

### 27.4 Agent Responsibilities

| Agent | Purpose | Inputs | Outputs |
|-------|---------|--------|---------|
| **Profile Agent** | Understand who the user is | Profile, bio, past posts | Persona, voice signature, expertise areas |
| **Strategy Agent** | Plan what content to create | Persona, goals, trends | Pillars, topics, schedule |
| **Creator Agent** | Generate the actual content | Topic, voice, template | LinkedIn draft, X draft |
| **Optimizer Agent** | Ensure algorithm compliance | Draft content | Scored content (0-100), improvement suggestions |
| **Analyst Agent** | Learn from performance | Engagement data | Strategy adjustments, insights |

### 27.5 State Schema

```typescript
// lib/agents/state.ts
import { z } from "zod";

export const ContentStateSchema = z.object({
  // User context
  userId: z.string().uuid(),
  profile: z.object({
    profession: z.string(),
    industry: z.string(),
    experience: z.number(),
    goals: z.string(),
    bio: z.string().optional(),
  }),

  // Agent outputs
  persona: z.object({
    type: z.enum(["builder", "thought-leader", "career", "personal-brand"]),
    confidence: z.number().min(0).max(100),
    reasoning: z.string(),
  }).optional(),

  voiceSignature: z.object({
    tone: z.string(),
    patterns: z.array(z.string()),
    vocabulary: z.array(z.string()),
  }).optional(),

  pillars: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    aiGenerated: z.boolean(),
  })).optional(),

  topic: z.object({
    title: z.string(),
    hook: z.string(),
    pillarId: z.string(),
  }).optional(),

  content: z.object({
    linkedin: z.string().optional(),
    twitter: z.string().optional(),
    scores: z.object({
      overall: z.number(),
      hookStrength: z.number(),
      engagementPotential: z.number(),
      algorithmCompliance: z.number(),
    }).optional(),
  }).optional(),

  // Workflow control
  currentStep: z.enum([
    "analyze_profile",
    "detect_persona",
    "generate_pillars",
    "create_content",
    "optimize_content",
    "complete"
  ]),
  errors: z.array(z.string()).default([]),
});

export type ContentState = z.infer<typeof ContentStateSchema>;
```

### 27.6 Algorithm Intelligence

#### LinkedIn Algorithm Factors (2026)

| Factor | Weight | Agent Implementation |
|--------|--------|---------------------|
| Comment quality | 8x likes | Creator adds engaging questions |
| Dwell time | High | Optimizer suggests carousel format |
| First 60 min engagement | Critical | Strategy recommends optimal times |
| Content completion | New 2026 | Optimizer checks length |
| Creator authority | Growing | Profile tracks topic consistency |

#### X/Twitter Algorithm Factors (2026)

| Factor | Weight | Agent Implementation |
|--------|--------|---------------------|
| Retweets | 20x | Creator crafts quotable lines |
| Replies | 13.5x | Creator adds conversation hooks |
| Profile clicks | 12x | Optimizer strengthens first line |
| Bookmarks | 10x | Creator adds actionable value |

### 27.7 Algorithm Compliance Scoring

```typescript
interface AlgorithmScore {
  overall: number;          // 0-100 composite
  hookStrength: number;     // First line effectiveness
  engagementPotential: number; // Likely to get comments
  formatCompliance: number; // Follows best practices
  penalties: string[];      // Issues: "Too many hashtags", "External link"
  suggestions: string[];    // "Add a question at the end"
}
```

### 27.8 Content Templates

ContentOS includes 20 algorithm-optimized templates:

**LinkedIn (10 templates):**
1. "How I" Story - 8.2% avg engagement
2. Contrarian Take - 6.8% engagement
3. Lessons Learned - 6.2% engagement
4. Behind the Scenes - 5.9% engagement
5. Data/Research Share - 5.7% engagement
6. Tool/Resource List - 5.5% engagement
7. Personal Milestone - 5.3% engagement
8. Industry Prediction - 5.1% engagement
9. Question Post - 4.9% engagement
10. Carousel/Document - 4.7% engagement (highest dwell time)

**X/Twitter (10 templates):**
1. Hook Thread (5-tweet)
2. Story Thread
3. Listicle Single Tweet
4. Hot Take
5. Build in Public Update
6. Tool Discovery
7. Lesson Thread
8. Question Tweet
9. Quote Commentary
10. Milestone Announcement

### 27.9 New Directory Structure

```
web/lib/agents/
├── state.ts              # ContentState schema (Zod)
├── orchestrator.ts       # LangGraph StateGraph
├── profile-agent.ts      # User analysis
├── strategy-agent.ts     # Content planning
├── creator-agent.ts      # Content generation
├── optimizer-agent.ts    # Algorithm scoring
├── analyst-agent.ts      # Performance learning
├── voice-agent.ts        # Voice learning
└── hook-scorer.ts        # Hook effectiveness prediction

web/lib/templates/
├── linkedin-templates.ts # 10 LinkedIn templates
└── twitter-templates.ts  # 10 X/Twitter templates

web/app/api/agents/
├── analyze-persona/route.ts   # POST - AI persona detection
├── generate-pillars/route.ts  # POST - AI pillar generation
├── generate-content/route.ts  # POST - Full agent pipeline
└── score-content/route.ts     # POST - Algorithm scoring
```

### 27.10 API Endpoints

| Endpoint | Method | Purpose | Agent(s) Used |
|----------|--------|---------|---------------|
| `/api/agents/analyze-persona` | POST | AI persona detection | Profile Agent |
| `/api/agents/generate-pillars` | POST | AI pillar generation | Strategy Agent |
| `/api/agents/generate-content` | POST | Full content pipeline | All 5 agents |
| `/api/agents/score-content` | POST | Algorithm compliance check | Optimizer Agent |
| `/api/agents/learn-voice` | POST | Deep voice analysis | Voice Agent |

### 27.11 Dependencies

```json
{
  "@langchain/langgraph": "^0.2.x",
  "@langchain/core": "^0.3.x",
  "@anthropic-ai/sdk": "^0.x.x",
  "zod": "^3.x"
}
```

### 27.12 Implementation Timeline

| Day | Focus | Deliverables |
|-----|-------|--------------|
| Day 1 | Foundation | LangGraph setup, state schema, Profile + Strategy agents |
| Day 2 | Content Agents | Creator + Optimizer agents, orchestrator, templates |
| Day 3 | Voice & Personalization | Voice agent, persona API, pillar API, hook scorer |
| Day 4 | Dashboard | Algorithm checker UI, score preview, performance dashboard |
| Day 5 | Integration | Full pipeline, one-click generation, sidebar fix, rate limiting |
| Day 6 | Testing | 50+ E2E tests, 100+ unit tests, performance testing |
| Day 7 | Deployment | Production deploy, documentation, personal testing |

---

## 28. Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | Jan 2026 | System | Initial HLD for MVP |
| 2.0 | Jan 2026 | System | Phase 2: Multi-user, personas, context injection, data isolation |
| 3.0 | Jan 2026 | System | Phase 3: Content repurposing, trend analysis, voice learning, engagement metrics |
| 3.1 | Jan 2026 | System | Phase 3: Added Role-Based Access Control (RBAC) architecture |
| 3.2 | Jan 2026 | System | Phase 4: Added LLM Guardrails & Cost Control architecture |
| 3.3 | Jan 2026 | System | Phase 4: Added AI Personalization architecture (Section 24) |
| 3.4 | Jan 2026 | System | Phase 4: Added LLM Testing architecture (Section 25) |
| 3.5 | Jan 2026 | System | Phase 4: Added Priya E2E scope (Section 26) - focused on Personal Brand Builder with AI |
| 3.6 | Feb 2026 | System | Phase 4A/B/C: Added Multi-Agent Architecture (Section 27) - LangGraph + Claude hybrid, 5 agents, algorithm intelligence |

---

*This document provides a high-level architectural overview. For detailed implementation specifications, refer to the Low-Level Design (LLD) document.*
