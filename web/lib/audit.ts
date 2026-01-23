/**
 * Audit Logging Helper Functions
 *
 * Provides security event tracking for compliance and debugging.
 * All security-sensitive actions should be logged.
 *
 * @module lib/audit
 */

import { supabaseAdmin } from "./supabase"

// ============================================================================
// Types
// ============================================================================

/**
 * Standard audit action types
 */
export type AuditAction =
  | "login"
  | "logout"
  | "login_failed"
  | "login_rate_limited"
  | "password_reset_requested"
  | "password_reset_completed"
  | "password_changed"
  | "role_assigned"
  | "role_removed"
  | "permission_denied"
  | "content_created"
  | "content_updated"
  | "content_deleted"
  | "content_published"
  | "settings_updated"
  | "profile_updated"
  | "session_created"
  | "session_invalidated"
  | "session_rotated"
  | "api_key_created"
  | "api_key_revoked"
  | "user_created"
  | "user_deleted"
  | "user_suspended"
  | "user_reactivated"

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string
  userId: string | null
  action: AuditAction
  resource: string | null
  resourceId: string | null
  details: Record<string, any> | null
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
}

/**
 * Parameters for logging an audit event
 */
export interface AuditEventParams {
  userId?: string
  action: AuditAction
  resource?: string
  resourceId?: string
  details?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}

// ============================================================================
// Main Audit Functions
// ============================================================================

/**
 * Log a security audit event
 *
 * @param params - Audit event parameters
 * @returns The created audit log ID or null on error
 */
export async function logAuditEvent(
  params: AuditEventParams
): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("log_audit_event", {
      p_user_id: params.userId || null,
      p_action: params.action,
      p_resource: params.resource || null,
      p_resource_id: params.resourceId || null,
      p_details: params.details ? JSON.stringify(params.details) : null,
      p_ip_address: params.ipAddress || null,
      p_user_agent: params.userAgent || null,
    })

    if (error) {
      console.error("Audit log error:", error)
      return null
    }

    return data
  } catch (err) {
    console.error("Exception logging audit event:", err)
    return null
  }
}

/**
 * Log a security audit event (fire and forget - doesn't await)
 * Use this when you don't need to wait for the log to complete
 *
 * @param params - Audit event parameters
 */
export function logAuditEventAsync(params: AuditEventParams): void {
  logAuditEvent(params).catch((err) => {
    console.error("Async audit log error:", err)
  })
}

// ============================================================================
// Convenience Logging Functions
// ============================================================================

/**
 * Log a successful login
 */
export async function logLogin(
  userId: string,
  ipAddress?: string,
  userAgent?: string,
  details?: Record<string, any>
): Promise<void> {
  await logAuditEvent({
    userId,
    action: "login",
    details: { method: "password", ...details },
    ipAddress,
    userAgent,
  })
}

/**
 * Log a failed login attempt
 */
export async function logLoginFailed(
  email: string,
  ipAddress?: string,
  userAgent?: string,
  reason?: string
): Promise<void> {
  await logAuditEvent({
    action: "login_failed",
    details: { email, reason: reason || "invalid_credentials" },
    ipAddress,
    userAgent,
  })
}

/**
 * Log a rate-limited login attempt
 */
export async function logLoginRateLimited(
  email: string,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  await logAuditEvent({
    action: "login_rate_limited",
    details: { email },
    ipAddress,
    userAgent,
  })
}

/**
 * Log a logout
 */
export async function logLogout(
  userId: string,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  await logAuditEvent({
    userId,
    action: "logout",
    ipAddress,
    userAgent,
  })
}

/**
 * Log a permission denied event
 */
export async function logPermissionDenied(
  userId: string,
  requiredPermission: string,
  resource?: string,
  resourceId?: string,
  ipAddress?: string
): Promise<void> {
  await logAuditEvent({
    userId,
    action: "permission_denied",
    resource,
    resourceId,
    details: { required_permission: requiredPermission },
    ipAddress,
  })
}

/**
 * Log a role change
 */
export async function logRoleChange(
  userId: string,
  roleName: string,
  action: "assigned" | "removed",
  assignedBy: string,
  ipAddress?: string
): Promise<void> {
  await logAuditEvent({
    userId,
    action: action === "assigned" ? "role_assigned" : "role_removed",
    resource: "role",
    resourceId: roleName,
    details: { role: roleName, assigned_by: assignedBy },
    ipAddress,
  })
}

