import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/session"
import { isAdmin } from "@/lib/roles"
import { AdminHeader } from "@/components/admin/admin-header"

export const metadata = {
  title: "Admin - ContentOS",
  description: "ContentOS Administration",
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getCurrentUser()

  if (!session) {
    redirect("/login")
  }

  const userIsAdmin = await isAdmin(session.user.userId)

  if (!userIsAdmin) {
    redirect("/")
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AdminHeader user={{ name: session.user.name, email: session.user.email }} />
      <main className="flex-1 container mx-auto px-4 py-6">{children}</main>
    </div>
  )
}
