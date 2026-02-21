/**
 * Supabase Database Client
 *
 * This module provides the same interface as sheets.ts but uses Supabase
 * PostgreSQL database instead of Google Sheets.
 *
 * Usage:
 *   import { supabaseDb } from '@/lib/supabase-db'
 *   const content = await supabaseDb.getContentCalendar(userId)
 */

import { supabaseAdmin } from "./supabase"
import type { User, Session, UserProfile, PasswordResetToken } from "./auth"

// Re-export types for convenience
export type {
  ContentItem,
  Pillar,
  Schedule,
  Voice,
  Angle,
  ThemeContext,
  Template,
  Setting,
} from "./sheets"

import type {
  ContentItem,
  Pillar,
  Schedule,
  Voice,
  Angle,
  ThemeContext,
  Template,
  Setting,
} from "./sheets"

class SupabaseDbClient {
  // ==========================================
  // CONTENT CALENDAR
  // ==========================================

  async getContentCalendar(userId?: string): Promise<ContentItem[]> {
    let query = supabaseAdmin
      .from("content_calendar")
      .select("*")
      .order("date", { ascending: true })

    if (userId) {
      query = query.eq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching content calendar:", error)
      return []
    }

    return (data || []).map(this.dbToContentItem)
  }

  async getContentByStatus(status: ContentItem["status"], userId?: string): Promise<ContentItem[]> {
    let query = supabaseAdmin
      .from("content_calendar")
      .select("*")
      .eq("status", status)
      .order("date", { ascending: true })

    if (userId) {
      query = query.eq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching content by status:", error)
      return []
    }

    return (data || []).map(this.dbToContentItem)
  }

