#!/usr/bin/env npx tsx
/**
 * P3-DB-22: Data Migration Script
 * Migrates data from Google Sheets to Supabase PostgreSQL
 *
 * Usage: npx tsx scripts/migrate-to-supabase.ts [--dry-run] [--table=tableName]
 *
 * Options:
 *   --dry-run    Preview what would be migrated without making changes
 *   --table=X    Only migrate specific table (users, profiles, pillars, content, etc.)
 */

import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { google } from "googleapis"
import { createClient } from "@supabase/supabase-js"
import * as fs from "fs"
import * as path from "path"
import { v4 as uuidv4 } from "uuid"

// Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Google Sheets setup
const SCOPES = ["https://www.googleapis.com/auth/spreadsheets.readonly"]

async function getGoogleSheetsClient() {
  const credentials = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "..", "credentials.json"), "utf8")
  )
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: SCOPES,
  })
  return google.sheets({ version: "v4", auth })
}

async function readSheet(sheets: any, sheetName: string): Promise<any[]> {
  const sheetId = process.env.GOOGLE_SHEET_ID
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `${sheetName}!A:Z`,
    })
    const rows = response.data.values || []
    if (rows.length < 2) return []

    const headers = rows[0]
    return rows.slice(1).map((row: any[]) => {
      const obj: any = {}
      headers.forEach((header: string, i: number) => {
        obj[header] = row[i] || null
      })
      return obj
    })
  } catch (error: any) {
    if (error.message?.includes("Unable to parse range")) {
      console.log(`  Sheet "${sheetName}" not found, skipping`)
      return []
    }
    throw error
  }
}

// Map old usr_xxx IDs to new UUIDs
const userIdMap = new Map<string, string>()

function getOrCreateUuid(oldId: string | null): string {
  if (!oldId) return uuidv4()
  if (userIdMap.has(oldId)) return userIdMap.get(oldId)!
  const newId = uuidv4()
  userIdMap.set(oldId, newId)
  return newId
}

// Migration functions for each table
// Google Sheets columns: User_ID, Email, Password_Hash, Name, Persona, etc.
async function migrateUsers(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating Users...")
  const data = await readSheet(sheets, "Config_Users")
  console.log(`  Found ${data.length} users in Google Sheets`)

  // Filter out rows with no email (invalid)
  const validData = data.filter(row => row.Email)
  console.log(`  ${validData.length} valid users (with email)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    // Check if user already exists by email
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("email", row.Email)
      .single()

    if (existing) {
      // Map old ID to existing ID
      if (row.User_ID) userIdMap.set(row.User_ID, existing.id)
      console.log(`  ⏭ Skipping ${row.Email} (already exists)`)
      continue
    }

    const newId = getOrCreateUuid(row.User_ID)
    const { error } = await supabase.from("users").insert({
      id: newId,
      email: row.Email,
      name: row.Name || "User",
      password_hash: row.Password_Hash,
      persona: row.Persona || null,
      onboarding_completed: row.Onboarding_Completed === "TRUE" || row.Onboarding_Completed === true,
      created_at: row.Created_At || new Date().toISOString(),
    })

    if (error) {
      console.log(`  ❌ Error migrating ${row.Email}: ${error.message}`)
    } else {
      console.log(`  ✅ Migrated ${row.Email}`)
      migrated++
    }
  }
  return migrated
}

// Google Sheets columns: User_ID, Profession, Industry, Goals, Target_Audience, Unique_Value, Bio
async function migrateUserProfiles(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating User Profiles...")
  const data = await readSheet(sheets, "Config_UserProfiles")
  console.log(`  Found ${data.length} profiles in Google Sheets`)

  // Filter out rows with no User_ID
  const validData = data.filter(row => row.User_ID)
  console.log(`  ${validData.length} valid profiles (with User_ID)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    const userId = getOrCreateUuid(row.User_ID)

    const { data: existing } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("user_id", userId)
      .single()

    if (existing) {
      console.log(`  ⏭ Skipping profile for ${row.User_ID} (already exists)`)
      continue
    }

    const { error } = await supabase.from("user_profiles").insert({
      user_id: userId,
      profession: row.Profession,
      industry: row.Industry,
      goals: row.Goals,
      target_audience: row.Target_Audience,
      unique_value: row.Unique_Value,
      bio: row.Bio,
      created_at: row.Created_At || new Date().toISOString(),
      updated_at: row.Updated_At || new Date().toISOString(),
    })

    if (error) {
      console.log(`  ❌ Error migrating profile ${row.User_ID}: ${error.message}`)
    } else {
      console.log(`  ✅ Migrated profile for ${row.User_ID}`)
      migrated++
    }
  }
  return migrated
}

