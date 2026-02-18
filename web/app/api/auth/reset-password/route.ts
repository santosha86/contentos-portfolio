import { NextRequest, NextResponse } from "next/server"
import { supabaseDb } from "@/lib/supabase-db"
import {
  validatePassword,
  hashPassword,
  verifyTokenLegacy,
  isResetTokenExpired,
} from "@/lib/auth"

/**
 * POST /api/auth/reset-password
 * Reset password using a valid reset token
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, password } = body

    // Validate input
    if (!token) {
      return NextResponse.json(
        { error: "Reset token is required" },
        { status: 400 }
      )
    }

    if (!password) {
      return NextResponse.json(
        { error: "New password is required" },
        { status: 400 }
      )
    }

    // Validate password strength
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      )
    }

    // Get all reset tokens and verify against them
    // (We need to verify the plain token against stored hashes)
    const resetTokens = await supabaseDb.getAllPasswordResetTokens()

    let validToken = null
    for (const storedToken of resetTokens) {
      if (storedToken.used) continue

      const isMatch = await verifyTokenLegacy(token, storedToken.tokenHash)
      if (isMatch) {
        validToken = storedToken
        break
      }
    }

    if (!validToken) {
      return NextResponse.json(
        { error: "Invalid or expired reset token" },
        { status: 400 }
      )
    }

    // Check if token is expired
    if (isResetTokenExpired(validToken.expiresAt)) {
      return NextResponse.json(
        { error: "Reset token has expired. Please request a new one." },
        { status: 400 }
      )
    }

    // Get user
    const user = await supabaseDb.getUserById(validToken.userId)
    if (!user || user.status !== "active") {
      return NextResponse.json(
        { error: "User account not found or inactive" },
        { status: 400 }
      )
    }

    // Hash new password
    const newPasswordHash = await hashPassword(password)

    // Update user's password
    const updateSuccess = await supabaseDb.updateUser(user.userId, {
      passwordHash: newPasswordHash,
    })

    if (!updateSuccess) {
      return NextResponse.json(
        { error: "Failed to update password" },
        { status: 500 }
      )
    }

    // Mark token as used
    await supabaseDb.markPasswordResetTokenUsed(validToken.tokenHash)

    // Invalidate all user sessions (force re-login)
    await supabaseDb.invalidateAllUserSessions(user.userId)

    return NextResponse.json({
      success: true,
      message: "Password has been reset successfully. Please log in with your new password.",
    })
  } catch (error) {
    console.error("Error in reset-password:", error)
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    )
  }
}
