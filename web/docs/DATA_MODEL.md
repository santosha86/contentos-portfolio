# Data Model - SM Automation (ContentOS)

> **Objective:** This document defines the complete data model for SM Automation, including all entities, relationships, constraints, and data flows. It serves as the single source of truth for database schema design.

**Last Updated:** 2026-01-22
**Version:** 3.0 (Phase 3 - RBAC)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Entity Relationship Diagram](#2-entity-relationship-diagram)
3. [Core Entities](#3-core-entities)
4. [Entity Definitions](#4-entity-definitions)
5. [Relationships](#5-relationships)
6. [Data Flows](#6-data-flows)
7. [Indexes & Constraints](#7-indexes--constraints)
8. [Migration Notes](#8-migration-notes)

---

## 1. Overview

### 1.1 Storage Strategy

| Phase | Storage | Reason |
|-------|---------|--------|
| Phase 1 | Google Sheets (single user) | Simple, free, already working |
| Phase 2 | Google Sheets (multi-user) | Validate flow before migration |
| Phase 3 | Supabase/PostgreSQL | Scalability, proper auth, real-time |

### 1.2 Design Principles

1. **User Isolation:** All user data is scoped by `user_id`
2. **Soft Deletes:** Use `status` field instead of hard deletes
3. **Audit Trail:** `created_at` and `updated_at` on all entities
4. **Consistency:** Same ID format across all entities
5. **Flexibility:** JSON fields for extensible data (goals, context)

### 1.3 ID Generation Strategy

| Entity | ID Format | Example |
|--------|-----------|---------|
| User | `usr_` + UUID(8) | `usr_a1b2c3d4` |
| Session | `ses_` + UUID(12) | `ses_x9y8z7w6v5u4` |
| Profile | Same as user_id | `usr_a1b2c3d4` |
| Pillar/Theme | `P` + number | `P1`, `P2`, `P3` |
| Content | `date-pillar-seq` | `2026-01-17-P1-1` |
| Angle | `A` + number | `A1`, `A2` |

---

## 2. Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        ENTITY RELATIONSHIP DIAGRAM                               │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                  │
│  ┌──────────────┐         ┌──────────────────┐                                  │
│  │    USERS     │────────▶│   USER_PROFILES  │                                  │
│  │   (1 user)   │   1:1   │  (profile data)  │                                  │
│  └──────┬───────┘         └──────────────────┘                                  │
│         │                                                                        │
│         │ 1:N                                                                    │
│         ▼                                                                        │
│  ┌──────────────┐                                                               │
│  │   SESSIONS   │  (active login sessions)                                      │
│  └──────────────┘                                                               │
│                                                                                  │
│         │                                                                        │
│         │ user_id (FK)                                                          │
│         ▼                                                                        │
│  ┌──────────────┐         ┌──────────────────┐        ┌──────────────────┐     │
│  │   PILLARS    │────────▶│  THEME_CONTEXT   │        │     SCHEDULE     │     │
│  │  (themes)    │   1:N   │ (per-theme info) │        │  (day → pillar)  │     │
│  └──────┬───────┘         └──────────────────┘        └──────────────────┘     │
│         │                                                                        │
│         │ pillar_id (FK)                                                        │
│         ▼                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐          │
│  │                      CONTENT_CALENDAR                             │          │
│  │  (topics, drafts, scheduled posts - the main content table)      │          │
│  └──────────────────────────────────────────────────────────────────┘          │
│         │                                                                        │
│         │ references                                                             │
│         ▼                                                                        │
│  ┌──────────────┐         ┌──────────────────┐        ┌──────────────────┐     │
│  │    ANGLES    │         │      VOICE       │        │    TEMPLATES     │     │
│  │ (content     │         │  (tone, style)   │        │ (build-in-public │     │
│  │  angles)     │         │                  │        │  templates)      │     │
│  └──────────────┘         └──────────────────┘        └──────────────────┘     │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

LEGEND:
────▶  One-to-One (1:1)
────▶  One-to-Many (1:N) with cardinality noted
FK     Foreign Key reference
```

### 2.1 Relationship Summary

| Parent | Child | Relationship | FK Column |
|--------|-------|--------------|-----------|
| Users | UserProfiles | 1:1 | user_id |
| Users | Sessions | 1:N | user_id |
| Users | UserRoles | 1:N | user_id |
| Users | Pillars | 1:N | user_id |
| Users | Schedule | 1:N | user_id |
| Users | Voice | 1:1 | user_id |
| Users | Content_Calendar | 1:N | user_id |
| **Roles** | **UserRoles** | **1:N** | **role_id** |
| **Roles** | **RolePermissions** | **1:N** | **role_id** |
| **Permissions** | **RolePermissions** | **1:N** | **permission_id** |
| Pillars | ThemeContext | 1:N | user_id + pillar_id |
| Pillars | Content_Calendar | 1:N | pillar_id |
| Angles | Content_Calendar | 1:N | angle_id |

---

## 3. Core Entities

### 3.1 Entity List

| Entity | Table Name | Purpose | Phase | Status |
|--------|------------|---------|-------|--------|
| Users | users | User accounts & authentication | P2 | ✅ Complete |
| UserProfiles | user_profiles | User profile & persona data | P2 | ✅ Complete |
| Sessions | sessions | Active login sessions | P2 | ✅ Complete |
| **Roles** | **roles** | **Predefined user roles (RBAC)** | **P3 NEW** | ✅ Complete |
| **Permissions** | **permissions** | **Permission definitions** | **P3 NEW** | ✅ Complete |
| **RolePermissions** | **role_permissions** | **Role-to-permission mapping** | **P3 NEW** | ✅ Complete |
| **UserRoles** | **user_roles** | **User-to-role assignment** | **P3 NEW** | ✅ Complete |
| **LoginAttempts** | **login_attempts** | **Rate limiting for login** | **P3 NEW** | ✅ Complete |
| **PermissionCache** | **user_permission_cache** | **Cached user permissions** | **P3 NEW** | ✅ Complete |
| **AuditLog** | **audit_log** | **Security event tracking** | **P3 NEW** | ✅ Complete |
| ThemeContext | theme_context | Per-theme context for AI | P2 | ✅ Complete |
| Templates | templates | Content templates (build-in-public, etc.) | P2 | ✅ Complete |
| Settings | settings | Application & user settings | P2 | ✅ Complete |
| Pillars | pillars | Content themes/pillars | P1 | ✅ Complete |
| Schedule | schedule | Weekly day→pillar mapping | P1 | ✅ Complete |
| Voice | voice | Tone, style, audience settings | P1 | ✅ Complete |
| Angles | angles | Content angle definitions | P1 | ✅ Complete |
| Content | content_calendar | Main content data | P1 | ✅ Complete |
| PasswordResets | password_resets | Password reset tokens | P2 | ✅ Complete |

**Notes:**
- CTAs are stored directly in Content_Calendar (not a separate sheet)
- Templates currently hardcoded in `web/app/templates/page.tsx` - will migrate to Config_Templates
- Various settings hardcoded in API routes - will migrate to Config_Settings

---

## 4. Entity Definitions

### 4.1 Config_Users (NEW - Phase 2)

> **Purpose:** Store user account information for authentication

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | PK, NOT NULL, UNIQUE | Unique user identifier | `usr_a1b2c3d4` |
| email | String | NOT NULL, UNIQUE | Login email address | `user@example.com` |
| password_hash | String | NOT NULL | bcrypt hashed password | `$2b$10$...` |
| name | String | NOT NULL | Display name | `Santosh` |
| persona | String | NULL | Selected persona type | `indie_hacker` |
| onboarding_step | String | DEFAULT 'pending' | Current onboarding step | `completed` |
| onboarding_completed | Boolean | DEFAULT FALSE | Has completed onboarding | `TRUE` |
| email_verified | Boolean | DEFAULT FALSE | Email verified status | `FALSE` |
| created_at | DateTime | NOT NULL | Account creation time | `2026-01-17T10:00:00Z` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-17T15:30:00Z` |
| last_login_at | DateTime | NULL | Last successful login | `2026-01-17T15:30:00Z` |
| status | String | DEFAULT 'active' | Account status | `active` |

**Possible Values:**
- `persona`: `personal_brand` | `indie_hacker` | `solo_founder`
- `onboarding_step`: `pending` | `profile` | `persona` | `themes` | `context` | `schedule` | `voice` | `completed`
- `status`: `active` | `inactive` | `suspended`

**Indexes:**
- PRIMARY KEY: `user_id`
- UNIQUE: `email`

---

### 4.2 Roles (NEW - Phase 3 RBAC)

> **Purpose:** Define user roles for Role-Based Access Control (RBAC)

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Unique role identifier | `uuid-v4` |
| name | String | NOT NULL, UNIQUE | Role name (system key) | `admin` |
| display_name | String | NOT NULL | Human-readable name | `Administrator` |
| description | Text | NULL | Role description | `Full system access...` |
| is_system | Boolean | DEFAULT FALSE | System role (cannot delete) | `TRUE` |
| priority | Integer | DEFAULT 0 | Role hierarchy (higher = more) | `100` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-22T10:00:00Z` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-22T10:00:00Z` |

**Default Roles:**

| Name | Display Name | Priority | Access Level |
|------|--------------|----------|--------------|
| `admin` | Administrator | 100 | Full system access, user management, settings, billing |
| `user` | User | 50 | Standard user, own content only |
| `team_member` | Team Member | 40 | Shared workspace access for collaboration |
| `viewer` | Viewer | 10 | Read-only access to shared content |

**Indexes:**
- PRIMARY KEY: `id`
- UNIQUE: `name`

---

### 4.3 Permissions (NEW - Phase 3 RBAC)

> **Purpose:** Define granular permissions for resources and actions

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Unique permission identifier | `uuid-v4` |
| name | String | NOT NULL, UNIQUE | Permission key | `content:create` |
| display_name | String | NOT NULL | Human-readable name | `Create Content` |
| description | Text | NULL | Permission description | `Create new content items` |
| resource | String | NOT NULL | Resource being protected | `content` |
| action | String | NOT NULL | Action on resource | `create` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-22T10:00:00Z` |

**Permission Categories:**

| Resource | Permissions |
|----------|-------------|
| `content` | create, read, read_own, update, update_own, delete, delete_own, publish, publish_own |
| `users` | create, read, update, delete, manage_roles |
| `profile` | read, update |
| `pillars` | create, read, update, delete |
| `schedule` | read, update |
| `voice` | read, update |
| `settings` | read, update, read_global, update_global |
| `templates` | read, create, update, delete, manage_system |
| `analytics` | read, read_all |
| `team` | invite, remove, manage |

**Indexes:**
- PRIMARY KEY: `id`
- UNIQUE: `name`

---

### 4.4 RolePermissions (NEW - Phase 3 RBAC)

> **Purpose:** Map roles to permissions (many-to-many relationship)

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Unique mapping identifier | `uuid-v4` |
| role_id | UUID | FK→roles, NOT NULL | Reference to role | `uuid-v4` |
| permission_id | UUID | FK→permissions, NOT NULL | Reference to permission | `uuid-v4` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-22T10:00:00Z` |

**Indexes:**
- PRIMARY KEY: `id`
- UNIQUE: `role_id, permission_id`
- INDEX: `role_id`
- INDEX: `permission_id`

---

### 4.5 UserRoles (NEW - Phase 3 RBAC)

> **Purpose:** Assign roles to users (many-to-many with context)

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Unique assignment identifier | `uuid-v4` |
| user_id | UUID | FK→users, NOT NULL | Reference to user | `uuid-v4` |
| role_id | UUID | FK→roles, NOT NULL | Reference to role | `uuid-v4` |
| assigned_by | UUID | FK→users, NULL | Who assigned the role | `uuid-v4` |
| assigned_at | DateTime | NOT NULL | When role was assigned | `2026-01-22T10:00:00Z` |
| expires_at | DateTime | NULL | Role expiry (NULL = never) | `2027-01-22T10:00:00Z` |
| is_active | Boolean | DEFAULT TRUE | Role currently active | `TRUE` |
| notes | Text | NULL | Reason for assignment | `Promoted to admin` |

**Role Assignment Rules:**
- New users automatically get the `user` role
- A user can have multiple roles (e.g., user + team_member)
- Roles can have expiration dates for temporary access
- Only admins can assign/remove roles

**Indexes:**
- PRIMARY KEY: `id`
- UNIQUE: `user_id, role_id`
- INDEX: `user_id`
- INDEX: `role_id`
- INDEX: `user_id, is_active`

---

### 4.6 LoginAttempts (NEW - Phase 3 Security)

> **Purpose:** Track login attempts for rate limiting (per Architecture Review 2.1)

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Unique attempt identifier | `uuid-v4` |
| email | String | NOT NULL | Email attempted | `user@example.com` |
| ip_address | String | NULL | Client IP (IPv6 compatible) | `192.168.1.1` |
| user_agent | Text | NULL | Browser user agent | `Mozilla/5.0...` |
| success | Boolean | NOT NULL | Login succeeded | `FALSE` |
| attempted_at | DateTime | NOT NULL | When attempt occurred | `2026-01-22T10:00:00Z` |

**Rate Limiting Rules:**
- Max 5 failed attempts per 15 minutes per email
- Max 5 failed attempts per 15 minutes per IP
- Attempts cleared after successful login
- Old attempts auto-deleted after 24 hours

**Database Functions:**
- `is_login_rate_limited(email, ip, max_attempts, window_minutes)` - Check if rate limited
- `record_login_attempt(email, success, ip, user_agent)` - Record attempt
- `clear_login_attempts(email)` - Clear after successful login

**Indexes:**
- PRIMARY KEY: `id`
- INDEX: `email`
- INDEX: `ip_address`
- INDEX: `attempted_at`

---

### 4.6a UserPermissionCache (NEW - Phase 3 Performance)

> **Purpose:** Cache user permissions for fast lookups (per Architecture Review Section 7)

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Cache entry identifier | `uuid-v4` |
| user_id | UUID | FK→users, UNIQUE | Reference to user | `uuid-v4` |
| permissions | Text[] | NOT NULL | Array of permission names | `['content:create', 'content:read']` |
| roles | Text[] | NOT NULL | Array of role names | `['user', 'team_member']` |
| cached_at | DateTime | NOT NULL | When cached | `2026-01-22T10:00:00Z` |
| expires_at | DateTime | NOT NULL | Cache expiry (5 min TTL) | `2026-01-22T10:05:00Z` |

**Cache Behavior:**
- Auto-refreshed on cache miss or expiry (5-minute TTL)
- Automatically invalidated when user_roles changes (via trigger)
- Can be manually invalidated via `invalidate_permission_cache()` function

**Database Functions:**
- `get_cached_permissions(user_id)` - Get or rebuild cache
- `invalidate_permission_cache(user_id)` - Invalidate specific user or all

**Indexes:**
- PRIMARY KEY: `id`
- UNIQUE: `user_id`
- INDEX: `expires_at`

---

### 4.6b AuditLog (NEW - Phase 3 Security)

> **Purpose:** Track security events for compliance and debugging

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | UUID | PK, NOT NULL | Log entry identifier | `uuid-v4` |
| user_id | UUID | FK→users, NULL | User who performed action | `uuid-v4` |
| action | String | NOT NULL | Action type | `login`, `permission_denied` |
| resource | String | NULL | Affected resource type | `content`, `user` |
| resource_id | String | NULL | ID of affected resource | `uuid-v4` |
| details | JSONB | NULL | Additional context | `{"method": "password"}` |
| ip_address | String | NULL | Client IP | `192.168.1.1` |
| user_agent | Text | NULL | Browser user agent | `Mozilla/5.0...` |
| created_at | DateTime | NOT NULL | When logged | `2026-01-22T10:00:00Z` |

**Tracked Actions:**
| Action | Description |
|--------|-------------|
| `login` | Successful login |
| `logout` | User logged out |
| `login_failed` | Failed login attempt |
| `password_reset` | Password was reset |
| `role_change` | Role assigned/removed |
| `permission_denied` | Access denied |
| `content_create` | Content created |
| `content_delete` | Content deleted |
| `settings_update` | Settings modified |

**Database Functions:**
- `log_audit_event(user_id, action, resource, resource_id, details, ip, user_agent)` - Log event

**Indexes:**
- PRIMARY KEY: `id`
- INDEX: `user_id`
- INDEX: `action`
- INDEX: `created_at`

---

### 4.7 UserProfiles (Phase 2)

> **Purpose:** Store user profile data for AI context and personalization

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | PK, FK→Users | Reference to user | `usr_a1b2c3d4` |
| profession | String | NULL | Job title/role | `Software Engineer` |
| industry | String | NULL | Industry/domain | `SaaS / AI` |
| experience_years | Number | NULL | Years of experience | `8` |
| company_name | String | NULL | Current company | `Acme Inc` |
| product_name | String | NULL | Product building | `ContentOS` |
| product_description | String | NULL | What the product does | `AI content automation` |
| target_audience | String | NULL | Who they want to reach | `Founders, developers` |
| bio | Text | NULL | Short intro for AI context | `I build AI tools...` |
| linkedin_url | String | NULL | LinkedIn profile URL | `linkedin.com/in/user` |
| twitter_handle | String | NULL | Twitter/X handle | `@username` |
| website_url | String | NULL | Personal website | `example.com` |
| goals | Text | NULL | JSON array of goals | `["build brand"]` |
| platform_primary | String | DEFAULT 'linkedin' | Primary social platform | `twitter` |
| platform_secondary | String | NULL | Secondary platform | `linkedin` |
| created_at | DateTime | NOT NULL | Profile creation time | `2026-01-17T10:00:00Z` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-17T15:30:00Z` |

**Possible Values:**
- `platform_primary/secondary`: `linkedin` | `twitter` | `threads` | `bluesky`

**Indexes:**
- PRIMARY KEY: `user_id`
- FOREIGN KEY: `user_id` → Config_Users.user_id

---

### 4.8 Sessions (Phase 2)

> **Purpose:** Track active user sessions for authentication

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| session_id | String | PK, NOT NULL, UNIQUE | Unique session identifier | `ses_x9y8z7w6v5u4` |
| user_id | String | FK→Users, NOT NULL | Reference to user | `usr_a1b2c3d4` |
| token_hash | String | NOT NULL | Hashed session token | `sha256...` |
| device_info | String | NULL | Browser/device info | `Chrome/Windows` |
| ip_address | String | NULL | Client IP address | `192.168.1.1` |
| created_at | DateTime | NOT NULL | Session creation time | `2026-01-17T10:00:00Z` |
| expires_at | DateTime | NOT NULL | Session expiry time | `2026-01-24T10:00:00Z` |
| last_active_at | DateTime | NOT NULL | Last activity time | `2026-01-17T15:30:00Z` |
| is_valid | Boolean | DEFAULT TRUE | Session still valid | `TRUE` |

**Session Lifecycle:**
- Created on login
- Updated on each request (last_active_at)
- Invalidated on logout or expiry
- Default expiry: 7 days

**Indexes:**
- PRIMARY KEY: `session_id`
- INDEX: `user_id`
- INDEX: `token_hash` (for lookup)
- INDEX: `expires_at` (for cleanup)

---

### 4.9 ThemeContext (Phase 2)

> **Purpose:** Store per-theme context to improve AI content generation

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| id | String | PK, NOT NULL | Unique row identifier | `ctx_001` |
| user_id | String | FK→Users, NOT NULL | Reference to user | `usr_a1b2c3d4` |
| pillar_id | String | FK→Pillars, NOT NULL | Reference to theme/pillar | `P1` |
| context_key | String | NOT NULL | Field name | `product_name` |
| context_value | Text | NULL | User's input | `ContentOS` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-17T10:00:00Z` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-17T15:30:00Z` |

**Context Keys by Theme Type:**

| Theme Type | Context Keys |
|------------|--------------|
| Build in Public | `product_name`, `product_type`, `stage`, `metrics`, `recent_updates` |
| Technical Insights | `tech_stack`, `expertise_areas`, `recent_challenges`, `tools` |
| Career Journey | `milestones`, `transitions`, `skills_mastered`, `achievements` |
| Industry Insights | `industry`, `trends`, `experts_followed`, `hot_takes` |
| Product Updates | `roadmap`, `recent_features`, `user_feedback`, `upcoming` |
| Lessons & Failures | `biggest_failure`, `pivots`, `lessons_learned`, `advice` |
| Thought Leadership | `unique_perspective`, `methodology`, `frameworks`, `predictions` |

**Composite Key:** `user_id` + `pillar_id` + `context_key`

---

### 4.10 Pillars

> **Purpose:** Define content themes/pillars for each user

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NOT NULL | **NEW** Reference to user | `usr_a1b2c3d4` |
| pillar_id | String | NOT NULL | Pillar identifier | `P1` |
| name | String | NOT NULL | Display name | `Build in Public` |
| description | Text | NULL | AI context description | `Share journey updates...` |
| example_topics | Text | NULL | Sample topics | `Weekly updates, milestones` |
| hashtags | String | NULL | Related hashtags | `#buildinpublic #indiehacker` |
| is_active | Boolean | DEFAULT TRUE | Is pillar active | `TRUE` |
| sort_order | Number | DEFAULT 0 | Display order | `1` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-17T10:00:00Z` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-17T15:30:00Z` |

**Composite Key:** `user_id` + `pillar_id`

---

### 4.11 Schedule

> **Purpose:** Define weekly day-to-pillar mapping for each user

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NOT NULL | **NEW** Reference to user | `usr_a1b2c3d4` |
| day | String | NOT NULL | Day of week | `MON` |
| pillar_id | String | FK→Pillars | Assigned pillar | `P1` |
| angle_id | String | FK→Angles, NULL | Content angle | `A1` |
| is_active | Boolean | DEFAULT TRUE | Post on this day | `TRUE` |

**Possible Values:**
- `day`: `SUN` | `MON` | `TUE` | `WED` | `THU` | `FRI` | `SAT`

**Composite Key:** `user_id` + `day`

---

### 4.12 Voice

> **Purpose:** Store voice/tone configuration for each user

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NOT NULL | **NEW** Reference to user | `usr_a1b2c3d4` |
| key | String | NOT NULL | Config key | `tone` |
| value | Text | NULL | Config value | `Professional` |

**Standard Keys:**
| Key | Description | Possible Values |
|-----|-------------|-----------------|
| `tone` | Writing tone | `Professional`, `Casual`, `Inspirational`, `Witty` |
| `style` | Writing style description | Free text |
| `audience` | Target audience | Free text |
| `personality` | Personality traits | Free text |
| `avoid_topics` | Topics to avoid | Comma-separated |
| `key_phrases` | Signature phrases | Comma-separated |
| `emoji_usage` | Emoji preference | `none`, `minimal`, `moderate` |
| `hashtag_count` | Hashtags per post | `0`, `1-3`, `3-5` |
| `post_length` | Preferred length | `concise`, `standard`, `detailed` |

**Composite Key:** `user_id` + `key`

---

### 4.13 Content_Calendar

> **Purpose:** Main content table storing topics, drafts, and published posts
> **Source:** `web/lib/sheets.ts` - CONTENT_COLUMNS array

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NOT NULL | **NEW** Reference to user | `usr_a1b2c3d4` |
| id | String | NOT NULL | Content identifier | `2026-01-17-P1-1` |
| date | Date | NOT NULL | Target publish date | `2026-01-17` |
| weekday | String | NOT NULL | Day of week | `FRI` |
| pillar_id | String | FK→Pillars | Reference to pillar | `P1` |
| angle_id | String | FK→Angles, NULL | Content angle | `A1` |
| topic | Text | NULL | Topic text | `Week 12 building update` |
| hook | Text | NULL | Opening hook | `This week I shipped...` |
| why_this_works | Text | NULL | AI reasoning | `Transparency builds trust` |
| li_draft | Text | NULL | LinkedIn content | `Full LinkedIn post...` |
| x_draft | Text | NULL | Twitter content | `Tweet thread...` |
| x_content_type | String | NULL | Twitter format type | `thread` |
| status | String | DEFAULT 'idea' | Content status | `draft` |
| image_prompt | Text | NULL | AI image generation prompt | `Minimalist illustration of...` |
| cta | Text | NULL | Call-to-action text | `Follow for more tips` |
| li_typefully_id | String | NULL | Typefully draft ID (LI) | `tf_abc123` |
| x_typefully_id | String | NULL | Typefully draft ID (X) | `tf_xyz789` |
| li_url | String | NULL | Published LinkedIn post URL | `linkedin.com/posts/...` |
| x_url | String | NULL | Published Twitter post URL | `twitter.com/user/status/...` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-17T08:00:00Z` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-17T09:30:00Z` |

**Actual Column Order (from sheets.ts):**
```
ID, Date, Weekday, Pillar_ID, Angle_ID, Topic, Hook, Why_This_Works,
LI_Draft, X_Draft, X_Content_Type, Status, Image_Prompt, CTA,
LI_Typefully_ID, X_Typefully_ID, LI_URL, X_URL, Created_At, Updated_At
```

**Status Pipeline:**
```
idea → selected → draft → ready → scheduled → published
                              ↓
                          archived
```

**Composite Key:** `user_id` + `id`

---

### 4.14 Angles

> **Purpose:** Define content angle templates
> **Source:** `web/lib/sheets.ts` - Angle interface

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NOT NULL | **NEW** Reference to user | `usr_a1b2c3d4` |
| angle_id | String | NOT NULL | Angle identifier | `A1` |
| name | String | NOT NULL | Display name | `Story` |
| description | Text | NULL | Short description | `Personal narrative style` |
| guidelines | Text | NULL | Writing guidelines | `Start with a personal anecdote...` |

**Composite Key:** `user_id` + `angle_id`

---

### 4.15 Templates (Phase 2)

> **Purpose:** Store content templates for build-in-public and other post types
> **Currently:** Hardcoded in `web/app/templates/page.tsx`
> **Action:** Move to Google Sheets for user customization

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NULL | NULL = system template, else user-created | `usr_a1b2c3d4` |
| template_id | String | NOT NULL | Unique template identifier | `launch` |
| name | String | NOT NULL | Display name | `Launch Announcement` |
| description | Text | NULL | Template description | `Announce your product launch` |
| category | String | NOT NULL | Template category | `build-in-public` |
| platforms | String | NOT NULL | JSON array of platforms | `["linkedin", "twitter"]` |
| icon | String | NULL | Icon name (Lucide) | `Rocket` |
| fields | Text | NOT NULL | JSON array of form fields | See below |
| prompt | Text | NOT NULL | AI generation prompt | `Write a launch announcement...` |
| is_active | Boolean | DEFAULT TRUE | Template enabled | `TRUE` |
| sort_order | Number | DEFAULT 0 | Display order | `1` |
| created_at | DateTime | NOT NULL | Creation time | `2026-01-17T10:00:00Z` |

**Fields JSON Structure:**
```json
[
  {"name": "productName", "label": "Product Name", "type": "input", "placeholder": "e.g., ContentOS"},
  {"name": "features", "label": "Key Features", "type": "textarea", "placeholder": "Main features..."},
  {"name": "audience", "label": "Target Audience", "type": "input", "placeholder": "Who is it for?"}
]
```

**Categories:**
- `build-in-public`: Launch, Milestone, Weekly Update, Failure, MRR, Feature
- `career`: Achievement, Promotion, Skills (for Priya persona)
- `thought-leadership`: Framework, Prediction, Opinion (for Maya persona)

**Composite Key:** `user_id` + `template_id` (user_id can be NULL for system templates)

**Migration:** Move 6 existing hardcoded templates as system templates (user_id = NULL)

---

### 4.16 Settings (Phase 2)

> **Purpose:** Store application-wide and user-specific settings
> **Currently:** Hardcoded in various API routes and components
> **Action:** Move configurable settings to Google Sheets

| Column | Type | Constraints | Description | Example |
|--------|------|-------------|-------------|---------|
| user_id | String | FK→Users, NULL | NULL = global default, else user override | `usr_a1b2c3d4` |
| setting_key | String | NOT NULL | Setting identifier | `claude_model` |
| setting_value | Text | NOT NULL | Setting value | `claude-sonnet-4-20250514` |
| setting_type | String | NOT NULL | Value type for parsing | `string` |
| description | Text | NULL | Human-readable description | `Claude model for AI generation` |
| updated_at | DateTime | NOT NULL | Last update time | `2026-01-17T10:00:00Z` |

**Composite Key:** `user_id` + `setting_key`

**Settings to Store:**

| Key | Default Value | Type | Description |
|-----|---------------|------|-------------|
| `claude_model` | `claude-sonnet-4-20250514` | string | AI model version |
| `linkedin_max_tokens` | `2000` | number | Max tokens for LinkedIn |
| `twitter_max_tokens` | `1000` | number | Max tokens for Twitter |
| `topics_per_day` | `3` | number | Topic variants per day |
| `max_days_ahead` | `21` | number | Max days for topic generation |
| `default_generation_days` | `7` | number | Default days to generate |
| `default_post_time` | `10:00` | string | Default posting time |

**Lookup Logic:**
1. Check for user-specific setting (user_id = current_user)
2. If not found, use global default (user_id = NULL)
3. If not found, use hardcoded fallback in code

---

### ~~4.17 Config_CTAs~~ (DOES NOT EXIST)

> **Note:** CTAs are stored directly in Content_Calendar as a column, not in a separate sheet. No Config_CTAs table exists.

---

### 4.18 Existing Tables Summary (Phase 1)

This table summarizes the actual existing Google Sheets from Phase 1:

| Sheet Name | Columns | Source |
|------------|---------|--------|
| Content_Calendar | 20 columns | `web/lib/sheets.ts` |
| Config_Pillars | 5 columns (id, name, description, exampleTopics, hashtags) | `web/lib/sheets.ts` |
| Config_Schedule | 3 columns (day, pillarId, angleId) | `web/lib/sheets.ts` |
| Config_Voice | 2 columns (key, value) | `web/lib/sheets.ts` |
| Config_Angles | 4 columns (id, name, description, guidelines) | `web/lib/sheets.ts` |

---

### 4.19 Intentionally Hardcoded Values

These values are intentionally kept in code (not in Google Sheets) because they are:
- Core application logic
- UI styling/presentation
- Infrastructure configuration
- Rarely/never change

| Category | Location | Values | Reason |
|----------|----------|--------|--------|
| **Status Values** | `lib/sheets.ts` | idea, selected, draft, ready, scheduled, published | Core workflow logic |
| **Status Colors** | Multiple pages | Color classes per status | UI styling |
| **Days of Week** | `calendar/page.tsx` | Sun-Sat | Never changes |
| **Platform Options** | Multiple pages | linkedin, twitter | Limited set |
| **Sheet Names** | `lib/sheets.ts` | Content_Calendar, Config_* | Infrastructure |
| **Quick Actions** | `app/page.tsx` | Dashboard actions | UI configuration |
| **API Configs** | `settings/page.tsx` | API names, env vars | Environment config |
| **Column Mappings** | `lib/sheets.ts` | Content column order | Schema definition |

**Note:** Status colors are duplicated in 3 files (`topics/page.tsx`, `content/page.tsx`, `calendar/page.tsx`). This should be refactored to a shared constant file (`lib/constants.ts`) but kept in code, not database.

---

## 5. Relationships

### 5.1 User-Centric Relationships

```
User (usr_a1b2c3d4)
├── Profile (1:1)
│   └── Profession, Industry, Goals, Target Audience
├── Sessions (1:N)
│   └── Active login sessions
├── Pillars (1:N)
│   ├── P1: Build in Public
│   │   └── ThemeContext (1:N)
│   │       ├── product_name: ContentOS
│   │       ├── stage: MVP
│   │       └── metrics: users, MRR
│   ├── P2: Technical Insights
│   │   └── ThemeContext (1:N)
│   │       ├── tech_stack: Next.js, Python
│   │       └── expertise: AI/ML
│   └── P3: Lessons & Failures
│       └── ThemeContext (1:N)
│           └── biggest_failure: First startup
├── Schedule (1:N)
│   ├── MON → P1
│   ├── TUE → P2
│   └── WED → P3
├── Voice (1:1 conceptually, 1:N rows)
│   ├── tone: Casual
│   └── audience: Founders
└── Content (1:N)
    ├── 2026-01-17-P1-1 (status: published)
    ├── 2026-01-18-P2-1 (status: scheduled)
    └── 2026-01-19-P3-1 (status: draft)
```

### 5.2 Content Generation Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    CONTENT GENERATION DATA FLOW                      │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  INPUT TO AI:                                                        │
│  ┌────────────────┐                                                 │
│  │ User Profile   │ → Profession, Industry, Audience, Goals        │
│  └────────────────┘                                                 │
│          +                                                           │
│  ┌────────────────┐                                                 │
│  │ Selected Pillar│ → Name, Description, Example Topics            │
│  └────────────────┘                                                 │
│          +                                                           │
│  ┌────────────────┐                                                 │
│  │ Theme Context  │ → product_name, stage, tech_stack, etc.        │
│  └────────────────┘                                                 │
│          +                                                           │
│  ┌────────────────┐                                                 │
│  │ Voice Config   │ → Tone, Style, Emoji usage                     │
│  └────────────────┘                                                 │
│          +                                                           │
│  ┌────────────────┐                                                 │
│  │ Angle (if any) │ → Writing guidelines                           │
│  └────────────────┘                                                 │
│          ↓                                                           │
│  ┌────────────────────────────────────────────────────────┐        │
│  │                    CLAUDE AI                            │        │
│  │  Generates topic ideas OR content drafts               │        │
│  └────────────────────────────────────────────────────────┘        │
│          ↓                                                           │
│  OUTPUT:                                                             │
│  ┌────────────────┐                                                 │
│  │ Content_Calendar│ → topic, hook, li_draft, x_draft              │
│  └────────────────┘                                                 │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. Data Flows

### 6.1 Registration Flow

```
User submits registration form
         ↓
┌─────────────────────────────┐
│ Validate:                   │
│ - Email format valid?       │
│ - Email not already used?   │
│ - Password meets criteria?  │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Create Config_Users row:    │
│ - Generate user_id          │
│ - Hash password (bcrypt)    │
│ - Set status = 'active'     │
│ - Set onboarding = 'pending'│
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Create Config_Sessions row: │
│ - Generate session_id       │
│ - Set expires_at (+7 days)  │
│ - Return session token      │
└─────────────────────────────┘
         ↓
Redirect to /onboarding/profile
```

### 6.2 Login Flow

```
User submits login form
         ↓
┌─────────────────────────────┐
│ Find user by email          │
│ - Not found? → Error        │
│ - Inactive? → Error         │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Verify password             │
│ - bcrypt.compare()          │
│ - Mismatch? → Error         │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Create Config_Sessions row: │
│ - Generate session_id       │
│ - Set expires_at (+7 days)  │
│ - Update last_login_at      │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Redirect based on state:    │
│ - onboarding_completed?     │
│   → /dashboard              │
│ - else                      │
│   → /onboarding/{step}      │
└─────────────────────────────┘
```

### 6.3 Onboarding Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                       ONBOARDING DATA FLOW                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Step 1: PROFILE                                                     │
│  ├─→ Collect: profession, industry, experience, goals, audience    │
│  ├─→ Save to: Config_UserProfiles                                   │
│  └─→ Update: Users.onboarding_step = 'profile'                      │
│                                                                      │
│  Step 2: PERSONA                                                     │
│  ├─→ Show options based on profile (AI can recommend)               │
│  ├─→ User selects: personal_brand | indie_hacker | solo_founder    │
│  ├─→ Save to: Config_Users.persona                                  │
│  └─→ Update: Users.onboarding_step = 'persona'                      │
│                                                                      │
│  Step 3: THEMES                                                      │
│  ├─→ AI recommends 4-5 themes based on profile + persona           │
│  ├─→ User selects 3-5 themes                                        │
│  ├─→ Create: Config_Pillars rows for each theme                    │
│  └─→ Update: Users.onboarding_step = 'themes'                       │
│                                                                      │
│  Step 4: THEME CONTEXT                                               │
│  ├─→ For each selected theme, show relevant questions              │
│  ├─→ User fills in context (product_name, tech_stack, etc.)        │
│  ├─→ Create: Config_ThemeContext rows                              │
│  └─→ Update: Users.onboarding_step = 'context'                      │
│                                                                      │
│  Step 5: SCHEDULE                                                    │
│  ├─→ AI suggests weekly schedule based on themes                   │
│  ├─→ User can customize day → theme mapping                        │
│  ├─→ Create: Config_Schedule rows                                  │
│  └─→ Update: Users.onboarding_step = 'schedule'                     │
│                                                                      │
│  Step 6: VOICE                                                       │
│  ├─→ Pre-fill defaults based on persona                            │
│  ├─→ User adjusts: tone, style, emoji, etc.                        │
│  ├─→ Create: Config_Voice rows                                     │
│  └─→ Update: Users.onboarding_step = 'voice'                        │
│                                                                      │
│  Step 7: COMPLETE                                                    │
│  ├─→ Update: Users.onboarding_completed = TRUE                     │
│  ├─→ Update: Users.onboarding_step = 'completed'                   │
│  └─→ Redirect to /dashboard                                         │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 6.4 Topic Generation Flow

```
User clicks "Generate Topics"
         ↓
┌─────────────────────────────┐
│ Gather context:             │
│ - User profile              │
│ - Selected pillar           │
│ - Theme context for pillar  │
│ - Voice configuration       │
│ - Schedule (which days)     │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Build AI prompt with:       │
│ - All gathered context      │
│ - Date range (7 days)       │
│ - 3 topics per day          │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Call Claude API             │
│ - Generate 21 topic ideas   │
│ - Include hook + why_works  │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Save to Content_Calendar:   │
│ - user_id = current user    │
│ - status = 'idea'           │
│ - One row per topic         │
└─────────────────────────────┘
```

### 6.5 Content Generation Flow

```
User selects topic, clicks "Generate Content"
         ↓
┌─────────────────────────────┐
│ Gather context:             │
│ - Topic details             │
│ - User profile              │
│ - Pillar + theme context    │
│ - Voice configuration       │
│ - Target platforms          │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Build AI prompt with:       │
│ - All gathered context      │
│ - Platform requirements     │
│ - Length guidelines         │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Call Claude API             │
│ - Generate LinkedIn draft   │
│ - Generate Twitter thread   │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Update Content_Calendar:    │
│ - li_draft = generated      │
│ - x_draft = generated       │
│ - status = 'draft'          │
└─────────────────────────────┘
```

### 6.6 Session Validation Flow

```
Every protected API request
         ↓
┌─────────────────────────────┐
│ Extract session token       │
│ from cookie/header          │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Find session by token_hash  │
│ - Not found? → 401          │
│ - is_valid = false? → 401   │
│ - expires_at < now? → 401   │
└─────────────────────────────┘
         ↓
┌─────────────────────────────┐
│ Update last_active_at       │
│ Attach user to request      │
└─────────────────────────────┘
         ↓
Continue to route handler
```

---

## 7. Indexes & Constraints

### 7.1 Primary Keys

| Table | Primary Key |
|-------|-------------|
| Config_Users | user_id |
| Config_UserProfiles | user_id |
| Config_Sessions | session_id |
| Config_ThemeContext | id (or composite: user_id + pillar_id + context_key) |
| Config_Pillars | user_id + pillar_id |
| Config_Schedule | user_id + day |
| Config_Voice | user_id + key |
| Config_Angles | user_id + angle_id |
| Config_CTAs | user_id + cta_id |
| Config_Templates | template_id (user_id nullable for system) |
| Content_Calendar | user_id + id |

### 7.2 Unique Constraints

| Table | Unique Columns |
|-------|----------------|
| Config_Users | email |
| Config_Sessions | token_hash |

### 7.3 Foreign Keys

| Table | Column | References |
|-------|--------|------------|
| Config_UserProfiles | user_id | Config_Users.user_id |
| Config_Sessions | user_id | Config_Users.user_id |
| Config_ThemeContext | user_id | Config_Users.user_id |
| Config_ThemeContext | pillar_id | Config_Pillars.pillar_id |
| Config_Pillars | user_id | Config_Users.user_id |
| Config_Schedule | user_id | Config_Users.user_id |
| Config_Schedule | pillar_id | Config_Pillars.pillar_id |
| Config_Voice | user_id | Config_Users.user_id |
| Content_Calendar | user_id | Config_Users.user_id |
| Content_Calendar | pillar_id | Config_Pillars.pillar_id |

### 7.4 Indexes for Performance

| Table | Index | Purpose |
|-------|-------|---------|
| Config_Users | email | Fast login lookup |
| Config_Sessions | token_hash | Fast session validation |
| Config_Sessions | user_id + is_valid | Find active sessions |
| Config_Sessions | expires_at | Cleanup expired sessions |
| Content_Calendar | user_id + date | Calendar queries |
| Content_Calendar | user_id + status | Status filtering |
| Content_Calendar | user_id + pillar_id | Pillar filtering |

---

## 7B. Phase 4: LLM Guardrails Tables (NEW)

### 7B.1 AI_Usage (LLM Cost Tracking)

Tracks all AI API calls for rate limiting, cost monitoring, and usage analytics.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Unique identifier |
| user_id | UUID | FK → users(id), NOT NULL | User who made the call |
| endpoint | TEXT | NOT NULL | API endpoint (e.g., 'generate/topics') |
| model | TEXT | NOT NULL | AI model used (e.g., 'claude-sonnet-4-20250514') |
| tokens_input | INTEGER | NOT NULL | Input tokens consumed |
| tokens_output | INTEGER | NOT NULL | Output tokens generated |
| cost_usd | DECIMAL(10,6) | NOT NULL | Calculated cost in USD |
| request_metadata | JSONB | NULL | Optional: prompt hash, content_id, etc. |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Timestamp of the call |

**Indexes:**
- `idx_ai_usage_user_id` ON (user_id)
- `idx_ai_usage_created_at` ON (created_at)
- `idx_ai_usage_user_date` ON (user_id, created_at)

**SQL:**
```sql
CREATE TABLE ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  model TEXT NOT NULL,
  tokens_input INTEGER NOT NULL,
  tokens_output INTEGER NOT NULL,
  cost_usd DECIMAL(10,6) NOT NULL,
  request_metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 7B.2 AI_Rate_Limits (Rate Limit Tracking)

Tracks API call counts per time window for rate limiting.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Unique identifier |
| user_id | UUID | FK → users(id), NOT NULL | User being rate limited |
| window_start | TIMESTAMPTZ | NOT NULL | Start of the rate limit window |
| call_count | INTEGER | DEFAULT 1 | Number of calls in this window |

**Unique Constraint:** (user_id, window_start)

**SQL:**
```sql
CREATE TABLE ai_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  window_start TIMESTAMPTZ NOT NULL,
  call_count INTEGER DEFAULT 1,
  UNIQUE(user_id, window_start)
);
```

### 7B.3 Rate Limit Configuration

| Tier | Calls/Minute | Calls/Day | Tokens/Month |
|------|-------------|-----------|--------------|
| Free | 5 | 50 | 50,000 |
| Pro | 20 | 500 | 500,000 |
| Admin | 1000 | 10,000 | 10,000,000 |

### 7B.4 Cost Calculation Formula

```
Cost = (tokens_input × $3/1M) + (tokens_output × $15/1M)

Example: 1,000 input + 500 output = $0.0105
```

---

## 8. Migration Notes

### 8.1 Phase 1 → Phase 2 Migration

**For existing Phase 1 data (single user):**

1. Create a default user account for existing data
2. Assign default `user_id` to all existing rows
3. Create profile and context from existing voice config

**Migration Script Pseudocode:**
```
1. Create default user in Config_Users
   - user_id = 'usr_default'
   - email = 'admin@local'
   - onboarding_completed = TRUE

2. Add user_id column to existing sheets
   - Default value = 'usr_default'

3. Copy existing Config_Voice to Config_UserProfiles
   - Extract relevant fields

4. Keep existing pillars, schedule, content
   - Just add user_id reference
```

### 8.2 Phase 2 → Phase 3 Migration (Future)

**Google Sheets → Supabase/PostgreSQL:**

1. Create PostgreSQL tables matching this schema
2. Export Google Sheets data as CSV
3. Import to PostgreSQL with data validation
4. Update API layer to use Supabase client
5. Implement proper foreign key constraints
6. Add database-level indexes

---

## 9. Appendix

### 9.1 Sample Data

**Config_Users:**
```
user_id,email,password_hash,name,persona,onboarding_completed,status
usr_a1b2c3d4,santosh@example.com,$2b$10$...,Santosh,indie_hacker,TRUE,active
usr_e5f6g7h8,priya@example.com,$2b$10$...,Priya,personal_brand,TRUE,active
```

**Config_UserProfiles:**
```
user_id,profession,industry,experience_years,product_name,target_audience,platform_primary
usr_a1b2c3d4,Founder,SaaS/AI,10,ContentOS,Founders and developers,twitter
usr_e5f6g7h8,Marketing Manager,Tech,5,,Marketing professionals,linkedin
```

**Config_ThemeContext:**
```
user_id,pillar_id,context_key,context_value
usr_a1b2c3d4,P1,product_name,ContentOS
usr_a1b2c3d4,P1,stage,MVP launched
usr_a1b2c3d4,P1,metrics,"users, MRR, features shipped"
usr_a1b2c3d4,P2,tech_stack,"Next.js, Python, Claude API"
usr_a1b2c3d4,P2,expertise,"AI/ML, Full-stack development"
```

### 9.2 Validation Rules

| Field | Validation |
|-------|------------|
| email | Valid email format, max 255 chars |
| password | Min 8 chars, at least 1 number |
| name | 2-100 chars |
| user_id | Starts with 'usr_', 12 chars total |
| session_id | Starts with 'ses_', 16 chars total |
| pillar_id | Starts with 'P', followed by number |

---

**Document End**
