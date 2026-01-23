import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/session"

interface DashboardGuardProps {
  children: React.ReactNode
}

/**
 * Server component that guards dashboard access.
 * Redirects to onboarding if user hasn't completed it.
 * Use this to wrap dashboard page content.
 */
export async function DashboardGuard({ children }: DashboardGuardProps) {
  const session = await getCurrentUser()

  // Not authenticated - middleware should handle this, but double-check
  if (!session) {
    redirect("/login")
  }

  // Onboarding not complete - redirect to current step
  if (!session.user.onboardingCompleted) {
    const step = session.user.onboardingStep || "profile"
    redirect(`/onboarding/${step}`)
  }

  // User is authenticated and has completed onboarding
  return <>{children}</>
}
