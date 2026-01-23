import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  validateEmail,
  generateResetToken,
  getResetTokenExpiry,
  hashToken,
} from "@/lib/auth"

/**
 * POST /api/auth/forgot-password
 * Request a password reset token
 *
 * In production, this would send an email with a reset link.
 * For Phase 2 (testing), the token is returned in the response for manual use.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body

    // Validate email
    if (!email || !validateEmail(email)) {
      return NextResponse.json(
        { error: "Valid email is required" },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await supabaseDb.getUserByEmail(email.toLowerCase().trim())

    // Always return success to prevent email enumeration attacks
    // Even if user doesn't exist, we don't reveal this information
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "If an account exists with this email, a reset link has been sent.",
      })
    }

    // Invalidate any existing reset tokens for this user
    await supabaseDb.invalidateUserResetTokens(user.userId)

    // Generate new reset token
    const resetToken = generateResetToken()
    const tokenHash = await hashToken(resetToken)
    const now = new Date().toISOString()

    // Store the token
    const success = await supabaseDb.createPasswordResetToken({
      userId: user.userId,
      tokenHash,
      expiresAt: getResetTokenExpiry(),
      used: false,
      createdAt: now,
    })

    if (!success) {
      console.error("Failed to create password reset token")
      return NextResponse.json(
        { error: "Failed to process reset request" },
        { status: 500 }
      )
    }

    // In production: Send email with reset link
    // For Phase 2 testing: Return token in response
    // The reset URL would be: /reset-password?token={resetToken}

    // Log for testing purposes (remove in production)
    console.log(`Password reset token for ${email}: ${resetToken}`)

    return NextResponse.json({
      success: true,
      message: "If an account exists with this email, a reset link has been sent.",
      // TEMPORARY for Phase 2 testing - remove before production
      _devToken: process.env.NODE_ENV === "development" ? resetToken : undefined,
    })
  } catch (error) {
    console.error("Error in forgot-password:", error)
    return NextResponse.json(
      { error: "Failed to process reset request" },
      { status: 500 }
    )
  }
}
