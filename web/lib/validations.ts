/**
 * Zod Validation Schemas
 *
 * Centralized input validation for API routes.
 * Use these schemas to validate request bodies.
 *
 * @module lib/validations
 */

import { z } from "zod"

// ============================================================================
// Auth Schemas
// ============================================================================

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
})

// ============================================================================
// Onboarding Schemas
// ============================================================================

export const profileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  profession: z.string().min(1, "Profession is required").max(100),
  industry: z.string().min(1, "Industry is required").max(100),
  experience: z.string().optional(),
  company: z.string().max(100).optional(),
  product: z.string().max(200).optional(),
  goals: z.string().max(500).optional(),
  bio: z.string().max(2000).optional(),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  twitterHandle: z.string().max(50).optional(),
})

export const personaSchema = z.object({
  persona: z.enum(["builder", "thought-leader", "career-professional", "personal-brand"]),
})

export const themesSchema = z.object({
  themes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().optional(),
    })
  ).min(1, "Select at least one theme"),
})

export const scheduleSchema = z.object({
  schedule: z.record(
    z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]),
    z.object({
      pillarId: z.string().optional(),
      angleId: z.string().optional(),
      isActive: z.boolean(),
    })
  ),
})

export const voiceSchema = z.object({
  tone: z.string().min(1).max(50),
  style: z.string().min(1).max(50),
  emoji: z.enum(["none", "minimal", "moderate", "heavy"]).optional(),
  samplePost: z.string().max(5000).optional(),
})

// ============================================================================
// Content Schemas
// ============================================================================

export const generateTopicsSchema = z.object({
  pillarId: z.string().min(1, "Pillar ID is required"),
  count: z.number().int().min(1).max(10).optional().default(3),
})

export const generateContentSchema = z.object({
  topicId: z.string().min(1, "Topic ID is required"),
  platform: z.enum(["linkedin", "twitter"]),
})

export const updateContentSchema = z.object({
  id: z.string().min(1, "Content ID is required"),
  topic: z.string().max(500).optional(),
  content: z.string().max(10000).optional(),
  status: z.enum(["idea", "selected", "draft", "ready", "scheduled", "published", "archived"]).optional(),
  pillarId: z.string().optional(),
})

export const schedulePostSchema = z.object({
  contentId: z.string().min(1, "Content ID is required"),
  platform: z.enum(["linkedin", "twitter"]),
  scheduledFor: z.string().datetime().optional(),
})

// ============================================================================
// Pillar Schemas
// ============================================================================

export const createPillarSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
  exampleTopics: z.string().max(1000).optional(),
  hashtags: z.string().max(500).optional(),
})

export const updatePillarSchema = z.object({
  id: z.string().min(1, "Pillar ID is required"),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  exampleTopics: z.string().max(1000).optional(),
  hashtags: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
})

// ============================================================================
// Admin Schemas
// ============================================================================

export const adminUserActionSchema = z.object({
  action: z.enum(["assign_role", "remove_role"]),
  userId: z.string().uuid("Invalid user ID"),
  roleName: z.enum(["admin", "user", "team_member", "viewer"]).optional(),
})

// ============================================================================
// Helper Types
// ============================================================================

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ProfileInput = z.infer<typeof profileSchema>
export type PersonaInput = z.infer<typeof personaSchema>
export type ThemesInput = z.infer<typeof themesSchema>
export type ScheduleInput = z.infer<typeof scheduleSchema>
export type VoiceInput = z.infer<typeof voiceSchema>
export type GenerateTopicsInput = z.infer<typeof generateTopicsSchema>
export type GenerateContentInput = z.infer<typeof generateContentSchema>
export type UpdateContentInput = z.infer<typeof updateContentSchema>
export type SchedulePostInput = z.infer<typeof schedulePostSchema>
export type CreatePillarInput = z.infer<typeof createPillarSchema>
export type UpdatePillarInput = z.infer<typeof updatePillarSchema>
export type AdminUserActionInput = z.infer<typeof adminUserActionSchema>

// ============================================================================
// Validation Helper
// ============================================================================

/**
 * Validate request body against a schema
 * Returns parsed data or throws an error with details
 */
export function validateBody<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const errors = result.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`)
    throw new ValidationError(errors.join("; "))
  }
  return result.data
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ValidationError"
  }
}
