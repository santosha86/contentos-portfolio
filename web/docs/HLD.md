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
| **Builder** | Indie hackers, founders building products | Twitter | Build-in-Public, Product Updates, Founder Journey, Lessons Learned |
| **Thought Leader** | Industry experts, executives | LinkedIn | Industry Insights, Trends, Thought Leadership, How-To Guides |
| **Career Professional** | Professionals building personal brand | LinkedIn | Career Advice, Industry News, Personal Stories, Networking |

### 14.3 AI Persona Recommendation Algorithm

```
USER PROFILE TEXT
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│              KEYWORD MATCHING                            │
├─────────────────────────────────────────────────────────┤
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
   RECOMMENDED PERSONA (with confidence scores)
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

## 23. Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | Jan 2026 | System | Initial HLD for MVP |
| 2.0 | Jan 2026 | System | Phase 2: Multi-user, personas, context injection, data isolation |
| 3.0 | Jan 2026 | System | Phase 3: Content repurposing, trend analysis, voice learning, engagement metrics |
| 3.1 | Jan 2026 | System | Phase 3: Added Role-Based Access Control (RBAC) architecture |

---

*This document provides a high-level architectural overview. For detailed implementation specifications, refer to the Low-Level Design (LLD) document.*
