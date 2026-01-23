/**
 * Authentication & Authorization Middleware
 *
 * Provides a higher-order function for protecting API routes with
 * authentication, role checks, and permission checks.
 *
 * Implements all security features from Architecture Review:
 * - Authentication validation
 * - Role-based access control
 * - Permission-based access control
 * - Audit logging
 *
 * @module lib/auth-middleware
 */

import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "./session"
import { getCachedPermissions, RoleName } from "./roles"
import { logAuditEvent, getAuditContext, AuditAction } from "./audit"

// ============================================================================
// Types
// ============================================================================

/**
 * User context passed to handlers
 */
export interface AuthContext {
  /** The authenticated user (null if not authenticated) */
  user: {
    userId: string
    email: string
    name: string | null
    persona: string | null
    onboardingCompleted: boolean
  } | null
  /** User's permissions (empty if not authenticated) */
  permissions: string[]
  /** User's roles (empty if not authenticated) */
  roles: string[]
}

/**
 * Options for the withAuth middleware
 */
export interface AuthOptions {
  /** Require authentication (default: true) */
  requireAuth?: boolean

  /** Require a specific role */
  requireRole?: RoleName

  /** Require any of these roles */
  requireAnyRole?: RoleName[]

  /** Require a specific permission */
  requirePermission?: string

  /** Require any of these permissions */
  requireAnyPermission?: string[]

  /** Require all of these permissions */
  requireAllPermissions?: string[]

  /** Audit action to log on successful access */
  auditAction?: AuditAction

  /** Custom audit details */
  auditDetails?: Record<string, any>
}

/**
 * Handler function type for withAuth
 */
export type AuthHandler = (
  request: NextRequest,
  context: AuthContext
) => Promise<NextResponse>

// ============================================================================
// Main Middleware
// ============================================================================

/**
 * Higher-order function for API route authorization
 *
 * Wraps an API handler with authentication and authorization checks.
 * Implements all security features from Architecture Review.
 *
 * @example
 * // Basic authentication
 * export const GET = withAuth(async (req, { user }) => {
 *   return NextResponse.json({ userId: user?.userId })
 * })
 *
 * @example
 * // Admin-only endpoint
 * export const GET = withAuth(handler, { requireRole: "admin" })
 *
 * @example
 * // Permission-based access
 * export const POST = withAuth(handler, { requirePermission: "content:create" })
 *
 * @example
 * // Multiple options
 * export const DELETE = withAuth(handler, {
 *   requireAnyRole: ["admin", "team_member"],
 *   auditAction: "content_deleted"
 * })
 */
export function withAuth(
  handler: AuthHandler,
  options: AuthOptions = { requireAuth: true }
): (request: NextRequest) => Promise<NextResponse> {
  return async (request: NextRequest): Promise<NextResponse> => {
    const { ipAddress, userAgent } = getAuditContext(request)

    // ========================================================================
    // 1. Check Authentication
    // ========================================================================
    const session = await getCurrentUser()

    if (!session && options.requireAuth !== false) {
      await logAuditEvent({
        action: "permission_denied",
        details: {
          reason: "not_authenticated",
          path: request.nextUrl.pathname,
          method: request.method,
        },
        ipAddress: ipAddress || undefined,
        userAgent: userAgent || undefined,
      })

      return NextResponse.json(
        { error: "Unauthorized", message: "Authentication required" },
        { status: 401 }
      )
    }

    // If no auth required and no session, pass through with empty context
    if (!session) {
      return handler(request, { user: null, permissions: [], roles: [] })
    }

    // ========================================================================
    // 2. Get Cached Permissions (fast)
    // ========================================================================
    const { permissions, roles } = await getCachedPermissions(session.user.userId)

    // ========================================================================
    // 3. Check Role Requirements
    // ========================================================================

    // Check specific role
    if (options.requireRole && !roles.includes(options.requireRole)) {
      await logAuditEvent({
        userId: session.user.userId,
        action: "permission_denied",
        details: {
          reason: "missing_role",
          required: options.requireRole,
          path: request.nextUrl.pathname,
        },
        ipAddress: ipAddress || undefined,
      })

      return NextResponse.json(
        {
          error: "Forbidden",
          message: `Role '${options.requireRole}' required`,
        },
        { status: 403 }
      )
    }

    // Check any role
    if (
      options.requireAnyRole &&
      !options.requireAnyRole.some((r) => roles.includes(r))
    ) {
      await logAuditEvent({
        userId: session.user.userId,
        action: "permission_denied",
        details: {
          reason: "missing_any_role",
          required: options.requireAnyRole,
          path: request.nextUrl.pathname,
        },
        ipAddress: ipAddress || undefined,
      })

      return NextResponse.json(
        {
          error: "Forbidden",
          message: `One of roles [${options.requireAnyRole.join(", ")}] required`,
        },
        { status: 403 }
      )
    }

    // ========================================================================
    // 4. Check Permission Requirements
    // ========================================================================

    // Check specific permission
    if (options.requirePermission && !permissions.includes(options.requirePermission)) {
      await logAuditEvent({
        userId: session.user.userId,
        action: "permission_denied",
        details: {
          reason: "missing_permission",
          required: options.requirePermission,
          path: request.nextUrl.pathname,
        },
        ipAddress: ipAddress || undefined,
      })

      return NextResponse.json(
        {
          error: "Forbidden",
          message: `Permission '${options.requirePermission}' required`,
        },
        { status: 403 }
      )
    }

    // Check any permission
    if (
      options.requireAnyPermission &&
      !options.requireAnyPermission.some((p) => permissions.includes(p))
    ) {
      await logAuditEvent({
        userId: session.user.userId,
        action: "permission_denied",
        details: {
          reason: "missing_any_permission",
          required: options.requireAnyPermission,
          path: request.nextUrl.pathname,
        },
        ipAddress: ipAddress || undefined,
      })

      return NextResponse.json(
        {
          error: "Forbidden",
          message: `One of permissions [${options.requireAnyPermission.join(", ")}] required`,
        },
        { status: 403 }
      )
    }

    // Check all permissions
    if (options.requireAllPermissions) {
      const missingPermissions = options.requireAllPermissions.filter(
        (p) => !permissions.includes(p)
      )

      if (missingPermissions.length > 0) {
        await logAuditEvent({
          userId: session.user.userId,
          action: "permission_denied",
          details: {
            reason: "missing_permissions",
            required: options.requireAllPermissions,
            missing: missingPermissions,
            path: request.nextUrl.pathname,
          },
          ipAddress: ipAddress || undefined,
        })

        return NextResponse.json(
          {
            error: "Forbidden",
            message: `Permissions [${missingPermissions.join(", ")}] required`,
          },
          { status: 403 }
        )
      }
    }

    // ========================================================================
    // 5. Log Audit Event (if configured)
    // ========================================================================
    if (options.auditAction) {
      await logAuditEvent({
        userId: session.user.userId,
        action: options.auditAction,
        details: {
          path: request.nextUrl.pathname,
          method: request.method,
          ...options.auditDetails,
        },
        ipAddress: ipAddress || undefined,
      })
    }

    // ========================================================================
    // 6. Call Handler with Context
    // ========================================================================
    return handler(request, {
      user: session.user,
      permissions,
      roles,
    })
  }
}

