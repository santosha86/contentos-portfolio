import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/session"
import { ProgressIndicator } from "@/components/onboarding/progress-indicator"
import { ThemeProvider } from "@/components/theme-provider"
import { Sparkles } from "lucide-react"
import { OnboardingLogoutButton } from "@/components/onboarding/logout-button"

export const metadata: Metadata = {
  title: "Setup - ContentOS",
  description: "Set up your ContentOS account",
}

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Check if user is authenticated
  const session = await getCurrentUser()

  if (!session) {
    redirect("/login")
  }

  // If onboarding is complete, redirect to dashboard
  if (session.user.onboardingCompleted) {
    redirect("/")
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <div className="min-h-screen bg-background">
        {/* Header with logo */}
        <header className="border-b">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Sparkles className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold">ContentOS</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Setting up as <span className="font-medium text-foreground">{session.user.name || session.user.email}</span>
              </span>
              <OnboardingLogoutButton />
            </div>
          </div>
        </header>

        {/* Progress indicator */}
        <ProgressIndicator currentStep={session.user.onboardingStep} />

        {/* Main content */}
        <main className="container mx-auto px-4 py-8">{children}</main>
      </div>
    </ThemeProvider>
  )
}
