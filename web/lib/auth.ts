import bcrypt from "bcryptjs"
import { v4 as uuidv4 } from "uuid"
import { cookies } from "next/headers"

// Constants
const SALT_ROUNDS = 10
const SESSION_EXPIRY_DAYS = 7
const SESSION_COOKIE_NAME = "session_token"

// Types
export type UserRole = "user" | "admin"

export interface User {
  userId: string
  email: string
  passwordHash: string
  name: string
  role: UserRole
  persona: string | null
  onboardingStep: string
  onboardingCompleted: boolean
  emailVerified: boolean
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
  status: "active" | "inactive" | "suspended"
}

export interface Session {
  sessionId: string
  userId: string
  tokenHash: string
  deviceInfo: string | null
  ipAddress: string | null
  createdAt: string
  expiresAt: string
  lastActiveAt: string
  isValid: boolean
}

export interface UserProfile {
  userId: string
  profession: string | null
  industry: string | null
  experienceYears: number | null
  companyName: string | null
  productName: string | null
  productDescription: string | null
  targetAudience: string | null
  bio: string | null
  linkedinUrl: string | null
  twitterHandle: string | null
  websiteUrl: string | null
  goals: string | null
  platformPrimary: string
  platformSecondary: string | null
  createdAt: string
  updatedAt: string
}

// Password Reset Token Interface
export interface PasswordResetToken {
  userId: string
  tokenHash: string
  expiresAt: string
  used: boolean
  createdAt: string
}

// ID Generation
// Using proper UUIDs for Supabase compatibility
export function generateUserId(): string {
  return uuidv4() // Full UUID for Supabase
}

export function generateSessionId(): string {
  return uuidv4() // Full UUID for Supabase
}

export function generateSessionToken(): string {
  return uuidv4() + uuidv4() // 64 character token
}

export function generateResetToken(): string {
  return uuidv4().replace(/-/g, "") // 32 character token
}

// Password Reset Expiry (1 hour)
const RESET_TOKEN_EXPIRY_HOURS = 1

export function getResetTokenExpiry(): string {
  const expiry = new Date()
  expiry.setHours(expiry.getHours() + RESET_TOKEN_EXPIRY_HOURS)
  return expiry.toISOString()
}

export function isResetTokenExpired(expiresAt: string): boolean {
  return new Date(expiresAt) < new Date()
}

// Password Hashing
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// Session Token Hashing (for storage)
export async function hashToken(token: string): Promise<string> {
  // Use a faster hash for session tokens since they're already random
  return bcrypt.hash(token, 5)
}

export async function verifyToken(
  token: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(token, hash)
}

// Session Expiry
export function getSessionExpiry(): string {
  const expiry = new Date()
  expiry.setDate(expiry.getDate() + SESSION_EXPIRY_DAYS)
  return expiry.toISOString()
}

export function isSessionExpired(expiresAt: string): boolean {
  return new Date(expiresAt) < new Date()
}

// Cookie Management
export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60, // in seconds
    path: "/",
  })
}

export async function getSessionCookie(): Promise<string | null> {
  const cookieStore = await cookies()
  const cookie = cookieStore.get(SESSION_COOKIE_NAME)
  return cookie?.value || null
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE_NAME)
}

// Validation
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validatePassword(password: string): {
  valid: boolean
  message: string
} {
  if (password.length < 8) {
    return { valid: false, message: "Password must be at least 8 characters" }
  }
  if (!/\d/.test(password)) {
    return {
      valid: false,
      message: "Password must contain at least one number",
    }
  }
  return { valid: true, message: "" }
}

export function validateName(name: string): { valid: boolean; message: string } {
  if (name.length < 2) {
    return { valid: false, message: "Name must be at least 2 characters" }
  }
  if (name.length > 100) {
    return { valid: false, message: "Name must be less than 100 characters" }
  }
  return { valid: true, message: "" }
}

// User creation helper
export function createUserObject(
  email: string,
  passwordHash: string,
  name: string,
  role: UserRole = "user"
): User {
  const now = new Date().toISOString()
  return {
    userId: generateUserId(),
    email: email.toLowerCase().trim(),
    passwordHash,
    name: name.trim(),
    role,
    persona: null,
    onboardingStep: "pending",
    onboardingCompleted: false,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
    status: "active",
  }
}

// Session creation helper
export async function createSessionObject(
  userId: string,
  token: string,
  deviceInfo?: string,
  ipAddress?: string
): Promise<Session> {
  const now = new Date().toISOString()
  return {
    sessionId: generateSessionId(),
    userId,
    tokenHash: await hashToken(token),
    deviceInfo: deviceInfo || null,
    ipAddress: ipAddress || null,
    createdAt: now,
    expiresAt: getSessionExpiry(),
    lastActiveAt: now,
    isValid: true,
  }
}

// Get current session from token
export async function validateSessionToken(token: string, sessions: Session[]): Promise<Session | null> {
  for (const session of sessions) {
    if (!session.isValid) continue
    if (isSessionExpired(session.expiresAt)) continue

    const isMatch = await verifyToken(token, session.tokenHash)
    if (isMatch) {
      return session
    }
  }
  return null
}

// Profile creation helper
export function createProfileObject(userId: string): UserProfile {
  const now = new Date().toISOString()
  return {
    userId,
    profession: null,
    industry: null,
    experienceYears: null,
    companyName: null,
    productName: null,
    productDescription: null,
    targetAudience: null,
    bio: null,
    linkedinUrl: null,
    twitterHandle: null,
    websiteUrl: null,
    goals: null,
    platformPrimary: "linkedin",
    platformSecondary: null,
    createdAt: now,
    updatedAt: now,
  }
}