// ============================================================================
// Convenience Wrappers
// ============================================================================

/**
 * Require admin role
 */
export function withAdminAuth(handler: AuthHandler): (request: NextRequest) => Promise<NextResponse> {
  return withAuth(handler, { requireRole: "admin" })
}

/**
 * Require user to be authenticated (default behavior)
 */
export function withUserAuth(handler: AuthHandler): (request: NextRequest) => Promise<NextResponse> {
  return withAuth(handler, { requireAuth: true })
}

/**
 * Allow unauthenticated access (public endpoint)
 */
export function withPublicAuth(handler: AuthHandler): (request: NextRequest) => Promise<NextResponse> {
  return withAuth(handler, { requireAuth: false })
}

/**
 * Require content creation permission
 */
export function withContentCreateAuth(handler: AuthHandler): (request: NextRequest) => Promise<NextResponse> {
  return withAuth(handler, {
    requireAnyPermission: ["content:create", "content:create_own"],
  })
}

/**
 * Require content read permission
 */
export function withContentReadAuth(handler: AuthHandler): (request: NextRequest) => Promise<NextResponse> {
  return withAuth(handler, {
    requireAnyPermission: ["content:read", "content:read_own"],
  })
}

/**
 * Require settings update permission
 */
export function withSettingsAuth(handler: AuthHandler): (request: NextRequest) => Promise<NextResponse> {
  return withAuth(handler, {
    requireAnyPermission: ["settings:update", "settings:update_global"],
  })
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Check if user can access a specific resource
 * Useful for owner-based access control
 *
 * @param context - Auth context from withAuth
 * @param resourceOwnerId - The owner of the resource
 * @param adminOverride - Allow admins to access any resource
 */
export function canAccessResource(
  context: AuthContext,
  resourceOwnerId: string,
  adminOverride: boolean = true
): boolean {
  if (!context.user) {
    return false
  }

  // Owner can always access their own resources
  if (context.user.userId === resourceOwnerId) {
    return true
  }

  // Admins can access any resource if override is enabled
  if (adminOverride && context.roles.includes("admin")) {
    return true
  }

  // Team members might have access (depends on your business logic)
  // This is a placeholder - implement based on your requirements
  // if (context.roles.includes("team_member")) {
  //   return checkTeamMembership(context.user.userId, resourceOwnerId)
  // }

  return false
}

/**
 * Create a standard error response
 */
export function createAuthError(
  status: 401 | 403,
  message: string
): NextResponse {
  return NextResponse.json(
    {
      error: status === 401 ? "Unauthorized" : "Forbidden",
      message,
    },
    { status }
  )
}
