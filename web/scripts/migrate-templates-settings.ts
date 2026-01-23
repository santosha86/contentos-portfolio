/**
 * Migration Script: Populate Config_Templates and Config_Settings sheets
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

// Templates from app/(dashboard)/templates/page.tsx
const TEMPLATES = [
  {
    id: "launch",
    name: "Launch Announcement",
    description: "Announce your product launch with impact",
    icon: "Rocket",
    category: "Build in Public",
    platforms: ["LinkedIn", "Twitter"],
    prompt: "Write a launch announcement post for a product called '{productName}'. Key features: {features}. Target audience: {audience}. The tone should be exciting but authentic.",
    fields: [
      { name: "productName", placeholder: "Your product name", type: "input" },
      { name: "features", placeholder: "Key features (e.g., AI-powered, saves 2 hours/day)", type: "textarea" },
      { name: "audience", placeholder: "Who is this for? (e.g., indie hackers, marketers)", type: "input" },
    ],
  },
  {
    id: "milestone",
    name: "Milestone Post",
    description: "Celebrate hitting user/revenue milestones",
    icon: "TrendingUp",
    category: "Build in Public",
    platforms: ["LinkedIn", "Twitter"],
    prompt: "Write a milestone celebration post. Milestone achieved: {milestone}. How long it took: {timeline}. Key learnings: {learnings}. Keep it humble but celebratory.",
    fields: [
      { name: "milestone", placeholder: "What milestone? (e.g., 1000 users, $10K MRR)", type: "input" },
      { name: "timeline", placeholder: "How long did it take? (e.g., 6 months)", type: "input" },
      { name: "learnings", placeholder: "Key learnings along the way", type: "textarea" },
    ],
  },
  {
    id: "weekly",
    name: "Weekly Update",
    description: "Share your weekly progress and learnings",
    icon: "RefreshCw",
    category: "Build in Public",
    platforms: ["Twitter"],
    prompt: "Write a weekly build-in-public update. What I shipped: {shipped}. Challenges faced: {challenges}. Next week focus: {nextWeek}. Keep it concise and real.",
    fields: [
      { name: "shipped", placeholder: "What did you ship this week?", type: "textarea" },
      { name: "challenges", placeholder: "What challenges did you face?", type: "textarea" },
      { name: "nextWeek", placeholder: "What's the focus for next week?", type: "input" },
    ],
  },
  {
    id: "failure",
    name: "Failure/Learning",
    description: "Share failures and lessons learned",
    icon: "AlertCircle",
    category: "Build in Public",
    platforms: ["LinkedIn", "Twitter"],
    prompt: "Write a post about a failure and what I learned. What happened: {failure}. What I learned: {lesson}. What I'm doing differently: {change}. Be vulnerable but constructive.",
    fields: [
      { name: "failure", placeholder: "What went wrong?", type: "textarea" },
      { name: "lesson", placeholder: "What did you learn from it?", type: "textarea" },
      { name: "change", placeholder: "What will you do differently?", type: "input" },
    ],
  },
  {
    id: "mrr",
    name: "MRR Update",
    description: "Share revenue milestones transparently",
    icon: "DollarSign",
    category: "Build in Public",
    platforms: ["Twitter"],
    prompt: "Write a transparent MRR update post. Current MRR: {mrr}. Growth from last month: {growth}. Key driver: {driver}. Be transparent and share real numbers.",
    fields: [
      { name: "mrr", placeholder: "Current MRR (e.g., $5,000)", type: "input" },
      { name: "growth", placeholder: "Growth % or $ from last month", type: "input" },
      { name: "driver", placeholder: "What drove this growth?", type: "textarea" },
    ],
  },
  {
    id: "feature",
    name: "Feature Ship",
    description: "Announce new feature releases",
    icon: "Package",
    category: "Build in Public",
    platforms: ["LinkedIn", "Twitter"],
    prompt: "Write a feature announcement post. Feature name: {featureName}. What it does: {whatItDoes}. Why we built it: {why}. Be excited but focus on user value.",
    fields: [
      { name: "featureName", placeholder: "Feature name", type: "input" },
      { name: "whatItDoes", placeholder: "What does this feature do?", type: "textarea" },
      { name: "why", placeholder: "Why did you build it? (user request, pain point)", type: "textarea" },
    ],
  },
]

// Default settings
const DEFAULT_SETTINGS = [
  { key: "claude_model", value: "claude-sonnet-4-20250514", type: "string", description: "Claude model for AI generation" },
  { key: "linkedin_max_tokens", value: "2000", type: "number", description: "Max tokens for LinkedIn posts" },
  { key: "twitter_max_tokens", value: "1000", type: "number", description: "Max tokens for Twitter posts" },
  { key: "topics_per_day", value: "3", type: "number", description: "Topic variants per day" },
  { key: "max_days_ahead", value: "21", type: "number", description: "Max days for topic generation" },
  { key: "default_generation_days", value: "7", type: "number", description: "Default days to generate" },
  { key: "default_post_time", value: "10:00", type: "string", description: "Default posting time" },
  { key: "linkedin_word_min", value: "180", type: "number", description: "Min words for LinkedIn posts" },
  { key: "linkedin_word_max", value: "220", type: "number", description: "Max words for LinkedIn posts" },
  { key: "twitter_thread_tweets", value: "5", type: "number", description: "Default tweets in thread" },
  { key: "session_expiry_days", value: "7", type: "number", description: "Session expiry in days" },
]

async function main() {
  console.log("🚀 Starting templates and settings migration...\n")

  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // ============================================
  // MIGRATE TEMPLATES
  // ============================================
  console.log("📋 Migrating templates...")

  // Check existing templates
  const templatesResponse = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Templates",
  })

  const existingTemplates = templatesResponse.data.values || []
  const existingTemplateCount = existingTemplates.length > 1 ? existingTemplates.length - 1 : 0

  if (existingTemplateCount > 0) {
    console.log(`   Found ${existingTemplateCount} existing templates. Clearing...`)

    // Clear existing data (keep headers)
    await sheets.spreadsheets.values.clear({
      spreadsheetId: SPREADSHEET_ID,
      range: "Config_Templates!A2:L1000",
    })
  }

  // Prepare template rows
  // Headers: ID, User_ID, Name, Category, Description, Platforms, Icon, Fields, Prompt, Is_Active, Sort_Order, Created_At
  const now = new Date().toISOString()
  const templateRows = TEMPLATES.map((t, index) => [
    t.id,
    "", // User_ID empty = system template
    t.name,
    t.category,
    t.description,
    JSON.stringify(t.platforms),
    t.icon,
    JSON.stringify(t.fields),
    t.prompt,
    "TRUE",
    index + 1,
    now,
  ])

  // Insert templates
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Templates!A2",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: templateRows },
  })

  console.log(`   ✅ Migrated ${TEMPLATES.length} templates`)

  // ============================================
  // MIGRATE SETTINGS
  // ============================================
  console.log("\n⚙️  Migrating settings...")

  // Check existing settings
  const settingsResponse = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Settings",
  })

  const existingSettings = settingsResponse.data.values || []
  const existingSettingsCount = existingSettings.length > 1 ? existingSettings.length - 1 : 0

  if (existingSettingsCount > 0) {
    console.log(`   Found ${existingSettingsCount} existing settings. Clearing...`)

    // Clear existing data (keep headers)
    await sheets.spreadsheets.values.clear({
      spreadsheetId: SPREADSHEET_ID,
      range: "Config_Settings!A2:F1000",
    })
  }

  // Prepare settings rows
  // Headers: User_ID, Setting_Key, Setting_Value, Setting_Type, Description, Updated_At
  const settingsRows = DEFAULT_SETTINGS.map(s => [
    "", // User_ID empty = global default
    s.key,
    s.value,
    s.type,
    s.description,
    now,
  ])

  // Insert settings
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Settings!A2",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: settingsRows },
  })

  console.log(`   ✅ Migrated ${DEFAULT_SETTINGS.length} settings`)

  // ============================================
  // VERIFY
  // ============================================
  console.log("\n🔍 Verifying migration...")

  const verifyTemplates = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Templates",
  })
  const templateCount = (verifyTemplates.data.values?.length || 1) - 1
  console.log(`   Config_Templates: ${templateCount} rows`)

  const verifySettings = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Settings",
  })
  const settingsCount = (verifySettings.data.values?.length || 1) - 1
  console.log(`   Config_Settings: ${settingsCount} rows`)

  console.log("\n✅ Migration complete!")
}

main().catch(console.error)