/**
 * Log content creation
 */
export async function logContentCreated(
  userId: string,
  contentId: string,
  contentType?: string,
  ipAddress?: string
): Promise<void> {
  await logAuditEvent({
    userId,
    action: "content_created",
    resource: "content",
    resourceId: contentId,
    details: { content_type: contentType },
    ipAddress,
  })
}

/**
 * Log content deletion
 */
export async function logContentDeleted(
  userId: string,
  contentId: string,
  ipAddress?: string
): Promise<void> {
  await logAuditEvent({
    userId,
    action: "content_deleted",
    resource: "content",
    resourceId: contentId,
    ipAddress,
  })
}

/**
 * Log settings update
 */
export async function logSettingsUpdated(
  userId: string,
  settingKeys: string[],
  ipAddress?: string
): Promise<void> {
  await logAuditEvent({
    userId,
    action: "settings_updated",
    resource: "settings",
    details: { updated_keys: settingKeys },
    ipAddress,
  })
}

// ============================================================================
// Query Functions
// ============================================================================

/**
 * Get audit logs for a user
 *
 * @param userId - The user's ID
 * @param limit - Maximum number of entries to return
 * @param offset - Number of entries to skip
 */
export async function getAuditLogsForUser(
  userId: string,
  limit: number = 50,
  offset: number = 0
): Promise<AuditLogEntry[]> {
  const { data, error } = await supabaseAdmin
    .from("audit_log")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    console.error("Error fetching audit logs:", error)
    return []
  }

  return (data || []).map(mapToAuditLogEntry)
}

/**
 * Get audit logs by action type
 *
 * @param action - The action type to filter by
 * @param limit - Maximum number of entries to return
 * @param offset - Number of entries to skip
 */
export async function getAuditLogsByAction(
  action: AuditAction,
  limit: number = 50,
  offset: number = 0
): Promise<AuditLogEntry[]> {
  const { data, error } = await supabaseAdmin
    .from("audit_log")
    .select("*")
    .eq("action", action)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    console.error("Error fetching audit logs:", error)
    return []
  }

  return (data || []).map(mapToAuditLogEntry)
}

/**
 * Get audit logs for a specific resource
 *
 * @param resource - The resource type
 * @param resourceId - The resource ID
 * @param limit - Maximum number of entries to return
 */
export async function getAuditLogsForResource(
  resource: string,
  resourceId: string,
  limit: number = 50
): Promise<AuditLogEntry[]> {
  const { data, error } = await supabaseAdmin
    .from("audit_log")
    .select("*")
    .eq("resource", resource)
    .eq("resource_id", resourceId)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) {
    console.error("Error fetching audit logs:", error)
    return []
  }

  return (data || []).map(mapToAuditLogEntry)
}

/**
 * Get recent security events (login failures, permission denials, etc.)
 *
 * @param limit - Maximum number of entries to return
 */
export async function getRecentSecurityEvents(
  limit: number = 100
): Promise<AuditLogEntry[]> {
  const securityActions: AuditAction[] = [
    "login_failed",
    "login_rate_limited",
    "permission_denied",
    "role_assigned",
    "role_removed",
    "user_suspended",
    "session_invalidated",
  ]

  const { data, error } = await supabaseAdmin
    .from("audit_log")
    .select("*")
    .in("action", securityActions)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) {
    console.error("Error fetching security events:", error)
    return []
  }

  return (data || []).map(mapToAuditLogEntry)
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Map database row to AuditLogEntry
 */
function mapToAuditLogEntry(row: any): AuditLogEntry {
  return {
    id: row.id,
    userId: row.user_id,
    action: row.action,
    resource: row.resource,
    resourceId: row.resource_id,
    details: row.details,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    createdAt: row.created_at,
  }
}

/**
 * Extract audit context from Next.js request
 */
export function getAuditContext(request: Request): {
  ipAddress: string | null
  userAgent: string | null
} {
  const headers = request.headers

  // Get IP address
  let ipAddress: string | null = null
  const forwardedFor = headers.get("x-forwarded-for")
  if (forwardedFor) {
    ipAddress = forwardedFor.split(",")[0].trim()
  } else {
    ipAddress = headers.get("x-real-ip") || headers.get("cf-connecting-ip")
  }

  // Get user agent
  const userAgent = headers.get("user-agent")

  return { ipAddress, userAgent }
}