  // Platform-aware content calendar query
  async getContentCalendarByPlatform(
    userId: string,
    platform: "linkedin" | "twitter" | "all"
  ): Promise<ContentItem[]> {
    let query = supabaseAdmin
      .from("content_calendar")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: true })

    if (platform !== "all") {
      query = query.eq("platform", platform)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching content by platform:", error)
      return []
    }

    return (data || []).map(this.dbToContentItem)
  }

  async updateContentStatus(id: string, status: ContentItem["status"]): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("content_calendar")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)

    if (error) {
      console.error("Error updating content status:", error)
      return false
    }

    return true
  }

  async updateContent(id: string, updates: Partial<ContentItem>): Promise<boolean> {
    const dbUpdates = this.contentItemToDb(updates)
    dbUpdates.updated_at = new Date().toISOString()

    const { error } = await supabaseAdmin
      .from("content_calendar")
      .update(dbUpdates)
      .eq("id", id)

    if (error) {
      console.error("Error updating content:", error)
      return false
    }

    return true
  }

  async appendContent(items: Partial<ContentItem>[]): Promise<boolean> {
    const dbItems = items.map((item, index) => {
      const mapped = this.contentItemToDb(item)
      // Generate content_id if not provided: date-pillarId-index or timestamp-based
      if (!mapped.content_id) {
        const date = item.date || new Date().toISOString().split('T')[0]
        const pillar = item.pillarId || 'general'
        const timestamp = Date.now()
        mapped.content_id = `${date}-${pillar}-${timestamp}-${index}`
      }
      return {
        ...mapped,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    })

    const { error } = await supabaseAdmin
      .from("content_calendar")
      .insert(dbItems)

    if (error) {
      console.error("Error appending content:", error)
      return false
    }

    return true
  }

  async deleteContent(id: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("content_calendar")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Error deleting content:", error)
      return false
    }

    return true
  }

  private dbToContentItem(row: any): ContentItem & { platform?: string } {
    return {
      id: row.id || row.content_id || "",
      userId: row.user_id || "",
      date: row.date || "",
      weekday: row.weekday || "",
      pillarId: row.pillar_id || "",
      angleId: row.angle_id || "",
      topic: row.topic || "",
      hook: row.hook || "",
      whyThisWorks: row.why_this_works || "",
      liDraft: row.li_draft || "",
      xDraft: row.x_draft || "",
      xContentType: row.x_content_type || "",
      status: row.status || "idea",
      imagePrompt: row.image_prompt || "",
      cta: row.cta || "",
      liTypefullyId: row.li_typefully_id || "",
      xTypefullyId: row.x_typefully_id || "",
      liUrl: row.li_url || "",
      xUrl: row.x_url || "",
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      platform: row.platform || undefined,
    }
  }

  private contentItemToDb(item: Partial<ContentItem>): any {
    const db: any = {}
    if (item.id !== undefined) db.content_id = item.id
    if (item.userId !== undefined) db.user_id = item.userId
    if (item.date !== undefined) db.date = item.date
    if (item.weekday !== undefined) db.weekday = item.weekday
    if (item.pillarId !== undefined) db.pillar_id = item.pillarId
    if (item.angleId !== undefined) db.angle_id = item.angleId
    if (item.topic !== undefined) db.topic = item.topic
    if (item.hook !== undefined) db.hook = item.hook
    if (item.whyThisWorks !== undefined) db.why_this_works = item.whyThisWorks
    if (item.liDraft !== undefined) db.li_draft = item.liDraft
    if (item.xDraft !== undefined) db.x_draft = item.xDraft
    if (item.xContentType !== undefined) db.x_content_type = item.xContentType
    if (item.status !== undefined) db.status = item.status
    if (item.imagePrompt !== undefined) db.image_prompt = item.imagePrompt
    if (item.cta !== undefined) db.cta = item.cta
    if (item.liTypefullyId !== undefined) db.li_typefully_id = item.liTypefullyId
    if (item.xTypefullyId !== undefined) db.x_typefully_id = item.xTypefullyId
    if (item.liUrl !== undefined) db.li_url = item.liUrl
    if (item.xUrl !== undefined) db.x_url = item.xUrl
    return db
  }

  // ==========================================
  // PILLARS
  // ==========================================

  async getPillars(userId?: string): Promise<Pillar[]> {
    let query = supabaseAdmin
      .from("pillars")
      .select("*")
      .order("sort_order", { ascending: true })

    if (userId) {
      query = query.eq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching pillars:", error)
      return []
    }

    return (data || []).map(this.dbToPillar)
  }

  async updatePillar(id: string, updates: Partial<Pillar>): Promise<boolean> {
    const dbUpdates = this.pillarToDb(updates)
    dbUpdates.updated_at = new Date().toISOString()

    const { error } = await supabaseAdmin
      .from("pillars")
      .update(dbUpdates)
      .eq("id", id)

    if (error) {
      console.error("Error updating pillar:", error)
      return false
    }

    return true
  }

  async appendPillar(pillar: Partial<Pillar>): Promise<boolean> {
    const dbPillar = {
      ...this.pillarToDb(pillar),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { error } = await supabaseAdmin
      .from("pillars")
      .insert(dbPillar)

    if (error) {
      console.error("Error appending pillar:", error)
      return false
    }

    return true
  }

  async deletePillar(id: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("pillars")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Error deleting pillar:", error)
      return false
    }

    return true
  }

  private dbToPillar(row: any): Pillar {
    return {
      id: row.id || row.pillar_id || "",
      userId: row.user_id || "",
      name: row.name || "",
      description: row.description || "",
      exampleTopics: row.example_topics || "",
      hashtags: row.hashtags || "",
    }
  }

  private pillarToDb(pillar: Partial<Pillar>): any {
    const db: any = {}
    if (pillar.id !== undefined) db.pillar_id = pillar.id
    if (pillar.userId !== undefined) db.user_id = pillar.userId
    if (pillar.name !== undefined) db.name = pillar.name
    if (pillar.description !== undefined) db.description = pillar.description
    if (pillar.exampleTopics !== undefined) db.example_topics = pillar.exampleTopics
    if (pillar.hashtags !== undefined) db.hashtags = pillar.hashtags
    return db
  }

  // Note: Pillars are ALWAYS shared across platforms
  // Only schedule and voice have platform-specific configurations
  // Use getPillars(userId) for all pillar queries

  // ==========================================
  // SCHEDULE
  // ==========================================

  async getSchedule(userId?: string): Promise<(Schedule & { platform?: string | null })[]> {
    let query = supabaseAdmin
      .from("schedule")
      .select("*")

    if (userId) {
      query = query.eq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching schedule:", error)
      return []
    }

    return (data || []).map((row) => ({
      userId: row.user_id || "",
      day: row.day || "",
      pillarId: row.pillar_id || "",
      angleId: row.angle_id || "",
      platform: row.platform || null,
    }))
  }

  // Platform-aware schedule query
  async getScheduleByPlatform(userId: string, platform: "linkedin" | "twitter" | "all"): Promise<(Schedule & { platform?: string | null })[]> {
    let query = supabaseAdmin
      .from("schedule")
      .select("*")
      .eq("user_id", userId)

    if (platform !== "all") {
      // Get shared schedules (platform is null) AND platform-specific schedules
      query = query.or(`platform.is.null,platform.eq.${platform}`)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching schedule by platform:", error)
      return []
    }

    return (data || []).map((row) => ({
      userId: row.user_id || "",
      day: row.day || "",
      pillarId: row.pillar_id || "",
      angleId: row.angle_id || "",
      platform: row.platform || null,
    }))
  }

  async updateSchedule(schedule: Schedule[], userId: string): Promise<boolean> {
    // Delete existing schedule for user
    const { error: deleteError } = await supabaseAdmin
      .from("schedule")
      .delete()
      .eq("user_id", userId)

    if (deleteError) {
      console.error("Error deleting old schedule:", deleteError)
      return false
    }

    // Insert new schedule
    if (schedule.length > 0) {
      const dbSchedule = schedule.map((s) => ({
        user_id: userId,
        day: s.day,
        pillar_id: s.pillarId,
        angle_id: s.angleId || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: insertError } = await supabaseAdmin
        .from("schedule")
        .insert(dbSchedule)

      if (insertError) {
        console.error("Error inserting schedule:", insertError)
        return false
      }
    }

    return true
  }

  // Platform-aware schedule update
  async updateScheduleByPlatform(
    schedule: (Schedule & { platform?: string | null })[],
    userId: string,
    platform: "linkedin" | "twitter" | null
  ): Promise<boolean> {
    // Delete existing schedule for user and platform
    let deleteQuery = supabaseAdmin
      .from("schedule")
      .delete()
      .eq("user_id", userId)

    if (platform === null) {
      deleteQuery = deleteQuery.is("platform", null)
    } else {
      deleteQuery = deleteQuery.eq("platform", platform)
    }

    const { error: deleteError } = await deleteQuery

    if (deleteError) {
      console.error("Error deleting old schedule:", deleteError)
      return false
    }

    // Insert new schedule
    if (schedule.length > 0) {
      const dbSchedule = schedule.map((s) => ({
        user_id: userId,
        day: s.day,
        pillar_id: s.pillarId,
        angle_id: s.angleId || null,
        platform: platform,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: insertError } = await supabaseAdmin
        .from("schedule")
        .insert(dbSchedule)

      if (insertError) {
        console.error("Error inserting schedule:", insertError)
        return false
      }
    }

    return true
  }

  // ==========================================
  // VOICE
  // ==========================================

  async getVoice(userId?: string): Promise<Record<string, string>> {
    let query = supabaseAdmin
      .from("voice")
      .select("*")

    if (userId) {
      query = query.eq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching voice:", error)
      return {}
    }

    const voice: Record<string, string> = {}
    for (const row of data || []) {
      if (row.key) {
        voice[row.key.toLowerCase()] = row.value || ""
      }
    }

    return voice
  }

  // Platform-aware voice query
  async getVoiceByPlatform(userId: string, platform: "linkedin" | "twitter" | "all"): Promise<Record<string, string>> {
    let query = supabaseAdmin
      .from("voice")
      .select("*")
      .eq("user_id", userId)

    if (platform !== "all") {
      // Get shared voice settings (platform is null) AND platform-specific settings
      query = query.or(`platform.is.null,platform.eq.${platform}`)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching voice by platform:", error)
      return {}
    }

    const voice: Record<string, string> = {}
    // Priority: platform-specific settings override shared settings
    const sharedSettings: Record<string, string> = {}
    const platformSettings: Record<string, string> = {}

    for (const row of data || []) {
      if (row.key) {
        if (row.platform === platform) {
          platformSettings[row.key.toLowerCase()] = row.value || ""
        } else if (!row.platform) {
          sharedSettings[row.key.toLowerCase()] = row.value || ""
        }
      }
    }

    // Merge: platform-specific overrides shared
    return { ...sharedSettings, ...platformSettings }
  }

  async updateVoice(voice: Record<string, string>, userId?: string): Promise<boolean> {
    if (!userId) {
      console.error("userId required for updateVoice")
      return false
    }

    // Delete existing voice settings for user
    const { error: deleteError } = await supabaseAdmin
      .from("voice")
      .delete()
      .eq("user_id", userId)

    if (deleteError) {
      console.error("Error deleting old voice settings:", deleteError)
      return false
    }

    // Insert new voice settings
    const dbVoice = Object.entries(voice).map(([key, value]) => ({
      user_id: userId,
      key,
      value,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    if (dbVoice.length > 0) {
      const { error: insertError } = await supabaseAdmin
        .from("voice")
        .insert(dbVoice)

      if (insertError) {
        console.error("Error inserting voice settings:", insertError)
        return false
      }
    }

    return true
  }

  // Platform-aware voice update
  async updateVoiceByPlatform(
    voice: Record<string, string>,
    userId: string,
    platform: "linkedin" | "twitter" | null
  ): Promise<boolean> {
    // Delete existing voice settings for user and platform
    let deleteQuery = supabaseAdmin
      .from("voice")
      .delete()
      .eq("user_id", userId)

    if (platform === null) {
      deleteQuery = deleteQuery.is("platform", null)
    } else {
      deleteQuery = deleteQuery.eq("platform", platform)
    }

    const { error: deleteError } = await deleteQuery

    if (deleteError) {
      console.error("Error deleting old voice settings:", deleteError)
      return false
    }

    // Insert new voice settings
    const dbVoice = Object.entries(voice).map(([key, value]) => ({
      user_id: userId,
      key,
      value,
      platform: platform,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))

    if (dbVoice.length > 0) {
      const { error: insertError } = await supabaseAdmin
        .from("voice")
        .insert(dbVoice)

      if (insertError) {
        console.error("Error inserting voice settings:", insertError)
        return false
      }
    }

    return true
  }

  // ==========================================
  // ANGLES
  // ==========================================

  async getAngles(userId?: string): Promise<Angle[]> {
    let query = supabaseAdmin
      .from("angles")
      .select("*")

    if (userId) {
      query = query.eq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching angles:", error)
      return []
    }

    return (data || []).map((row) => ({
      id: row.id || row.angle_id || "",
      userId: row.user_id || "",
      name: row.name || "",
      description: row.description || "",
      guidelines: row.guidelines || "",
    }))
  }

  // ==========================================
  // USER MANAGEMENT
  // ==========================================

  async getUserByEmail(email: string): Promise<User | null> {
    const normalizedEmail = email.toLowerCase().trim()

    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("email", normalizedEmail)
      .single()

    if (error || !data) {
      return null
    }

    return this.dbToUser(data)
  }

  async getUserById(userId: string): Promise<User | null> {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", userId)
      .single()

    if (error || !data) {
      return null
    }

    return this.dbToUser(data)
  }

  async createUser(user: User): Promise<boolean> {
    const dbUser = this.userToDb(user)

    const { error } = await supabaseAdmin
      .from("users")
      .insert(dbUser)

    if (error) {
      console.error("Error creating user:", error)
      return false
    }

    return true
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<boolean> {
    const dbUpdates = this.userToDb(updates as User)
    dbUpdates.updated_at = new Date().toISOString()

    const { error } = await supabaseAdmin
      .from("users")
      .update(dbUpdates)
      .eq("id", userId)

    if (error) {
      console.error("Error updating user:", error)
      return false
    }

    return true
  }

  private dbToUser(row: any): User & { platformStrategy?: "same" | "different" } {
    return {
      userId: row.id || "",
      email: row.email || "",
      passwordHash: row.password_hash || "",
      name: row.name || "",
      role: row.role || "user",
      persona: row.persona || null,
      onboardingStep: row.onboarding_step || "pending",
      onboardingCompleted: row.onboarding_completed || false,
      emailVerified: row.email_verified || false,
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
      lastLoginAt: row.last_login_at || null,
      status: row.is_active ? "active" : "inactive",
      platformStrategy: row.platform_strategy || "same",
    }
  }

  private userToDb(user: Partial<User> & { platformStrategy?: "same" | "different" }): any {
    const db: any = {}
    if (user.userId !== undefined) db.id = user.userId
    if (user.email !== undefined) db.email = user.email.toLowerCase().trim()
    if (user.passwordHash !== undefined) db.password_hash = user.passwordHash
    if (user.name !== undefined) db.name = user.name
    if (user.persona !== undefined) db.persona = user.persona
    if (user.onboardingStep !== undefined) db.onboarding_step = user.onboardingStep
    if (user.onboardingCompleted !== undefined) db.onboarding_completed = user.onboardingCompleted
    if (user.emailVerified !== undefined) db.email_verified = user.emailVerified
    if (user.lastLoginAt !== undefined) db.last_login_at = user.lastLoginAt
    if (user.status !== undefined) db.is_active = user.status === "active"
    if (user.platformStrategy !== undefined) db.platform_strategy = user.platformStrategy
    return db
  }

  // Platform strategy methods
  async getUserPlatformStrategy(userId: string): Promise<"same" | "different"> {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("platform_strategy")
      .eq("id", userId)
      .single()

    if (error || !data) {
      return "same" // Default
    }

    return data.platform_strategy || "same"
  }

  async updateUserPlatformStrategy(userId: string, strategy: "same" | "different"): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("users")
      .update({
        platform_strategy: strategy,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (error) {
      // If migration hasn't been applied yet, log warning but don't fail
      if (error.code === 'PGRST204' && error.message.includes('platform_strategy')) {
        console.warn("Platform strategy column not yet migrated, using default 'same'")
        return true // Return success so onboarding continues
      }
      console.error("Error updating platform strategy:", error)
      return false
    }

    return true
  }

  // ==========================================
  // SESSION MANAGEMENT
  // ==========================================

  async createSession(session: Session): Promise<boolean> {
    const dbSession = {
      id: session.sessionId,
      user_id: session.userId,
      token_hash: session.tokenHash,
      device_info: session.deviceInfo || null,
      ip_address: session.ipAddress || null,
      is_valid: session.isValid,
      expires_at: session.expiresAt,
      last_active_at: session.lastActiveAt,
      created_at: session.createdAt,
    }

    const { error } = await supabaseAdmin
      .from("sessions")
      .insert(dbSession)

    if (error) {
      console.error("Error creating session:", error)
      return false
    }

    return true
  }

  async getValidSessions(userId: string): Promise<Session[]> {
    const { data, error } = await supabaseAdmin
      .from("sessions")
      .select("*")
      .eq("user_id", userId)
      .eq("is_valid", true)

    if (error) {
      console.error("Error fetching valid sessions:", error)
      return []
    }

    return (data || []).map(this.dbToSession)
  }

  async getSessionByTokenHash(tokenHash: string): Promise<Session | null> {
    const { data, error } = await supabaseAdmin
      .from("sessions")
      .select("*")
      .eq("token_hash", tokenHash)
      .eq("is_valid", true)
      .single()

    if (error || !data) {
      return null
    }

    return this.dbToSession(data)
  }

  async getAllValidSessions(): Promise<Session[]> {
    const { data, error } = await supabaseAdmin
      .from("sessions")
      .select("*")
      .eq("is_valid", true)

    if (error) {
      console.error("Error fetching all valid sessions:", error)
      return []
    }

    return (data || []).map(this.dbToSession)
  }

  async invalidateSession(sessionId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("sessions")
      .update({ is_valid: false })
      .eq("id", sessionId)

    if (error) {
      console.error("Error invalidating session:", error)
      return false
    }

    return true
  }

  async invalidateAllUserSessions(userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("sessions")
      .update({ is_valid: false })
      .eq("user_id", userId)
      .eq("is_valid", true)

    if (error) {
      console.error("Error invalidating user sessions:", error)
      return false
    }

    return true
  }

  async updateSessionActivity(sessionId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("sessions")
      .update({ last_active_at: new Date().toISOString() })
      .eq("id", sessionId)

    if (error) {
      console.error("Error updating session activity:", error)
      return false
    }

    return true
  }

  private dbToSession(row: any): Session {
    return {
      sessionId: row.id || "",
      userId: row.user_id || "",
      tokenHash: row.token_hash || "",
      deviceInfo: row.device_info || null,
      ipAddress: row.ip_address || null,
      createdAt: row.created_at || "",
      expiresAt: row.expires_at || "",
      lastActiveAt: row.last_active_at || "",
      isValid: row.is_valid || false,
    }
  }

  // ==========================================
  // USER PROFILE MANAGEMENT
  // ==========================================

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const { data, error } = await supabaseAdmin
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .single()

    if (error || !data) {
      return null
    }

    return this.dbToUserProfile(data)
  }

  async createUserProfile(profile: UserProfile): Promise<boolean> {
    const dbProfile = this.userProfileToDb(profile)

    const { error } = await supabaseAdmin
      .from("user_profiles")
      .insert(dbProfile)

    if (error) {
      // If error is about missing columns (migration not applied yet), retry without new columns
      if (error.code === 'PGRST204' && (
        error.message.includes('cv_resume_url') ||
        error.message.includes('detailed_objective')
      )) {
        console.warn("Profile columns not yet migrated, retrying without new fields")
        const { detailed_objective, cv_resume_url, ...legacyProfile } = dbProfile
        const { error: retryError } = await supabaseAdmin
          .from("user_profiles")
          .insert(legacyProfile)

        if (retryError) {
          console.error("Error creating user profile (retry):", retryError)
          return false
        }
        return true
      }

      console.error("Error creating user profile:", error)
      return false
    }

    return true
  }

  async updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<boolean> {
    const dbUpdates = this.userProfileToDb(updates as UserProfile)
    dbUpdates.updated_at = new Date().toISOString()

    const { error } = await supabaseAdmin
      .from("user_profiles")
      .update(dbUpdates)
      .eq("user_id", userId)

    if (error) {
      // If error is about missing columns (migration not applied yet), retry without new columns
      if (error.code === 'PGRST204' && (
        error.message.includes('cv_resume_url') ||
        error.message.includes('detailed_objective')
      )) {
        console.warn("Profile columns not yet migrated, retrying without new fields")
        const { detailed_objective, cv_resume_url, ...legacyUpdates } = dbUpdates
        const { error: retryError } = await supabaseAdmin
          .from("user_profiles")
          .update(legacyUpdates)
          .eq("user_id", userId)

        if (retryError) {
          console.error("Error updating user profile (retry):", retryError)
          return false
        }
        return true
      }

      console.error("Error updating user profile:", error)
      return false
    }

    return true
  }

  private dbToUserProfile(row: any): UserProfile {
    return {
      userId: row.user_id || "",
      profession: row.profession || null,
      industry: row.industry || null,
      experienceYears: row.experience_years || null,
      companyName: row.company_name || null,
      productName: row.product_name || null,
      productDescription: row.product_description || null,
      targetAudience: row.target_audience || null,
      bio: row.bio || null,
      linkedinUrl: row.linkedin_url || null,
      twitterHandle: row.twitter_handle || null,
      websiteUrl: row.website_url || null,
      goals: row.goals || null,
      detailedObjective: row.detailed_objective || null,
      cvResumeUrl: row.cv_resume_url || null,
      platformPrimary: row.platform_primary || "linkedin",
      platformSecondary: row.platform_secondary || null,
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
    }
  }

  private userProfileToDb(profile: Partial<UserProfile>): any {
    const db: any = {}
    if (profile.userId !== undefined) db.user_id = profile.userId
    if (profile.profession !== undefined) db.profession = profile.profession
    if (profile.industry !== undefined) db.industry = profile.industry
    if (profile.experienceYears !== undefined) db.experience_years = profile.experienceYears
    if (profile.companyName !== undefined) db.company_name = profile.companyName
    if (profile.productName !== undefined) db.product_name = profile.productName
    if (profile.productDescription !== undefined) db.product_description = profile.productDescription
    if (profile.targetAudience !== undefined) db.target_audience = profile.targetAudience
    if (profile.bio !== undefined) db.bio = profile.bio
    if (profile.linkedinUrl !== undefined) db.linkedin_url = profile.linkedinUrl
    if (profile.twitterHandle !== undefined) db.twitter_handle = profile.twitterHandle
    if (profile.websiteUrl !== undefined) db.website_url = profile.websiteUrl
    if (profile.goals !== undefined) db.goals = profile.goals
    if (profile.detailedObjective !== undefined) db.detailed_objective = profile.detailedObjective
    if (profile.cvResumeUrl !== undefined) db.cv_resume_url = profile.cvResumeUrl
    if (profile.platformPrimary !== undefined) db.platform_primary = profile.platformPrimary
    if (profile.platformSecondary !== undefined) db.platform_secondary = profile.platformSecondary
    return db
  }

  // ==========================================
  // THEME CONTEXT
  // ==========================================

  async getThemeContexts(userId: string): Promise<ThemeContext[]> {
    const { data, error } = await supabaseAdmin
      .from("theme_context")
      .select("*")
      .eq("user_id", userId)

    if (error) {
      console.error("Error fetching theme contexts:", error)
      return []
    }

    return (data || []).map(this.dbToThemeContext)
  }

  async getThemeContext(userId: string, themeId: string): Promise<ThemeContext | null> {
    const { data, error } = await supabaseAdmin
      .from("theme_context")
      .select("*")
      .eq("user_id", userId)
      .eq("theme_id", themeId)
      .single()

    if (error || !data) {
      return null
    }

    return this.dbToThemeContext(data)
  }

  async saveThemeContext(context: ThemeContext): Promise<boolean> {
    // Upsert based on user_id, theme_id, question
    const { error } = await supabaseAdmin
      .from("theme_context")
      .upsert({
        id: context.id,
        user_id: context.userId,
        theme_id: context.themeId,
        question: context.question,
        answer: context.answer,
        created_at: context.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, {
        onConflict: "user_id,theme_id,question",
      })

    if (error) {
      console.error("Error saving theme context:", error)
      return false
    }

    return true
  }

  async saveThemeContexts(contexts: ThemeContext[]): Promise<boolean> {
    for (const context of contexts) {
      const success = await this.saveThemeContext(context)
      if (!success) return false
    }
    return true
  }

  private dbToThemeContext(row: any): ThemeContext {
    return {
      id: row.id || "",
      userId: row.user_id || "",
      themeId: row.theme_id || "",
      question: row.question || "",
      answer: row.answer || "",
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
    }
  }

  // ==========================================
  // PASSWORD RESET
  // ==========================================

  async createPasswordResetToken(token: PasswordResetToken): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("password_resets")
      .insert({
        user_id: token.userId,
        token_hash: token.tokenHash,
        expires_at: token.expiresAt,
        used: token.used || false,
        created_at: token.createdAt,
      })

    if (error) {
      console.error("Error creating password reset token:", error)
      return false
    }

    return true
  }

  async getPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | null> {
    const { data, error } = await supabaseAdmin
      .from("password_resets")
      .select("*")
      .eq("token_hash", tokenHash)
      .eq("used", false)
      .single()

    if (error || !data) {
      return null
    }

    return {
      userId: data.user_id || "",
      tokenHash: data.token_hash || "",
      expiresAt: data.expires_at || "",
      used: data.used || false,
      createdAt: data.created_at || "",
    }
  }

  async getAllPasswordResetTokens(): Promise<PasswordResetToken[]> {
    const { data, error } = await supabaseAdmin
      .from("password_resets")
      .select("*")

    if (error) {
      console.error("Error fetching password reset tokens:", error)
      return []
    }

    return (data || []).map((row) => ({
      userId: row.user_id || "",
      tokenHash: row.token_hash || "",
      expiresAt: row.expires_at || "",
      used: row.used || false,
      createdAt: row.created_at || "",
    }))
  }

  async markPasswordResetTokenUsed(tokenHash: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("password_resets")
      .update({ used: true })
      .eq("token_hash", tokenHash)

    if (error) {
      console.error("Error marking token as used:", error)
      return false
    }

    return true
  }

  async invalidateUserResetTokens(userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("password_resets")
      .update({ used: true })
      .eq("user_id", userId)
      .eq("used", false)

    if (error) {
      console.error("Error invalidating user reset tokens:", error)
      return false
    }

    return true
  }

  // ==========================================
  // TEMPLATES
  // ==========================================

  async getTemplates(userId?: string): Promise<Template[]> {
    let query = supabaseAdmin
      .from("templates")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })

    const { data, error } = await query

    if (error) {
      console.error("Error fetching templates:", error)
      return []
    }

    const templates = (data || []).map(this.dbToTemplate)

    // Return system templates (user_id null) and user-specific templates
    if (userId) {
      return templates.filter((t) => !t.userId || t.userId === userId)
    }

    return templates.filter((t) => !t.userId)
  }

  async getTemplateById(id: string): Promise<Template | null> {
    const { data, error } = await supabaseAdmin
      .from("templates")
      .select("*")
      .eq("id", id)
      .single()

    if (error || !data) {
      return null
    }

    return this.dbToTemplate(data)
  }

  private dbToTemplate(row: any): Template {
    return {
      id: row.id || row.template_id || "",
      userId: row.user_id || null,
      name: row.name || "",
      category: row.category || "",
      description: row.description || "",
      platforms: row.platforms || [],
      icon: row.icon || "",
      fields: row.fields || [],
      prompt: row.prompt || "",
      isActive: row.is_active || false,
      sortOrder: row.sort_order || 0,
      createdAt: row.created_at || "",
    }
  }

  // ==========================================
  // SETTINGS
  // ==========================================

  async getSettings(userId?: string): Promise<Setting[]> {
    const { data, error } = await supabaseAdmin
      .from("settings")
      .select("*")

    if (error) {
      console.error("Error fetching settings:", error)
      return []
    }

    const settings = (data || []).map(this.dbToSetting)

    // Return global defaults and user-specific settings
    if (userId) {
      return settings.filter((s) => !s.userId || s.userId === userId)
    }

    return settings.filter((s) => !s.userId)
  }

  async getSetting(key: string, userId?: string): Promise<string | null> {
    const settings = await this.getSettings(userId)

    // Prefer user-specific setting, fall back to global default
    const userSetting = settings.find((s) => s.key === key && s.userId === userId)
    if (userSetting) return userSetting.value

    const globalSetting = settings.find((s) => s.key === key && !s.userId)
    return globalSetting?.value || null
  }

  async updateSetting(key: string, value: string, userId?: string): Promise<boolean> {
    const now = new Date().toISOString()

    // Upsert setting
    const { error } = await supabaseAdmin
      .from("settings")
      .upsert({
        user_id: userId || null,
        setting_key: key,
        setting_value: value,
        updated_at: now,
      }, {
        onConflict: "user_id,setting_key",
      })

    if (error) {
      console.error("Error updating setting:", error)
      return false
    }

    return true
  }

  private dbToSetting(row: any): Setting {
    return {
      userId: row.user_id || null,
      key: row.setting_key || "",
      value: row.setting_value || "",
      type: row.setting_type || "string",
      description: row.description || "",
      updatedAt: row.updated_at || "",
    }
  }

  // ==========================================
  // STATS
  // ==========================================

  async getStats(userId?: string): Promise<{
    totalTopics: number
    ideas: number
    selected: number
    drafts: number
    ready: number
    scheduled: number
    published: number
  }> {
    const content = await this.getContentCalendar(userId)
    return {
      totalTopics: content.length,
      ideas: content.filter((c) => c.status === "idea").length,
      selected: content.filter((c) => c.status === "selected").length,
      drafts: content.filter((c) => c.status === "draft").length,
      ready: content.filter((c) => c.status === "ready").length,
      scheduled: content.filter((c) => c.status === "scheduled").length,
      published: content.filter((c) => c.status === "published").length,
    }
  }

  // ==========================================
  // CONNECTION TEST
  // ==========================================

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const { data, error } = await supabaseAdmin
        .from("users")
        .select("count")
        .limit(1)

      if (error) {
        return { success: false, message: `Error: ${error.message}` }
      }

      return { success: true, message: "Connected to Supabase" }
    } catch (err) {
      return { success: false, message: `Connection failed: ${err}` }
    }
  }
}

// Export singleton instance
export const supabaseDb = new SupabaseDbClient()