// Google Sheets columns: ID, User_ID, Name, Description, Color, Emoji, Enabled
async function migratePillars(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating Pillars...")
  const data = await readSheet(sheets, "Config_Pillars")
  console.log(`  Found ${data.length} pillars in Google Sheets`)

  // Filter out rows with no User_ID
  const validData = data.filter(row => row.User_ID && row.Name)
  console.log(`  ${validData.length} valid pillars (with User_ID and Name)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    const userId = getOrCreateUuid(row.User_ID)

    // Check by userId + name combo
    const { data: existing } = await supabase
      .from("pillars")
      .select("id")
      .eq("user_id", userId)
      .eq("name", row.Name)
      .single()

    if (existing) {
      console.log(`  ⏭ Skipping pillar "${row.Name}" for ${row.User_ID} (already exists)`)
      continue
    }

    const { error } = await supabase.from("pillars").insert({
      id: row.ID || uuidv4(),
      user_id: userId,
      name: row.Name,
      description: row.Description,
      emoji: row.Emoji,
      color: row.Color,
    })

    if (error) {
      console.log(`  ❌ Error migrating pillar "${row.Name}": ${error.message}`)
    } else {
      console.log(`  ✅ Migrated pillar "${row.Name}"`)
      migrated++
    }
  }
  return migrated
}

// Google Sheets columns: ID, User_ID, Date, Weekday, Pillar_ID, Topic, Hook, Status, etc.
async function migrateContent(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating Content Calendar...")
  const data = await readSheet(sheets, "Content_Calendar")
  console.log(`  Found ${data.length} content items in Google Sheets`)

  // Filter out rows with no User_ID
  const validData = data.filter(row => row.User_ID)
  console.log(`  ${validData.length} valid content items (with User_ID)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    const userId = getOrCreateUuid(row.User_ID)
    const contentId = row.ID || `${row.Date}-${row.Pillar_ID || 'general'}-${Date.now()}`

    const { data: existing } = await supabase
      .from("content_calendar")
      .select("id")
      .eq("content_id", contentId)
      .single()

    if (existing) {
      console.log(`  ⏭ Skipping content ${contentId} (already exists)`)
      continue
    }

    const { error } = await supabase.from("content_calendar").insert({
      content_id: contentId,
      user_id: userId,
      date: row.Date,
      day: row.Weekday,
      pillar_id: row.Pillar_ID,
      topic: row.Topic,
      hook: row.Hook,
      angle: row.Angle_ID,
      cta: row.CTA,
      li_draft: row.LI_Draft,
      x_draft: row.X_Draft,
      status: row.Status || "idea",
      typefully_id: row.Typefully_LI_ID || row.Typefully_X_ID,
      created_at: row.Created_At || new Date().toISOString(),
      updated_at: row.Updated_At || new Date().toISOString(),
    })

    if (error) {
      console.log(`  ❌ Error migrating content ${contentId}: ${error.message}`)
    } else {
      console.log(`  ✅ Migrated content ${contentId}`)
      migrated++
    }
  }
  return migrated
}

// Google Sheets columns: User_ID, Day, Pillar_ID, Time, Enabled
async function migrateSchedule(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating Schedule...")
  const data = await readSheet(sheets, "Config_Schedule")
  console.log(`  Found ${data.length} schedule items in Google Sheets`)

  // Filter out rows with no User_ID
  const validData = data.filter(row => row.User_ID)
  console.log(`  ${validData.length} valid schedule items (with User_ID)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    const userId = getOrCreateUuid(row.User_ID)

    const { data: existing } = await supabase
      .from("schedule")
      .select("id")
      .eq("user_id", userId)
      .eq("day", row.Day)
      .single()

    if (existing) {
      console.log(`  ⏭ Skipping schedule for ${row.User_ID}/${row.Day} (already exists)`)
      continue
    }

    const { error } = await supabase.from("schedule").insert({
      user_id: userId,
      day: row.Day,
      pillar_id: row.Pillar_ID,
      time: row.Time,
    })

    if (error) {
      console.log(`  ❌ Error migrating schedule: ${error.message}`)
    } else {
      console.log(`  ✅ Migrated schedule ${row.Day}`)
      migrated++
    }
  }
  return migrated
}

// Google Sheets columns: User_ID, Tone, Style, Vocabulary, Emoji_Usage, Custom_Instructions
async function migrateVoice(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating Voice Settings...")
  const data = await readSheet(sheets, "Config_Voice")
  console.log(`  Found ${data.length} voice settings in Google Sheets`)

  // Filter out rows with no User_ID
  const validData = data.filter(row => row.User_ID)
  console.log(`  ${validData.length} valid voice settings (with User_ID)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    const userId = getOrCreateUuid(row.User_ID)

    const { data: existing } = await supabase
      .from("voice")
      .select("id")
      .eq("user_id", userId)
      .single()

    if (existing) {
      console.log(`  ⏭ Skipping voice for ${row.User_ID} (already exists)`)
      continue
    }

    const { error } = await supabase.from("voice").insert({
      user_id: userId,
      tone: row.Tone,
      style: row.Style,
      vocabulary: row.Vocabulary,
      emoji_usage: row.Emoji_Usage,
      custom_instructions: row.Custom_Instructions,
    })

    if (error) {
      console.log(`  ❌ Error migrating voice: ${error.message}`)
    } else {
      console.log(`  ✅ Migrated voice for ${row.User_ID}`)
      migrated++
    }
  }
  return migrated
}

