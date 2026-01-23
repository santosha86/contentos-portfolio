/**
 * Role-Based Access Control (RBAC) Helper Functions
 *
 * Provides functions for checking user roles and permissions.
 * Uses database functions for efficient permission checks.
 *
 * @module lib/roles
 */

import { supabaseAdmin } from "./supabase"

// ============================================================================
// Types
// ============================================================================

export type RoleName = "admin" | "user" | "team_member" | "viewer"

export interface Role {
  id: string
  name: RoleName
  displayName: string
  description: string | null
  isSystem: boolean
  priority: number
  createdAt: string
  updatedAt: string
}

export interface Permission {
  id: string
  name: string
  displayName: string
  description: string | null
  resource: string
  action: string
  createdAt: string
}

export interface UserRoleAssignment {
  id: string
  userId: string
  roleId: string
  assignedBy: string | null
  assignedAt: string
  expiresAt: string | null
  isActive: boolean
  notes: string | null
}

export interface CachedPermissions {
  permissions: string[]
  roles: string[]
}

// ============================================================================
// Role Check Functions
// ============================================================================

/**
 * Check if user has a specific role
 * Uses database function for efficiency
 *
 * @param userId - The user's ID
 * @param roleName - The role name to check
 * @returns True if user has the role
 */
export async function userHasRole(
  userId: string,
  roleName: RoleName
): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin.rpc("user_has_role", {
      p_user_id: userId,
      p_role_name: roleName,
    })

    if (error) {
      console.error("Error checking role:", error)
      return false
    }

    return data === true
  } catch (err) {
    console.error("Exception checking role:", err)
    return false
  }
}

/**
 * Check if user has a specific permission
 *
 * @param userId - The user's ID
 * @param permissionName - The permission name (e.g., "content:create")
 * @returns True if user has the permission
 */
export async function userHasPermission(
  userId: string,
  permissionName: string
): Promise<boolean> {
  try {
    const { data, error } = await supabaseAdmin.rpc("user_has_permission", {
      p_user_id: userId,
      p_permission_name: permissionName,
    })

    if (error) {
      console.error("Error checking permission:", error)
      return false
    }

    return data === true
  } catch (err) {
    console.error("Exception checking permission:", err)
    return false
  }
}

/**
 * Check if user is an admin
 *
 * @param userId - The user's ID
 * @returns True if user has admin role
 */
export async function isAdmin(userId: string): Promise<boolean> {
  return userHasRole(userId, "admin")
}

/**
 * Check if user has any of the specified roles
 *
 * @param userId - The user's ID
 * @param roleNames - Array of role names to check
 * @returns True if user has at least one of the roles
 */
export async function userHasAnyRole(
  userId: string,
  roleNames: RoleName[]
): Promise<boolean> {
  const { roles } = await getCachedPermissions(userId)
  return roleNames.some((role) => roles.includes(role))
}

/**
 * Check if user has all of the specified permissions
 *
 * @param userId - The user's ID
 * @param permissionNames - Array of permission names to check
 * @returns True if user has all permissions
 */
export async function userHasAllPermissions(
  userId: string,
  permissionNames: string[]
): Promise<boolean> {
  const { permissions } = await getCachedPermissions(userId)
  return permissionNames.every((perm) => permissions.includes(perm))
}

/**
 * Check if user has any of the specified permissions
 *
 * @param userId - The user's ID
 * @param permissionNames - Array of permission names to check
 * @returns True if user has at least one permission
 */
export async function userHasAnyPermission(
  userId: string,
  permissionNames: string[]
): Promise<boolean> {
  const { permissions } = await getCachedPermissions(userId)
  return permissionNames.some((perm) => permissions.includes(perm))
}

// ============================================================================
// Permission Retrieval Functions
// ============================================================================

/**
 * Get all permissions for a user (uncached)
 *
 * @param userId - The user's ID
 * @returns Array of permission names
 */
export async function getUserPermissions(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabaseAdmin.rpc("get_user_permissions", {
      p_user_id: userId,
    })

    if (error) {
      console.error("Error getting permissions:", error)
      return []
    }

    return (data || []).map((p: any) => p.permission_name)
  } catch (err) {
    console.error("Exception getting permissions:", err)
    return []
  }
}

/**
 * Get all roles for a user (uncached)
 *
 * @param userId - The user's ID
 * @returns Array of role names
 */
export async function getUserRoles(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabaseAdmin.rpc("get_user_roles", {
      p_user_id: userId,
    })

    if (error) {
      console.error("Error getting roles:", error)
      return []
    }

    return (data || []).map((r: any) => r.role_name)
  } catch (err) {
    console.error("Exception getting roles:", err)
    return []
  }
}

// ============================================================================
// Permission Caching Functions
// ============================================================================

