import { cookies } from "next/headers"
import { supabaseDb } from "./supabase-db"
import {
  getTokenHash,
  isSessionExpired,
  isLegacyTokenHash,
  verifyTokenLegacy,
  type User,
  type UserProfile,
  type UserRole
} from "./auth"

export interface CurrentUser {
  userId: string
  email: string
  name: string
  role: UserRole
  persona: string | null
  onboardingStep: string
  onboardingCompleted: boolean
  emailVerified: boolean
  createdAt: string
  lastLoginAt: string | null
}

export interface SessionData {
  user: CurrentUser
  profile: UserProfile | null
}

/**
 * Get the current authenticated user from the session cookie.
 * Use this in Server Components and Server Actions.
 *
 * Performance: O(1) lookup using SHA-256 token hash with fallback for legacy bcrypt sessions.
 */
export async function getCurrentUser(): Promise<SessionData | null> {
  try {
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get("session_token")?.value

    if (!sessionToken) {
      return null
    }

    // O(1) lookup: Query directly by SHA-256 token hash
    const tokenHash = getTokenHash(sessionToken)
    let session = await supabaseDb.getSessionByTokenHash(tokenHash)

    // Fallback for legacy bcrypt sessions (will be phased out as users re-login)
    if (!session) {
      const legacySessions = await supabaseDb.getAllValidSessions()
      for (const legacySession of legacySessions) {
        if (!legacySession.isValid) continue
        if (isSessionExpired(legacySession.expiresAt)) continue
        if (!isLegacyTokenHash(legacySession.tokenHash)) continue

        const isMatch = await verifyTokenLegacy(sessionToken, legacySession.tokenHash)
        if (isMatch) {
          session = legacySession
          break
        }
      }
    }

    if (!session || !session.isValid || isSessionExpired(session.expiresAt)) {
      return null
    }

    // Get user data
    const user = await supabaseDb.getUserById(session.userId)

    if (!user || user.status !== "active") {
      return null
    }

    // Update session activity (fire and forget)
    supabaseDb.updateSessionActivity(session.sessionId).catch(console.error)

    // Get user profile
    const profile = await supabaseDb.getUserProfile(user.userId)

    return {
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        persona: user.persona,
        onboardingStep: user.onboardingStep,
        onboardingCompleted: user.onboardingCompleted,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
      profile,
    }
  } catch (error) {
    console.error("Error getting current user:", error)
    return null
  }
}

/**
 * Check if user is authenticated.
 * Quick check without fetching full user data.
 */
export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get("session_token")?.value
  return !!sessionToken
}

/**
 * Require authentication - throws redirect if not authenticated.
 * Use this at the top of protected pages/routes.
 */
export async function requireAuth(): Promise<SessionData> {
  const session = await getCurrentUser()

  if (!session) {
    // In server components, throwing a redirect works
    throw new Error("UNAUTHORIZED")
  }

  return session
}

/**
 * Check if user is admin
 */
export function isAdmin(user: CurrentUser | null): boolean {
  return user?.role === "admin"
}

/**
 * Require admin role - throws error if not admin.
 * Use this at the top of admin-only pages/routes.
 */
export async function requireAdmin(): Promise<SessionData> {
  const session = await requireAuth()

  if (session.user.role !== "admin") {
    throw new Error("ADMIN_REQUIRED")
  }

  return session
}
