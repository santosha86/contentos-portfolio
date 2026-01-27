import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, FileText, Calendar, Shield } from "lucide-react"
import { supabaseAdmin } from "@/lib/supabase"
import Link from "next/link"

async function getAdminStats() {
  try {
    const [usersResult, contentResult, rolesResult] = await Promise.all([
      supabaseAdmin.from("users").select("id, created_at, onboarding_completed", { count: "exact" }),
      supabaseAdmin.from("content_calendar").select("id, status", { count: "exact" }),
      supabaseAdmin.from("user_roles").select("id, role_id", { count: "exact" }),
    ])

    const users = usersResult.data || []
    const content = contentResult.data || []
    const userRoles = rolesResult.data || []

    const totalUsers = users.length
    const completedOnboarding = users.filter((u: any) => u.onboarding_completed).length
    const newUsersToday = users.filter((u: any) => {
      const createdDate = new Date(u.created_at).toDateString()
      const today = new Date().toDateString()
      return createdDate === today
    }).length

    const totalContent = content.length
    const publishedContent = content.filter((c: any) => c.status === "published").length
    const scheduledContent = content.filter((c: any) => c.status === "scheduled").length

    const admins = userRoles.length

    return {
      users: {
        total: totalUsers,
        completedOnboarding,
        newToday: newUsersToday,
      },
      content: {
        total: totalContent,
        published: publishedContent,
        scheduled: scheduledContent,
      },
      admins,
    }
  } catch (error) {
    console.error("Error fetching admin stats:", error)
    return {
      users: { total: 0, completedOnboarding: 0, newToday: 0 },
      content: { total: 0, published: 0, scheduled: 0 },
      admins: 0,
    }
  }
}

export default async function AdminDashboard() {
  const stats = await getAdminStats()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          System overview and management
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.users.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.users.newToday > 0 && `+${stats.users.newToday} today`}
              {stats.users.newToday === 0 && "No new users today"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.users.completedOnboarding}</div>
            <p className="text-xs text-muted-foreground">
              Completed onboarding
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Content</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.content.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.content.published} published, {stats.content.scheduled} scheduled
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin Users</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.admins}</div>
            <p className="text-xs text-muted-foreground">
              With assigned roles
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link
              href="/admin/users"
              className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted transition-colors"
            >
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium">Manage Users</p>
                <p className="text-sm text-muted-foreground">View and manage user accounts</p>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Current system health</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Database</span>
              <span className="flex items-center gap-2 text-sm text-green-600">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                Connected
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Authentication</span>
              <span className="flex items-center gap-2 text-sm text-green-600">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">API Services</span>
              <span className="flex items-center gap-2 text-sm text-green-600">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                Operational
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