async function migrateThemeContext(sheets: any, dryRun: boolean): Promise<number> {
  console.log("\n📦 Migrating Theme Context...")
  const data = await readSheet(sheets, "Config_ThemeContext")
  console.log(`  Found ${data.length} theme contexts in Google Sheets`)

  // Filter out rows with no User_ID
  const validData = data.filter(row => row.User_ID)
  console.log(`  ${validData.length} valid theme contexts (with User_ID)`)

  if (dryRun || validData.length === 0) return validData.length

  let migrated = 0
  for (const row of validData) {
    const userId = getOrCreateUuid(row.User_ID)

    const { data: existing } = await supabase
      .from("theme_context")
      .select("id")
      .eq("user_id", userId)
      .eq("pillar_id", row.Pillar_ID)
      .single()

    if (existing) {
      console.log(`  ⏭ Skipping theme context (already exists)`)
      continue
    }

    const { error } = await supabase.from("theme_context").insert({
      user_id: userId,
      pillar_id: row.Pillar_ID,
      context: row.Context,
      examples: row.Examples,
      keywords: row.Keywords,
    })

    if (error) {
      console.log(`  ❌ Error migrating theme context: ${error.message}`)
    } else {
      console.log(`  ✅ Migrated theme context`)
      migrated++
    }
  }
  return migrated
}

// Main migration function
async function main() {
  console.log("═══════════════════════════════════════════════════════")
  console.log("       Google Sheets → Supabase Migration Script       ")
  console.log("═══════════════════════════════════════════════════════")

  const args = process.argv.slice(2)
  const dryRun = args.includes("--dry-run")
  const tableArg = args.find(a => a.startsWith("--table="))
  const specificTable = tableArg ? tableArg.split("=")[1] : null

  if (dryRun) {
    console.log("\n🔍 DRY RUN MODE - No changes will be made\n")
  }

  if (specificTable) {
    console.log(`\n🎯 Migrating only: ${specificTable}\n`)
  }

  // Initialize Google Sheets
  console.log("📡 Connecting to Google Sheets...")
  const sheets = await getGoogleSheetsClient()

  console.log("📡 Connecting to Supabase...")
  const { data: testData, error: testError } = await supabase
    .from("users")
    .select("count")
    .limit(1)

  if (testError) {
    console.error("❌ Failed to connect to Supabase:", testError.message)
    process.exit(1)
  }
  console.log("✅ Connected to both databases\n")

  // Run migrations in order (users first for ID mapping)
  const results: { [key: string]: number } = {}

  const tables = [
    { name: "users", fn: migrateUsers },
    { name: "profiles", fn: migrateUserProfiles },
    { name: "pillars", fn: migratePillars },
    { name: "schedule", fn: migrateSchedule },
    { name: "voice", fn: migrateVoice },
    { name: "theme_context", fn: migrateThemeContext },
    { name: "content", fn: migrateContent },
  ]

  for (const table of tables) {
    if (specificTable && table.name !== specificTable) continue
    try {
      results[table.name] = await table.fn(sheets, dryRun)
    } catch (error: any) {
      console.error(`\n❌ Error migrating ${table.name}:`, error.message)
      results[table.name] = -1
    }
  }

  // Summary
  console.log("\n═══════════════════════════════════════════════════════")
  console.log("                    MIGRATION SUMMARY                   ")
  console.log("═══════════════════════════════════════════════════════")

  for (const [table, count] of Object.entries(results)) {
    const status = count === -1 ? "❌ ERROR" : count === 0 ? "⚪ None" : `✅ ${count}`
    console.log(`  ${table.padEnd(15)} ${status}`)
  }

  if (dryRun) {
    console.log("\n💡 Run without --dry-run to perform actual migration")
  } else {
    console.log("\n✨ Migration complete!")
    console.log(`📊 User ID mappings created: ${userIdMap.size}`)
  }
}

main().catch(console.error)
