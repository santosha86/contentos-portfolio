# ContentOS - Performance & Code Quality Report

**Project:** ContentOS (SM Automation)
**Date:** 2026-01-27
**Reviewer:** Claude Code (Technical Audit)
**Audit Type:** Performance, Code Quality, Anti-Patterns

---

## Executive Summary

This report identifies **performance bottlenecks, inefficient code patterns, and code quality issues** that could impact application scalability and maintainability.

### Overall Code Quality Score: 72/100

| Category | Score | Severity |
|----------|-------|----------|
| Performance | 5/10 | CRITICAL |
| Type Safety | 7/10 | MEDIUM |
| Error Handling | 6/10 | MEDIUM |
| Code Organization | 8/10 | LOW |
| Security Patterns | 7/10 | MEDIUM |

---

## Section 1: CRITICAL Performance Issues

### 1.1 O(n) Session Validation - CRITICAL

**Location:** `lib/session.ts:37-38` and `lib/auth.ts:239-250`

**Problem:** Every authenticated request:
1. Fetches ALL valid sessions from database (`getAllValidSessions()`)
2. Loops through ALL sessions
3. Runs `bcrypt.compare()` on each until match found

```typescript
// lib/session.ts:37-38 - INEFFICIENT
const sessions = await supabaseDb.getAllValidSessions()
const session = await validateSessionToken(sessionToken, sessions)

// lib/auth.ts:239-250 - O(n) loop with expensive bcrypt
export async function validateSessionToken(token: string, sessions: Session[]): Promise<Session | null> {
  for (const session of sessions) {
    if (!session.isValid) continue
    if (isSessionExpired(session.expiresAt)) continue

    const isMatch = await verifyToken(token, session.tokenHash)  // bcrypt.compare - SLOW
    if (isMatch) {
      return session
    }
  }
  return null
}
```

**Impact:**
- With 100 users having 2 sessions each = 200 bcrypt comparisons per request (worst case)
- bcrypt is intentionally slow (~100ms per comparison)
- Worst case: 200 * 100ms = 20 seconds per request!
- Gets exponentially worse as users grow

**Fix:** Query session by token hash directly:
```typescript
// BETTER: Query specific session by token
async function getSessionByToken(tokenHash: string): Promise<Session | null> {
  const { data } = await supabase
    .from("sessions")
    .select("*")
    .eq("token_hash", tokenHash)
    .eq("is_valid", true)
    .single()
  return data
}
```

Or use database index on token_hash column.

### 1.2 Duplicate Session Fetching

**Problem:** Many API routes call `getAllValidSessions()` directly instead of using `getCurrentUser()`:

| File | Line | Issue |
|------|------|-------|
| `api/onboarding/themes/route.ts` | 19 | Direct call |
| `api/auth/logout/route.ts` | 16 | Direct call |
| `api/onboarding/persona/route.ts` | 18 | Direct call |
| `api/onboarding/voice/route.ts` | 18 | Direct call |
| `api/onboarding/profile/route.ts` | 17 | Direct call |
| `api/auth/me/route.ts` | 21 | Direct call |
| `api/templates/route.ts` | 16 | Direct call |
| `api/onboarding/context/route.ts` | 23 | Direct call |
| `api/onboarding/schedule/route.ts` | 27 | Direct call |
| `api/onboarding/complete/route.ts` | 17 | Direct call |

**Impact:** Each route independently fetches ALL sessions, multiplying the O(n) problem.

### 1.3 Password Reset Token Validation - Same Pattern

**Location:** `api/auth/reset-password/route.ts:45-48`

```typescript
const resetTokens = await supabaseDb.getAllPasswordResetTokens()
for (const storedToken of resetTokens) {
  // bcrypt compare on each token
}
```

**Impact:** Same O(n) problem with password reset tokens.

---

## Section 2: Type Safety Issues

### 2.1 Excessive Use of `any` Type

**Location:** `lib/supabase-db.ts` (multiple locations)

```typescript
// Examples of any usage
private dbToContentItem(row: any): ContentItem { ... }
private contentItemToDb(item: Partial<ContentItem>): any { ... }
private dbToUser(row: any): User { ... }
private userToDb(user: Partial<User>): any { ... }
```

**Files with `any` usage:**
| File | Count | Severity |
|------|-------|----------|
| `lib/supabase-db.ts` | 15+ | MEDIUM |
| `lib/rate-limit.ts` | 2 | LOW |

**Impact:** Defeats TypeScript's type checking, can lead to runtime errors.

**Fix:** Use Supabase generated types or define proper interfaces.

---

## Section 3: Error Handling Issues

### 3.1 Console Logging in Production Code

**Found 50+ console.error/log statements in lib files:**

```bash
lib/rate-limit.ts: 7 console statements
lib/supabase-db.ts: 30+ console statements
```

**Impact:**
- Performance overhead in production
- Potential information leakage
- No structured logging

**Fix:** Use a proper logging library with log levels (e.g., pino, winston).

### 3.2 Silent Error Swallowing

**Pattern found in multiple places:**
```typescript
// Fire and forget without proper error handling
supabaseDb.updateSessionActivity(session.sessionId).catch(console.error)
```

**Impact:** Errors are logged but not properly tracked or handled.

---

## Section 4: React Performance Issues

### 4.1 useEffect Dependencies

Most useEffect hooks have proper dependencies, but some patterns could cause issues:

