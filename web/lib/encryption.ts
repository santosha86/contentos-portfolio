/**
 * Encryption Helper Functions
 *
 * Provides AES-256-GCM encryption for sensitive data like OAuth tokens.
 * Uses application-level encryption so keys never touch the database.
 *
 * Environment Variables Required:
 *   TOKEN_ENCRYPTION_KEY - 64-character hex string (256-bit key)
 *
 * @module lib/encryption
 */

import * as crypto from "crypto"

// ============================================================================
// Configuration
// ============================================================================

const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 16 // 128 bits for GCM
const AUTH_TAG_LENGTH = 16 // 128 bits authentication tag
const KEY_LENGTH = 32 // 256 bits

/**
 * Get encryption key from environment
 * @throws Error if key is not configured or invalid
 */
function getEncryptionKey(): Buffer {
  const keyHex = process.env.TOKEN_ENCRYPTION_KEY

  if (!keyHex) {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY environment variable is not set. " +
        "Generate one with: openssl rand -hex 32"
    )
  }

  if (keyHex.length !== 64) {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY must be 64 hex characters (256 bits). " +
        "Generate one with: openssl rand -hex 32"
    )
  }

  return Buffer.from(keyHex, "hex")
}

// ============================================================================
// Main Encryption Functions
// ============================================================================

/**
 * Encrypt a string value using AES-256-GCM
 *
 * Output format: base64(IV + ciphertext + authTag)
 *
 * @param plaintext - The string to encrypt
 * @returns Encrypted string (base64 encoded) or null if input is null/undefined
 */
export function encrypt(plaintext: string | null | undefined): string | null {
  if (plaintext === null || plaintext === undefined) {
    return null
  }

  try {
    const key = getEncryptionKey()
    const iv = crypto.randomBytes(IV_LENGTH)

    const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    })

    const encrypted = Buffer.concat([
      cipher.update(plaintext, "utf8"),
      cipher.final(),
    ])

    const authTag = cipher.getAuthTag()

    // Combine: IV (16 bytes) + ciphertext (variable) + authTag (16 bytes)
    const combined = Buffer.concat([iv, encrypted, authTag])

    return combined.toString("base64")
  } catch (error) {
    console.error("Encryption error:", error)
    throw new Error("Failed to encrypt data")
  }
}

/**
 * Decrypt a string value using AES-256-GCM
 *
 * @param ciphertext - The encrypted string (base64 encoded)
 * @returns Decrypted string or null if input is null/undefined
 */
export function decrypt(ciphertext: string | null | undefined): string | null {
  if (ciphertext === null || ciphertext === undefined) {
    return null
  }

  try {
    const key = getEncryptionKey()
    const combined = Buffer.from(ciphertext, "base64")

    // Extract components
    const iv = combined.subarray(0, IV_LENGTH)
    const authTag = combined.subarray(-AUTH_TAG_LENGTH)
    const encrypted = combined.subarray(IV_LENGTH, -AUTH_TAG_LENGTH)

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    })
    decipher.setAuthTag(authTag)

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ])

    return decrypted.toString("utf8")
  } catch (error) {
    console.error("Decryption error:", error)
    throw new Error("Failed to decrypt data - key may be incorrect")
  }
}

// ============================================================================
// OAuth Token Helpers
// ============================================================================

/**
 * Encrypt OAuth tokens for storage
 *
 * @param tokens - Object containing access_token and optionally refresh_token
 * @returns Object with encrypted tokens
 */
export function encryptOAuthTokens(tokens: {
  accessToken: string
  refreshToken?: string | null
}): {
  encryptedAccessToken: string
  encryptedRefreshToken: string | null
} {
  return {
    encryptedAccessToken: encrypt(tokens.accessToken)!,
    encryptedRefreshToken: encrypt(tokens.refreshToken),
  }
}

/**
 * Decrypt OAuth tokens from storage
 *
 * @param encryptedTokens - Object containing encrypted tokens
 * @returns Object with decrypted tokens
 */
export function decryptOAuthTokens(encryptedTokens: {
  encryptedAccessToken: string
  encryptedRefreshToken?: string | null
}): {
  accessToken: string
  refreshToken: string | null
} {
  return {
    accessToken: decrypt(encryptedTokens.encryptedAccessToken)!,
    refreshToken: decrypt(encryptedTokens.encryptedRefreshToken),
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if encryption is properly configured
 *
 * @returns true if encryption key is set and valid
 */
export function isEncryptionConfigured(): boolean {
  try {
    getEncryptionKey()
    return true
  } catch {
    return false
  }
}

/**
 * Generate a new encryption key
 *
 * @returns 64-character hex string suitable for TOKEN_ENCRYPTION_KEY
 */
export function generateEncryptionKey(): string {
  return crypto.randomBytes(KEY_LENGTH).toString("hex")
}

/**
 * Rotate encryption - decrypt with old key and re-encrypt with new key
 *
 * @param ciphertext - Currently encrypted data
 * @param oldKeyHex - Previous encryption key (hex string)
 * @param newKeyHex - New encryption key (hex string)
 * @returns Re-encrypted data with new key
 */
export function rotateEncryption(
  ciphertext: string,
  oldKeyHex: string,
  newKeyHex: string
): string {
  // Temporarily set old key to decrypt
  const originalKey = process.env.TOKEN_ENCRYPTION_KEY
  process.env.TOKEN_ENCRYPTION_KEY = oldKeyHex

  try {
    const plaintext = decrypt(ciphertext)

    // Set new key to encrypt
    process.env.TOKEN_ENCRYPTION_KEY = newKeyHex
    const reEncrypted = encrypt(plaintext)

    return reEncrypted!
  } finally {
    // Restore original key
    process.env.TOKEN_ENCRYPTION_KEY = originalKey
  }
}

/**
 * Check if a value appears to be encrypted (base64 and correct structure)
 *
 * @param value - String to check
 * @returns true if value appears to be encrypted
 */
export function isEncrypted(value: string | null | undefined): boolean {
  if (!value) return false

  try {
    const decoded = Buffer.from(value, "base64")
    // Minimum size: IV (16) + some data (1) + authTag (16) = 33 bytes
    return decoded.length >= IV_LENGTH + 1 + AUTH_TAG_LENGTH
  } catch {
    return false
  }
}
