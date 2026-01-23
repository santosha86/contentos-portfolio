import type { Metadata } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { headers } from "next/headers"
import "./globals.css"
import { Sidebar } from "@/components/sidebar"
import { ThemeProvider } from "@/components/theme-provider"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "ContentOS - AI-Powered Content Automation",
  description: "Create, manage, and publish strategic social media content with AI",
}

// Routes that should not show the sidebar
const noSidebarRoutes = ["/login", "/register", "/onboarding"]

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Get the current pathname from headers
  const headersList = await headers()
  const pathname = headersList.get("x-pathname") || headersList.get("x-invoke-path") || "/"

  // Check if current route should hide the sidebar
  const shouldHideSidebar = noSidebarRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  )

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {shouldHideSidebar ? (
            <main className="min-h-screen">{children}</main>
          ) : (
            <div className="flex h-screen overflow-hidden">
              <Sidebar />
              <main className="flex-1 overflow-y-auto">{children}</main>
            </div>
          )}
        </ThemeProvider>
      </body>
    </html>
  )
}
