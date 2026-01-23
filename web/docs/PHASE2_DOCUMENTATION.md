# Phase 2: User Authentication & Onboarding Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Authentication System](#authentication-system)
4. [Onboarding Flow](#onboarding-flow)
5. [API Reference](#api-reference)
6. [Database Schema](#database-schema)
7. [Security Considerations](#security-considerations)
8. [Testing Guide](#testing-guide)

---

## Overview

Phase 2 implements a complete user authentication and onboarding system for ContentOS. The system provides:

- **Secure Authentication**: Token-based session management with bcrypt password hashing
- **7-Step Onboarding Wizard**: Guided setup for new users to personalize their experience
- **Multi-tenant Data Isolation**: All user data is isolated by user ID
- **Dashboard Access Control**: Users must complete onboarding before accessing the dashboard

### Key Features

| Feature | Description |
|---------|-------------|
| Registration | Email-based account creation with validation |
| Login/Logout | Session-based authentication with secure cookies |
| Onboarding | 7-step wizard with progress tracking |
| Data Isolation | All queries filtered by authenticated user ID |
| Access Control | Dashboard protected until onboarding completion |

---

## Architecture

### File Structure

```
web/
├── app/
│   ├── (dashboard)/           # Protected dashboard routes
│   │   ├── layout.tsx         # Auth + onboarding guard
│   │   ├── page.tsx           # Dashboard entry
│   │   ├── calendar/
│   │   ├── content/
│   │   ├── pillars/
│   │   ├── settings/
│   │   ├── templates/
│   │   └── topics/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.ts
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   └── me/route.ts
│   │   └── onboarding/
│   │       ├── profile/route.ts
│   │       ├── persona/route.ts
│   │       ├── themes/route.ts
│   │       ├── context/route.ts
│   │       ├── schedule/route.ts
│   │       ├── voice/route.ts
│   │       └── complete/route.ts
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── onboarding/
│       ├── layout.tsx
│       ├── profile/page.tsx
│       ├── persona/page.tsx
│       ├── themes/page.tsx
│       ├── context/page.tsx
│       ├── schedule/page.tsx
│       ├── voice/page.tsx
│       └── complete/page.tsx
├── components/
│   ├── dashboard-guard.tsx
│   └── onboarding/
│       ├── progress-indicator.tsx
│       └── step-navigation.tsx
├── lib/
│   ├── auth.ts               # Authentication utilities
│   ├── session.ts            # Session management
│   ├── sheets.ts             # Google Sheets client
│   └── onboarding.ts         # Onboarding types & helpers
└── middleware.ts             # Route protection
```

### Technology Stack

- **Framework**: Next.js 14+ (App Router)
- **Database**: Google Sheets (via googleapis)
- **Authentication**: Custom token-based sessions
- **Password Hashing**: bcrypt (12 rounds)
- **Testing**: Jest (unit), Playwright (E2E)

---

## Authentication System

### Session Management

Sessions are stored in Google Sheets with the following lifecycle:

1. **Creation**: Generated on successful login with unique token
2. **Validation**: Token hash compared on each authenticated request
3. **Refresh**: `lastActiveAt` updated on activity
4. **Expiration**: 7-day TTL from creation
5. **Invalidation**: Explicit logout or session cleanup

### Token Structure

```typescript
interface Session {
  sessionId: string      // Unique ID (ses_xxxxxxxx)
  userId: string         // Reference to Config_Users
  tokenHash: string      // bcrypt hash of session token
  createdAt: string      // ISO timestamp
  expiresAt: string      // ISO timestamp (7 days from creation)
  lastActiveAt: string   // ISO timestamp
  isValid: boolean       // Soft delete flag
  deviceInfo: string     // User agent string
  ipAddress: string      // Client IP (when available)
}
```

### Cookie Configuration

```typescript
{
  name: 'session_token',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60  // 7 days
}
```

### Authentication Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Client    │────▶│  Middleware │────▶│   API/Page  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                    Check session
                    cookie exists
                           │
              ┌────────────┴────────────┐
              │                         │
         Has cookie              No cookie
              │                         │
      Validate token            Allow public
      against DB                routes only
              │
    ┌─────────┴─────────┐
    │                   │
  Valid              Invalid
    │                   │
  Continue          Clear cookie
  request           Redirect to
                    /login
```

---

## Onboarding Flow

### Step Overview

| Step | Route | Required | Purpose |
|------|-------|----------|---------|
| 1 | `/onboarding/profile` | Yes | Professional information |
| 2 | `/onboarding/persona` | Yes | Content creator type |
| 3 | `/onboarding/themes` | Yes | Content pillars selection |
| 4 | `/onboarding/context` | Yes | Contextual questions |
| 5 | `/onboarding/schedule` | No | Publishing schedule |
| 6 | `/onboarding/voice` | No | Writing style preferences |
| 7 | `/onboarding/complete` | Yes | Completion confirmation |

### Personas

Three content creator personas drive theme suggestions and contextual questions:

1. **Thought Leader** (`thought-leader`)
   - Industry expert sharing knowledge
   - Themes: Industry Insights, How-To Guides, Thought Leadership

2. **Builder** (`builder`)
   - Building in public, sharing journey
   - Themes: Build in Public, Founder Journey, Product Updates

3. **Career Professional** (`career-professional`)
   - Growing career and network
   - Themes: Career Advice, Personal Stories, Industry Insights

### Progress Tracking

User progress is tracked in `Config_Users`:

```typescript
{
  onboardingStep: 'profile' | 'persona' | 'themes' | 'context' |
                  'schedule' | 'voice' | 'complete' | 'completed',
  onboardingCompleted: boolean
}
```

### Navigation Rules

- **Forward**: Only after saving current step
- **Back**: Always allowed (preserves data)
- **Skip**: Only on optional steps (5, 6)
- **Resume**: Returns to last incomplete step

---

## API Reference

### Authentication Endpoints

#### POST /api/auth/register

Creates a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "name": "John Doe"
}
```

**Response (201):**
```json
{
  "success": true,
  "user": {
    "id": "usr_abc123",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

**Errors:**
- `400`: Missing required fields
- `409`: Email already exists

---

#### POST /api/auth/login

Authenticates user and creates session.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "usr_abc123",
    "email": "user@example.com",
    "name": "John Doe",
    "onboardingCompleted": false,
    "onboardingStep": "profile"
  }
}
```

**Errors:**
- `400`: Missing credentials
- `401`: Invalid credentials

---

#### POST /api/auth/logout

Invalidates current session.

**Response (200):**
```json
{
  "success": true
}
```

---

#### GET /api/auth/me

Returns current authenticated user.

**Response (200):**
```json
{
  "user": {
    "id": "usr_abc123",
    "email": "user@example.com",
    "name": "John Doe",
    "onboardingCompleted": true,
    "onboardingStep": "completed"
  }
}
```

**Errors:**
- `401`: Not authenticated

---

### Onboarding Endpoints

#### PUT /api/onboarding/profile

Saves user profile information.

**Request Body:**
```json
{
  "profession": "Software Engineer",
  "industry": "Technology",
  "experienceYears": 5,
  "goals": "Build thought leadership",
  "targetAudience": "Tech professionals"
}
```

**Response (200):**
```json
{
  "success": true,
  "nextStep": "persona"
}
```

---

#### PUT /api/onboarding/persona

Sets user's content creator persona.

**Request Body:**
```json
{
  "persona": "thought-leader"
}
```

**Response (200):**
```json
{
  "success": true,
  "nextStep": "themes"
}
```

---

#### PUT /api/onboarding/themes

Saves selected content themes (creates pillars).

**Request Body:**
```json
{
  "themeIds": ["industry-insights", "how-to", "thought-leadership"]
}
```

**Response (200):**
```json
{
  "success": true,
  "nextStep": "context",
  "pillarsCreated": 3
}
```

---

#### PUT /api/onboarding/context

Saves contextual answers for content generation.

**Request Body:**
```json
{
  "answers": [
    {
      "themeId": "industry-insights",
      "question": "What is your area of expertise?",
      "answer": "Cloud architecture and distributed systems"
    }
  ]
}
```

**Response (200):**
```json
{
  "success": true,
  "nextStep": "schedule"
}
```

---

#### PUT /api/onboarding/schedule (Optional)

Sets publishing schedule preferences.

**Request Body:**
```json
{
  "schedule": {
    "monday": { "enabled": true, "themeId": "industry-insights" },
    "wednesday": { "enabled": true, "themeId": "how-to" },
    "friday": { "enabled": true, "themeId": "thought-leadership" }
  }
}
```

---

#### PUT /api/onboarding/voice (Optional)

Configures writing style preferences.

**Request Body:**
```json
{
  "tone": "professional",
  "style": "concise",
  "avoidWords": ["synergy", "leverage"],
  "sampleContent": "Example of preferred writing style..."
}
```

---

#### POST /api/onboarding/complete

Marks onboarding as complete.

**Response (200):**
```json
{
  "success": true,
  "redirectTo": "/"
}
```

---

## Database Schema

### Google Sheets Structure

#### Config_Users

| Column | Type | Description |
|--------|------|-------------|
| ID | string | Primary key (usr_xxxxxxxx) |
| Email | string | Unique, lowercase |
| Password_Hash | string | bcrypt hash |
| Name | string | Display name |
| Persona | string | Selected persona ID |
| Onboarding_Step | string | Current step |
| Onboarding_Completed | boolean | Completion flag |
| Created_At | string | ISO timestamp |
| Updated_At | string | ISO timestamp |

#### Config_Sessions

| Column | Type | Description |
|--------|------|-------------|
| Session_ID | string | Primary key (ses_xxxxxxxx) |
| User_ID | string | Foreign key to Users |
| Token_Hash | string | bcrypt hash of token |
| Created_At | string | ISO timestamp |
| Expires_At | string | ISO timestamp |
| Last_Active_At | string | ISO timestamp |
| Is_Valid | boolean | Soft delete flag |
| Device_Info | string | User agent |
| IP_Address | string | Client IP |

#### Config_UserProfiles

| Column | Type | Description |
|--------|------|-------------|
| ID | string | Primary key |
| User_ID | string | Foreign key to Users |
| Profession | string | Job title |
| Industry | string | Industry sector |
| Experience_Years | number | Years of experience |
| Goals | string | Content goals |
| Target_Audience | string | Target audience |

#### Config_Pillars

| Column | Type | Description |
|--------|------|-------------|
| ID | string | Primary key (pil_xxxxxxxx) |
| User_ID | string | Foreign key to Users |
| Name | string | Pillar name |
| Description | string | Pillar description |
| Example_Topics | string | Example topics |
| Hashtags | string | Suggested hashtags |

#### Config_ThemeContext

| Column | Type | Description |
|--------|------|-------------|
| ID | string | Primary key |
| User_ID | string | Foreign key to Users |
| Theme_ID | string | Theme identifier |
| Question | string | Context question |
| Answer | string | User's answer |
| Created_At | string | ISO timestamp |
| Updated_At | string | ISO timestamp |

---

## Security Considerations

### Password Security

- **Hashing**: bcrypt with 12 salt rounds
- **Validation**: Minimum 8 characters required
- **Storage**: Only hash stored, never plaintext

### Session Security

- **Token Generation**: 32 bytes from `crypto.randomBytes()`
- **Storage**: HTTP-only cookies (prevents XSS)
- **Validation**: Hash comparison on each request
- **Expiration**: 7-day maximum lifetime

### Data Protection

- **User Isolation**: All queries include `userId` filter
- **Input Validation**: Zod schemas for all API inputs
- **CSRF Protection**: SameSite cookie attribute

### Route Protection

Protected routes are enforced at three levels:

1. **Middleware** (`middleware.ts`): Initial route filtering
2. **Layout** (`app/(dashboard)/layout.tsx`): Server-side auth check
3. **API Routes**: Session validation on each request

---

## Testing Guide

### Test Structure

```
web/
├── __tests__/
│   ├── api/                    # Legacy API tests
│   └── phase2/
│       ├── api/
│       │   ├── auth/           # Auth endpoint tests
│       │   └── onboarding/     # Onboarding endpoint tests
│       └── lib/
│           ├── auth.test.ts
│           ├── onboarding.test.ts
│           ├── sheets-auth.test.ts
│           └── sheets-user-isolation.test.ts
└── e2e/
    ├── fixtures/
    │   └── auth.ts             # Authentication fixtures
    ├── global-setup.ts         # Test user creation
    └── phase2/
        ├── auth.spec.ts        # Auth flow E2E tests
        ├── onboarding.spec.ts  # Onboarding flow E2E tests
        └── user-journeys.spec.ts  # User experience tests
```

### Running Tests

```bash
# Unit tests only
npm test

# Unit tests with coverage
npm run test:coverage

# E2E tests
npm run test:e2e

# E2E tests (single worker for rate limiting)
npx playwright test --workers=1

# All tests
npm run test:ci
```

### Test Coverage Goals

| Category | Target |
|----------|--------|
| Unit Tests | 80%+ coverage |
| Integration Tests | All API endpoints |
| E2E Tests | All user journeys |

### Writing Tests

**Unit Test Example:**
```typescript
describe('validatePassword', () => {
  it('should return true for valid password', async () => {
    const hash = await hashPassword('password123')
    const result = await validatePassword('password123', hash)
    expect(result).toBe(true)
  })
})
```

**E2E Test Example:**
```typescript
test('user can complete registration', async ({ page }) => {
  await page.goto('/register')
  await page.fill('[name="email"]', 'test@example.com')
  await page.fill('[name="password"]', 'password123')
  await page.fill('[name="name"]', 'Test User')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL('/onboarding/profile')
})
```

---

## Troubleshooting

### Common Issues

**1. "Too Many Requests" Error**
- Cause: Google Sheets API rate limit (60 requests/minute)
- Solution: Add delays between API calls in tests

**2. Session Not Persisting**
- Check: Cookie settings in browser
- Check: `secure` flag matches environment

**3. Onboarding Redirect Loop**
- Check: `onboardingStep` value in database
- Check: `onboardingCompleted` flag

**4. Data Not Isolated**
- Check: All queries include `userId` filter
- Check: Session validation returning correct user

---

## Changelog

### Version 1.0.0 (Phase 2)

- Initial authentication system
- 7-step onboarding wizard
- Multi-tenant data isolation
- Dashboard access control
- Comprehensive test suite
