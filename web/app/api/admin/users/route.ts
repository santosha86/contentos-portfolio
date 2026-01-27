import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import { isAdmin, getAllRoles, assignRole, removeRole, RoleName } from "@/lib/roles"
import { supabaseAdmin } from "@/lib/supabase"

export interface AdminUser {
  id: string
  email: string
  name: string | null
  persona: string | null
  onboardingCompleted: boolean
  onboardingStep: string
  createdAt: string
  roles: string[]
  contentCount: number
}

export async function GET() {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userIsAdmin = await isAdmin(session.user.userId)
    if (!userIsAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { data: users, error: usersError } = await supabaseAdmin
      .from("users")
      .select("id, email, name, persona, onboarding_completed, onboarding_step, created_at")
      .order("created_at", { ascending: false })

    if (usersError) {
      console.error("Error fetching users:", usersError)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    const { data: userRoles, error: rolesError } = await supabaseAdmin
      .from("user_roles")
      .select(`
        user_id,
        roles:role_id (name)
      `)
      .eq("is_active", true)

    if (rolesError) {
      console.error("Error fetching user roles:", rolesError)
    }

    const rolesByUser = new Map<string, string[]>()
    if (userRoles) {
      for (const ur of userRoles) {
        const userId = ur.user_id
        const roleName = (ur.roles as any)?.name
        if (roleName) {
          const existing = rolesByUser.get(userId) || []
          existing.push(roleName)
          rolesByUser.set(userId, existing)
        }
      }
    }

    const { data: contentCounts, error: contentError } = await supabaseAdmin
      .from("content_calendar")
      .select("user_id")

    const contentByUser = new Map<string, number>()
    if (contentCounts) {
      for (const c of contentCounts) {
        const count = contentByUser.get(c.user_id) || 0
        contentByUser.set(c.user_id, count + 1)
      }
    }

    const roles = await getAllRoles()

    const adminUsers: AdminUser[] = (users || []).map((u: any) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      persona: u.persona,
      onboardingCompleted: u.onboarding_completed,
      onboardingStep: u.onboarding_step,
      createdAt: u.created_at,
      roles: rolesByUser.get(u.id) || [],
      contentCount: contentByUser.get(u.id) || 0,
    }))

    return NextResponse.json({
      users: adminUsers,
      availableRoles: roles,
    })
  } catch (error) {
    console.error("Error in admin users API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userIsAdmin = await isAdmin(session.user.userId)
    if (!userIsAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { action, userId, roleName } = body

    if (!action || !userId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (action === "assign_role") {
      if (!roleName) {
        return NextResponse.json({ error: "Role name required" }, { status: 400 })
      }
      const result = await assignRole(userId, roleName as RoleName, session.user.userId)
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 })
      }
      return NextResponse.json({ success: true, message: `Role ${roleName} assigned` })
    }

    if (action === "remove_role") {
      if (!roleName) {
        return NextResponse.json({ error: "Role name required" }, { status: 400 })
      }
      const result = await removeRole(userId, roleName as RoleName)
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 })
      }
      return NextResponse.json({ success: true, message: `Role ${roleName} removed` })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error in admin users POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