```typescript
// app/(dashboard)/content/page.tsx:102
useEffect(() => { ... }, [])  // Empty deps - runs once

// app/(dashboard)/topics/page.tsx:97
useEffect(() => { ... }, [])  // Empty deps
```

**Status:** Generally OK - empty deps are intentional for initial data fetch.

### 4.2 setTimeout Usage

```typescript
// app/(dashboard)/topics/page.tsx:289
setTimeout(() => scrollToTopics(), 500)

// app/(dashboard)/settings/page.tsx:95
await new Promise(resolve => setTimeout(resolve, 1000))
```

**Impact:** Arbitrary delays can cause race conditions. The 1000ms delay in settings seems unnecessary.

---

## Section 5: Database Query Patterns

### 5.1 No Pagination on Large Lists

**Location:** `lib/supabase-db.ts`

```typescript
async getContentCalendar(userId: string): Promise<ContentItem[]> {
  const { data } = await supabaseAdmin
    .from("content_calendar")
    .select("*")
    .eq("user_id", userId)  // No limit!
}
```

**Impact:** As content grows, fetching all items becomes slow.

**Fix:** Add pagination:
```typescript
.range(offset, offset + limit)
```

### 5.2 Multiple Sequential Database Calls

**Location:** `lib/session.ts:27-56`

```typescript
// getCurrentUser makes 3 sequential DB calls
const sessions = await supabaseDb.getAllValidSessions()  // Call 1
const user = await supabaseDb.getUserById(session.userId)  // Call 2
const profile = await supabaseDb.getUserProfile(user.userId)  // Call 3
```

**Impact:** 3 round trips to database per request.

**Fix:** Use Supabase joins or batch queries.

---

## Section 6: Security Code Review

### 6.1 Development Token Exposure

**Location:** `api/auth/forgot-password/route.ts:46`

```typescript
// TODO: In production, send email with reset link
// For development, return the token
return NextResponse.json({
  success: true,
  message: "...",
  _devToken: resetToken  // REMOVE BEFORE PRODUCTION
})
```

**Impact:** If NODE_ENV is wrong, tokens could leak.

### 6.2 Session Token Hashing

**Location:** `lib/auth.ts:114-117`

```typescript
export async function hashToken(token: string): Promise<string> {
  // Use a faster hash for session tokens since they're already random
  return bcrypt.hash(token, 5)  // 5 rounds instead of 10
}
```

**Status:** Acceptable - session tokens are already cryptographically random UUIDs, lower rounds are fine.

---

## Section 7: Code Organization

### 7.1 Large Files

| File | Lines | Recommendation |
|------|-------|----------------|
| `lib/supabase-db.ts` | 1134+ | Consider splitting by entity |
| `lib/sheets.ts` | 1500+ | Legacy - consider deprecation |
| `app/(dashboard)/content/page.tsx` | 800+ | Consider component extraction |

### 7.2 Duplicate Code

Session validation logic is duplicated between:
- `lib/session.ts`
- Multiple API routes calling `getAllValidSessions()` directly

**Fix:** All routes should use `getCurrentUser()` from session.ts.

---

## Prioritized Fixes

### P0 - Critical (Performance Blocker)

| # | Issue | Fix | Effort |
|---|-------|-----|--------|
| 1 | O(n) session validation | Query by token hash directly | MEDIUM |
| 2 | Duplicate session fetching in API routes | Use getCurrentUser() consistently | LOW |

### P1 - High (Should Fix Soon)

| # | Issue | Fix | Effort |
|---|-------|-----|--------|
| 3 | Password reset O(n) | Query by token hash | LOW |
| 4 | Multiple sequential DB calls | Use joins/batch | MEDIUM |
| 5 | No pagination | Add limit/offset | LOW |

### P2 - Medium (Code Quality)

| # | Issue | Fix | Effort |
|---|-------|-----|--------|
| 6 | Excessive `any` types | Define proper types | MEDIUM |
| 7 | Console logging | Use structured logging | LOW |
| 8 | Dev token exposure | Remove or secure | LOW |

### P3 - Low (Nice to Have)

| # | Issue | Fix | Effort |
|---|-------|-----|--------|
| 9 | Large files | Split by entity | MEDIUM |
| 10 | setTimeout delays | Review necessity | LOW |

---

## Recommended Architectural Changes

### 1. Session Validation Optimization

```typescript
// Current: O(n) - fetches ALL sessions
const sessions = await supabaseDb.getAllValidSessions()
const session = await validateSessionToken(token, sessions)

// Recommended: O(1) - query by token directly
const session = await supabaseDb.getSessionByToken(token)
```

### 2. Add Database Indexes

```sql
-- Add index on session token for fast lookup
CREATE INDEX idx_sessions_token_hash ON sessions(token_hash) WHERE is_valid = true;

-- Add index on password reset tokens
CREATE INDEX idx_password_resets_token ON password_resets(token_hash) WHERE used = false;
```

### 3. Implement Caching Layer

Consider Redis or in-memory caching for:
- Session validation results (short TTL)
- User profile data
- Pillar/theme data

---

## TypeScript Compilation

```bash
npx tsc --noEmit
# Result: No errors
```

**Status:** TypeScript compilation passes without errors.

---

## Summary

The most critical issue is the **O(n) session validation** which will cause severe performance degradation as user count grows. This should be fixed before scaling to more users.

Other issues are code quality improvements that should be addressed but aren't blocking.

---

**Report Generated:** 2026-01-27
**Next Review:** After P0 fixes implemented