/**
 * Get user permissions with caching (5-minute TTL)
 * Much faster than repeated database joins
 *
 * @param userId - The user's ID
 * @returns Cached permissions and roles
 */
export async function getCachedPermissions(
  userId: string
): Promise<CachedPermissions> {
  try {
    const { data, error } = await supabaseAdmin.rpc("get_cached_permissions", {
      p_user_id: userId,
    })

    if (error || !data || data.length === 0) {
      console.error("Cache error:", error)
      return { permissions: [], roles: [] }
    }

    return {
      permissions: data[0].permissions || [],
      roles: data[0].roles || [],
    }
  } catch (err) {
    console.error("Exception getting cached permissions:", err)
    return { permissions: [], roles: [] }
  }
}

/**
 * Invalidate permission cache (call after role changes)
 *
 * @param userId - The user's ID (optional, invalidates all if not provided)
 */
export async function invalidatePermissionCache(
  userId?: string
): Promise<void> {
  try {
    await supabaseAdmin.rpc("invalidate_permission_cache", {
      p_user_id: userId || null,
    })
  } catch (err) {
    console.error("Exception invalidating cache:", err)
  }
}

/**
 * Check permission using cache (faster than direct lookup)
 *
 * @param userId - The user's ID
 * @param permission - The permission to check
 * @returns True if user has the permission
 */
export async function hasPermissionCached(
  userId: string,
  permission: string
): Promise<boolean> {
  const { permissions } = await getCachedPermissions(userId)
  return permissions.includes(permission)
}

/**
 * Check role using cache (faster than direct lookup)
 *
 * @param userId - The user's ID
 * @param roleName - The role to check
 * @returns True if user has the role
 */
export async function hasRoleCached(
  userId: string,
  roleName: RoleName
): Promise<boolean> {
  const { roles } = await getCachedPermissions(userId)
  return roles.includes(roleName)
}

// ============================================================================
// Role Management Functions (Admin Only)
// ============================================================================

/**
 * Assign a role to a user
 *
 * @param userId - The user to assign the role to
 * @param roleName - The role to assign
 * @param assignedBy - The admin assigning the role
 * @param options - Optional parameters (expiresAt, notes)
 */
export async function assignRole(
  userId: string,
  roleName: RoleName,
  assignedBy: string,
  options?: { expiresAt?: string; notes?: string }
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get the role ID
    const { data: role, error: roleError } = await supabaseAdmin
      .from("roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !role) {
      return { success: false, error: `Role not found: ${roleName}` }
    }

    // Insert the user role assignment
    const { error: insertError } = await supabaseAdmin.from("user_roles").insert({
      user_id: userId,
      role_id: role.id,
      assigned_by: assignedBy,
      expires_at: options?.expiresAt || null,
      notes: options?.notes || null,
    })

    if (insertError) {
      // Check if it's a duplicate
      if (insertError.code === "23505") {
        return { success: false, error: "User already has this role" }
      }
      return { success: false, error: insertError.message }
    }

    // Invalidate cache
    await invalidatePermissionCache(userId)

    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

/**
 * Remove a role from a user
 *
 * @param userId - The user to remove the role from
 * @param roleName - The role to remove
 */
export async function removeRole(
  userId: string,
  roleName: RoleName
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get the role ID
    const { data: role, error: roleError } = await supabaseAdmin
      .from("roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !role) {
      return { success: false, error: `Role not found: ${roleName}` }
    }

    // Delete the user role assignment
    const { error: deleteError } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", userId)
      .eq("role_id", role.id)

    if (deleteError) {
      return { success: false, error: deleteError.message }
    }

    // Invalidate cache
    await invalidatePermissionCache(userId)

    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
}

/**
 * Get all available roles
 */
export async function getAllRoles(): Promise<Role[]> {
  const { data, error } = await supabaseAdmin
    .from("roles")
    .select("*")
    .order("priority", { ascending: false })

  if (error) {
    console.error("Error fetching roles:", error)
    return []
  }

  return (data || []).map((r: any) => ({
    id: r.id,
    name: r.name,
    displayName: r.display_name,
    description: r.description,
    isSystem: r.is_system,
    priority: r.priority,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }))
}

/**
 * Get all users with a specific role
 */
export async function getUsersWithRole(roleName: RoleName): Promise<string[]> {
  const { data: role, error: roleError } = await supabaseAdmin
    .from("roles")
    .select("id")
    .eq("name", roleName)
    .single()

  if (roleError || !role) {
    console.error("Role not found:", roleName)
    return []
  }

  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("user_id")
    .eq("role_id", role.id)
    .eq("is_active", true)

  if (error) {
    console.error("Error fetching users with role:", error)
    return []
  }

  return (data || []).map((r: any) => r.user_id)
}
