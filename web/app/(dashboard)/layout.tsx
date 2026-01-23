import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/session"
import { DashboardHeader } from "@/components/dashboard-header"

/**
 * Dashboard Layout
 *
 * Protects all dashboard routes by checking:
 * 1. User is authenticated
 * 2. User has completed onboarding
 *
 * Redirects to login or onboarding as needed.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getCurrentUser()

  // Not authenticated - redirect to login
  if (!session) {
    redirect("/login")
  }

  // Onboarding not complete - redirect to current step
  if (!session.user.onboardingCompleted) {
    // Map "pending" to "profile" since that's the first actual step
    const rawStep = session.user.onboardingStep || "profile"
    const step = rawStep === "pending" ? "profile" : rawStep
    redirect(`/onboarding/${step}`)
  }

  // User is authenticated and has completed onboarding
  return (
    <div className="min-h-screen flex flex-col">
      <DashboardHeader user={{ name: session.user.name, email: session.user.email }} />
      <main className="flex-1">{children}</main>
    </div>
  )
}
