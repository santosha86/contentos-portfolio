import { google } from "googleapis"
import path from "path"
import type { User, Session, UserProfile, PasswordResetToken } from "./auth"

// Types for our data
export interface ContentItem {
  id: string
  userId?: string  // For multi-tenant support
  date: string
  weekday: string
  pillarId: string
  angleId: string
  topic: string
  hook: string
  whyThisWorks: string
  liDraft: string
  xDraft: string
  xContentType: string
  status: "idea" | "selected" | "draft" | "ready" | "scheduled" | "published"
  imagePrompt: string
  cta: string
  liTypefullyId: string
  xTypefullyId: string
  liUrl: string
  xUrl: string
  createdAt: string
  updatedAt: string
}

export interface Pillar {
  id: string
  userId?: string  // For multi-tenant support
  name: string
  description: string
  exampleTopics: string
  hashtags: string
}

export interface Schedule {
  userId?: string  // For multi-tenant support
  day: string
  pillarId: string
  angleId: string
}

export interface Voice {
  userId?: string  // For multi-tenant support
  key: string
  value: string
}

export interface Angle {
  id: string
  userId?: string  // For multi-tenant support
  name: string
  description: string
  guidelines: string
}

export interface ThemeContext {
  id: string
  userId: string
  themeId: string
  question: string
  answer: string
  createdAt: string
  updatedAt: string
}

export interface Template {
  id: string
  userId: string | null  // null = system template
  name: string
  category: string
  description: string
  platforms: string[]
  icon: string
  fields: { name: string; placeholder: string; type: "input" | "textarea" }[]
  prompt: string
  isActive: boolean
  sortOrder: number
  createdAt: string
}

export interface Setting {
  userId: string | null  // null = global default
  key: string
  value: string
  type: string
  description: string
  updatedAt: string
}

// Sheet names
const SHEETS = {
  CONTENT_CALENDAR: "Content_Calendar",
  CONFIG_PILLARS: "Config_Pillars",
  CONFIG_SCHEDULE: "Config_Schedule",
  CONFIG_VOICE: "Config_Voice",
  CONFIG_ANGLES: "Config_Angles",
  // Phase 2 - Authentication
  CONFIG_USERS: "Config_Users",
  CONFIG_SESSIONS: "Config_Sessions",
  CONFIG_USER_PROFILES: "Config_UserProfiles",
  CONFIG_THEME_CONTEXT: "Config_ThemeContext",
  CONFIG_PASSWORD_RESETS: "Config_PasswordResets",
  CONFIG_TEMPLATES: "Config_Templates",
  CONFIG_SETTINGS: "Config_Settings",
}

// Required sheets with their headers - used for initialization and validation
const REQUIRED_SHEETS: Record<string, string[]> = {
  [SHEETS.CONTENT_CALENDAR]: ["ID", "User_ID", "Date", "Weekday", "Pillar_ID", "Angle_ID", "Topic", "Hook", "Why_This_Works", "LI_Draft", "X_Draft", "X_Content_Type", "Status", "Image_Prompt", "CTA", "LI_Typefully_ID", "X_Typefully_ID", "LI_URL", "X_URL", "Created_At", "Updated_At"],
  [SHEETS.CONFIG_PILLARS]: ["Pillar_ID", "User_ID", "Name", "Description", "Example_Topics", "Hashtags"],
  [SHEETS.CONFIG_SCHEDULE]: ["User_ID", "Weekday", "Pillar_ID", "Angle_ID"],
  [SHEETS.CONFIG_VOICE]: ["User_ID", "Key", "Value"],
  [SHEETS.CONFIG_ANGLES]: ["Angle_ID", "User_ID", "Name", "Description", "Guidelines"],
  [SHEETS.CONFIG_USERS]: ["User_ID", "Email", "Password_Hash", "Name", "Role", "Persona", "Onboarding_Step", "Onboarding_Completed", "Email_Verified", "Created_At", "Updated_At", "Last_Login_At", "Status"],
  [SHEETS.CONFIG_SESSIONS]: ["Session_ID", "User_ID", "Token_Hash", "Device_Info", "IP_Address", "Created_At", "Expires_At", "Last_Active_At", "Is_Valid"],
  [SHEETS.CONFIG_USER_PROFILES]: ["User_ID", "Profession", "Industry", "Experience_Years", "Company_Name", "Product_Name", "Product_Description", "Target_Audience", "Bio", "LinkedIn_URL", "Twitter_Handle", "Website_URL", "Goals", "Platform_Primary", "Platform_Secondary", "Created_At", "Updated_At"],
  [SHEETS.CONFIG_THEME_CONTEXT]: ["ID", "User_ID", "Theme_ID", "Question", "Answer", "Created_At", "Updated_At"],
  [SHEETS.CONFIG_PASSWORD_RESETS]: ["User_ID", "Token_Hash", "Expires_At", "Used", "Created_At"],
  [SHEETS.CONFIG_TEMPLATES]: ["ID", "User_ID", "Name", "Category", "Description", "Platforms", "Icon", "Fields", "Prompt", "Is_Active", "Sort_Order", "Created_At"],
  [SHEETS.CONFIG_SETTINGS]: ["User_ID", "Setting_Key", "Setting_Value", "Setting_Type", "Description", "Updated_At"],
}

// Column mappings for Content_Calendar (with User_ID for multi-tenant support)
// Note: User_ID is column B (index 1), shifting all other columns by 1
const CONTENT_COLUMNS = [
  "ID", "User_ID", "Date", "Weekday", "Pillar_ID", "Angle_ID", "Topic", "Hook",
  "Why_This_Works", "LI_Draft", "X_Draft", "X_Content_Type", "Status",
  "Image_Prompt", "CTA", "LI_Typefully_ID", "X_Typefully_ID",
  "LI_URL", "X_URL", "Created_At", "Updated_At"
]

// Column mappings for Config_Pillars (with User_ID)
const PILLAR_COLUMNS = ["ID", "User_ID", "Name", "Description", "Example_Topics", "Hashtags"]

// Column mappings for Config_Schedule (with User_ID)
const SCHEDULE_COLUMNS = ["User_ID", "Day", "Pillar_ID", "Angle_ID"]

// Column mappings for Config_Voice (with User_ID)
const VOICE_COLUMNS = ["User_ID", "Key", "Value"]

// Column mappings for Config_Angles (with User_ID)
const ANGLE_COLUMNS = ["ID", "User_ID", "Name", "Description", "Guidelines"]

// Column mappings for Config_ThemeContext (context questions/answers from onboarding)
const THEME_CONTEXT_COLUMNS = ["ID", "User_ID", "Theme_ID", "Question", "Answer", "Created_At", "Updated_At"]

class SheetsClient {
  private sheets: any
  private spreadsheetId: string
  private initialized: boolean = false
  private existingSheets: Set<string> = new Set()

  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SHEET_ID || ""
  }

  async connect() {
    try {
      const credentialsPath = path.resolve(
        process.cwd(),
        process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
      )

      const auth = new google.auth.GoogleAuth({
        keyFile: credentialsPath,
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
      })

      this.sheets = google.sheets({ version: "v4", auth })

      // Initialize sheets on first connect
      if (!this.initialized) {
        await this.verifyAndInitializeSheets()
        this.initialized = true
      }

      return true
    } catch (error) {
      console.error("Failed to connect to Google Sheets:", error)
      return false
    }
  }

  /**
   * Verify all required sheets exist and create any missing ones.
   * This ensures the app doesn't silently fail when sheets are missing.
   */
  private async verifyAndInitializeSheets(): Promise<void> {
    try {
      // Get list of existing sheets
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      })

      const existingSheetNames = spreadsheet.data.sheets?.map(
        (s: any) => s.properties?.title
      ) || []

      this.existingSheets = new Set(existingSheetNames)

      console.log(`[Sheets] Found ${existingSheetNames.length} existing sheets`)

      // Check and create missing sheets
      const missingSheets: string[] = []
      for (const [sheetName, headers] of Object.entries(REQUIRED_SHEETS)) {
        if (!this.existingSheets.has(sheetName)) {
          missingSheets.push(sheetName)
          console.log(`[Sheets] Creating missing sheet: ${sheetName}`)

          try {
            // Create the sheet
            await this.sheets.spreadsheets.batchUpdate({
              spreadsheetId: this.spreadsheetId,
              requestBody: {
                requests: [
                  {
                    addSheet: {
                      properties: {
                        title: sheetName,
                      },
                    },
                  },
                ],
              },
            })

            // Add headers
            await this.sheets.spreadsheets.values.update({
              spreadsheetId: this.spreadsheetId,
              range: `${sheetName}!A1`,
              valueInputOption: "USER_ENTERED",
              requestBody: {
                values: [headers],
              },
            })

            this.existingSheets.add(sheetName)
            console.log(`[Sheets] Created sheet: ${sheetName} with ${headers.length} columns`)
          } catch (createError) {
            console.error(`[Sheets] CRITICAL: Failed to create sheet ${sheetName}:`, createError)
            throw new Error(`Failed to create required sheet: ${sheetName}`)
          }
        }
      }

      if (missingSheets.length > 0) {
        console.log(`[Sheets] Created ${missingSheets.length} missing sheets: ${missingSheets.join(", ")}`)
      } else {
        console.log(`[Sheets] All required sheets exist`)
      }
    } catch (error) {
      console.error("[Sheets] CRITICAL: Failed to verify/initialize sheets:", error)
      throw error
    }
  }

  /**
   * Check if a sheet exists (useful for conditional operations)
   */
  sheetExists(sheetName: string): boolean {
    return this.existingSheets.has(sheetName)
  }

  private async readSheet(sheetName: string): Promise<any[][]> {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: sheetName,
      })
      return response.data.values || []
    } catch (error: any) {
      // Check if it's a "sheet not found" error
      if (error?.message?.includes("Unable to parse range") ||
          error?.code === 400) {
        console.error(`[Sheets] CRITICAL: Sheet "${sheetName}" does not exist!`)
        throw new Error(`Required sheet "${sheetName}" does not exist. Run sheet initialization.`)
      }
      console.error(`[Sheets] Error reading ${sheetName}:`, error)
      throw error // Re-throw instead of silently returning empty array
    }
  }

  private rowsToObjects<T>(rows: any[][], headers?: string[]): T[] {
    if (rows.length < 2) return []
    const actualHeaders = headers || rows[0]
    return rows.slice(1).map((row) => {
      const obj: any = {}
      actualHeaders.forEach((header, index) => {
        obj[header] = row[index] || ""
      })
      return obj as T
    })
  }

  // Content Calendar
  // Note: If userId is provided, only returns content for that user
  // If userId is not provided (legacy mode), returns all content
  async getContentCalendar(userId?: string): Promise<ContentItem[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONTENT_CALENDAR)
    if (rows.length < 2) return []

    // Check if sheet has User_ID column (column B)
    const hasUserIdColumn = rows[0]?.[1] === "User_ID"

    let items: ContentItem[]

    if (hasUserIdColumn) {
      // New schema with User_ID column
      items = rows.slice(1).map((row) => ({
        id: row[0] || "",
        userId: row[1] || "",
        date: row[2] || "",
        weekday: row[3] || "",
        pillarId: row[4] || "",
        angleId: row[5] || "",
        topic: row[6] || "",
        hook: row[7] || "",
        whyThisWorks: row[8] || "",
        liDraft: row[9] || "",
        xDraft: row[10] || "",
        xContentType: row[11] || "",
        status: (row[12] || "idea") as ContentItem["status"],
        imagePrompt: row[13] || "",
        cta: row[14] || "",
        liTypefullyId: row[15] || "",
        xTypefullyId: row[16] || "",
        liUrl: row[17] || "",
        xUrl: row[18] || "",
        createdAt: row[19] || "",
        updatedAt: row[20] || "",
      }))
    } else {
      // Legacy schema without User_ID column
      items = rows.slice(1).map((row) => ({
        id: row[0] || "",
        userId: undefined,
        date: row[1] || "",
        weekday: row[2] || "",
        pillarId: row[3] || "",
        angleId: row[4] || "",
        topic: row[5] || "",
        hook: row[6] || "",
        whyThisWorks: row[7] || "",
        liDraft: row[8] || "",
        xDraft: row[9] || "",
        xContentType: row[10] || "",
        status: (row[11] || "idea") as ContentItem["status"],
        imagePrompt: row[12] || "",
        cta: row[13] || "",
        liTypefullyId: row[14] || "",
        xTypefullyId: row[15] || "",
        liUrl: row[16] || "",
        xUrl: row[17] || "",
        createdAt: row[18] || "",
        updatedAt: row[19] || "",
      }))
    }

    // Filter by userId if provided
    if (userId) {
      return items.filter((item) => item.userId === userId || !item.userId)
    }

    return items
  }

  async getContentByStatus(status: ContentItem["status"], userId?: string): Promise<ContentItem[]> {
    const allContent = await this.getContentCalendar(userId)
    return allContent.filter((item) => item.status === status)
  }

  async updateContentStatus(id: string, status: ContentItem["status"]): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONTENT_CALENDAR)
    const rowIndex = rows.findIndex((row) => row[0] === id)

    if (rowIndex === -1) return false

    // Check if sheet has User_ID column
    const hasUserIdColumn = rows[0]?.[1] === "User_ID"
    // Status column: M (13) with User_ID, L (12) without
    const statusColumn = hasUserIdColumn ? "M" : "L"

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEETS.CONTENT_CALENDAR}!${statusColumn}${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [[status]] },
      })
      return true
    } catch (error) {
      console.error("Error updating status:", error)
      return false
    }
  }

  async updateContent(id: string, updates: Partial<ContentItem>): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONTENT_CALENDAR)
    const rowIndex = rows.findIndex((row) => row[0] === id)

    if (rowIndex === -1) return false

    const currentRow = rows[rowIndex]
    const hasUserIdColumn = rows[0]?.[1] === "User_ID"

    let updatedRow: any[]
    let range: string

    if (hasUserIdColumn) {
      // New schema with User_ID column
      updatedRow = [
        updates.id ?? currentRow[0],
        updates.userId ?? currentRow[1],  // User_ID
        updates.date ?? currentRow[2],
        updates.weekday ?? currentRow[3],
        updates.pillarId ?? currentRow[4],
        updates.angleId ?? currentRow[5],
        updates.topic ?? currentRow[6],
        updates.hook ?? currentRow[7],
        updates.whyThisWorks ?? currentRow[8],
        updates.liDraft ?? currentRow[9],
        updates.xDraft ?? currentRow[10],
        updates.xContentType ?? currentRow[11],
        updates.status ?? currentRow[12],
        updates.imagePrompt ?? currentRow[13],
        updates.cta ?? currentRow[14],
        updates.liTypefullyId ?? currentRow[15],
        updates.xTypefullyId ?? currentRow[16],
        updates.liUrl ?? currentRow[17],
        updates.xUrl ?? currentRow[18],
        currentRow[19],
        new Date().toISOString(),
      ]
      range = `${SHEETS.CONTENT_CALENDAR}!A${rowIndex + 1}:U${rowIndex + 1}`
    } else {
      // Legacy schema without User_ID column
      updatedRow = [
        updates.id ?? currentRow[0],
        updates.date ?? currentRow[1],
        updates.weekday ?? currentRow[2],
        updates.pillarId ?? currentRow[3],
        updates.angleId ?? currentRow[4],
        updates.topic ?? currentRow[5],
        updates.hook ?? currentRow[6],
        updates.whyThisWorks ?? currentRow[7],
        updates.liDraft ?? currentRow[8],
        updates.xDraft ?? currentRow[9],
        updates.xContentType ?? currentRow[10],
        updates.status ?? currentRow[11],
        updates.imagePrompt ?? currentRow[12],
        updates.cta ?? currentRow[13],
        updates.liTypefullyId ?? currentRow[14],
        updates.xTypefullyId ?? currentRow[15],
        updates.liUrl ?? currentRow[16],
        updates.xUrl ?? currentRow[17],
        currentRow[18],
        new Date().toISOString(),
      ]
      range = `${SHEETS.CONTENT_CALENDAR}!A${rowIndex + 1}:T${rowIndex + 1}`
    }

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [updatedRow] },
      })
      return true
    } catch (error) {
      console.error("Error updating content:", error)
      return false
    }
  }

  async appendContent(items: Partial<ContentItem>[]): Promise<boolean> {
    await this.connect()

    // Check if sheet has User_ID column
    const existingRows = await this.readSheet(SHEETS.CONTENT_CALENDAR)
    const hasUserIdColumn = existingRows[0]?.[1] === "User_ID"

    let rows: any[][]

    if (hasUserIdColumn) {
      // New schema with User_ID column
      rows = items.map((item) => [
        item.id || "",
        item.userId || "",  // User_ID
        item.date || "",
        item.weekday || "",
        item.pillarId || "",
        item.angleId || "",
        item.topic || "",
        item.hook || "",
        item.whyThisWorks || "",
        item.liDraft || "",
        item.xDraft || "",
        item.xContentType || "",
        item.status || "idea",
        item.imagePrompt || "",
        item.cta || "",
        item.liTypefullyId || "",
        item.xTypefullyId || "",
        item.liUrl || "",
        item.xUrl || "",
        new Date().toISOString(),
        new Date().toISOString(),
      ])
    } else {
      // Legacy schema without User_ID column
      rows = items.map((item) => [
        item.id || "",
        item.date || "",
        item.weekday || "",
        item.pillarId || "",
        item.angleId || "",
        item.topic || "",
        item.hook || "",
        item.whyThisWorks || "",
        item.liDraft || "",
        item.xDraft || "",
        item.xContentType || "",
        item.status || "idea",
        item.imagePrompt || "",
        item.cta || "",
        item.liTypefullyId || "",
        item.xTypefullyId || "",
        item.liUrl || "",
        item.xUrl || "",
        new Date().toISOString(),
        new Date().toISOString(),
      ])
    }

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: SHEETS.CONTENT_CALENDAR,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: rows },
      })
      return true
    } catch (error) {
      console.error("Error appending content:", error)
      return false
    }
  }

  async deleteContent(id: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONTENT_CALENDAR)
    const rowIndex = rows.findIndex((row) => row[0] === id)

    if (rowIndex === -1) {
      console.error("Content not found:", id)
      return false
    }

    try {
      // Get spreadsheet info to find sheet ID
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      })

      const sheet = spreadsheet.data.sheets?.find(
        (s: any) => s.properties?.title === SHEETS.CONTENT_CALENDAR
      )

      const sheetId = sheet?.properties?.sheetId
      if (sheetId === undefined || sheetId === null) {
        console.error("Sheet not found:", SHEETS.CONTENT_CALENDAR)
        return false
      }

      // Delete the row (rowIndex is 0-based but includes header, so use as-is)
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId: sheetId,
                  dimension: "ROWS",
                  startIndex: rowIndex,
                  endIndex: rowIndex + 1,
                },
              },
            },
          ],
        },
      })
      console.log("Deleted content:", id, "at row", rowIndex)
      return true
    } catch (error) {
      console.error("Error deleting content:", error)
      return false
    }
  }

  // Pillars
  async getPillars(userId?: string): Promise<Pillar[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PILLARS)
    if (rows.length < 2) return []

    // Check if sheet has User_ID column (column B)
    const hasUserIdColumn = rows[0]?.[1] === "User_ID"

    let items: Pillar[]

    if (hasUserIdColumn) {
      // New schema with User_ID column
      items = rows.slice(1).map((row) => ({
        id: row[0] || "",
        userId: row[1] || "",
        name: row[2] || "",
        description: row[3] || "",
        exampleTopics: row[4] || "",
        hashtags: row[5] || "",
      }))
    } else {
      // Legacy schema without User_ID column
      items = rows.slice(1).map((row) => ({
        id: row[0] || "",
        userId: undefined,
        name: row[1] || "",
        description: row[2] || "",
        exampleTopics: row[3] || "",
        hashtags: row[4] || "",
      }))
    }

    // Filter by userId if provided
    if (userId) {
      return items.filter((item) => item.userId === userId || !item.userId)
    }

    return items
  }

  async updatePillar(id: string, updates: Partial<Pillar>): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PILLARS)
    const rowIndex = rows.findIndex((row) => row[0] === id)

    if (rowIndex === -1) return false

    const currentRow = rows[rowIndex]
    const hasUserIdColumn = rows[0]?.[1] === "User_ID"

    let updatedRow: any[]
    let range: string

    if (hasUserIdColumn) {
      updatedRow = [
        updates.id ?? currentRow[0],
        updates.userId ?? currentRow[1],
        updates.name ?? currentRow[2],
        updates.description ?? currentRow[3],
        updates.exampleTopics ?? currentRow[4],
        updates.hashtags ?? currentRow[5],
      ]
      range = `${SHEETS.CONFIG_PILLARS}!A${rowIndex + 1}:F${rowIndex + 1}`
    } else {
      updatedRow = [
        updates.id ?? currentRow[0],
        updates.name ?? currentRow[1],
        updates.description ?? currentRow[2],
        updates.exampleTopics ?? currentRow[3],
        updates.hashtags ?? currentRow[4],
      ]
      range = `${SHEETS.CONFIG_PILLARS}!A${rowIndex + 1}:E${rowIndex + 1}`
    }

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [updatedRow] },
      })
      return true
    } catch (error) {
      console.error("Error updating pillar:", error)
      return false
    }
  }

  async appendPillar(pillar: Partial<Pillar>): Promise<boolean> {
    await this.connect()

    // Check if sheet has User_ID column
    const existingRows = await this.readSheet(SHEETS.CONFIG_PILLARS)
    const hasUserIdColumn = existingRows[0]?.[1] === "User_ID"

    let row: any[]

    if (hasUserIdColumn) {
      row = [
        pillar.id || "",
        pillar.userId || "",
        pillar.name || "",
        pillar.description || "",
        pillar.exampleTopics || "",
        pillar.hashtags || "",
      ]
    } else {
      row = [
        pillar.id || "",
        pillar.name || "",
        pillar.description || "",
        pillar.exampleTopics || "",
        pillar.hashtags || "",
      ]
    }

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: SHEETS.CONFIG_PILLARS,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [row] },
      })
      return true
    } catch (error) {
      console.error("Error appending pillar:", error)
      return false
    }
  }

  async deletePillar(id: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PILLARS)
    const rowIndex = rows.findIndex((row) => row[0] === id)

    if (rowIndex === -1) {
      console.error("Pillar not found:", id)
      return false
    }

    try {
      // Get spreadsheet info to find sheet ID
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId,
      })

      const sheet = spreadsheet.data.sheets?.find(
        (s: any) => s.properties?.title === SHEETS.CONFIG_PILLARS
      )

      const sheetId = sheet?.properties?.sheetId
      if (sheetId === undefined) {
        console.error("Sheet ID not found for", SHEETS.CONFIG_PILLARS)
        return false
      }

      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId: sheetId,
                  dimension: "ROWS",
                  startIndex: rowIndex,
                  endIndex: rowIndex + 1,
                },
              },
            },
          ],
        },
      })
      console.log("Deleted pillar:", id, "at row", rowIndex)
      return true
    } catch (error) {
      console.error("Error deleting pillar:", error)
      return false
    }
  }

  // Schedule
  async getSchedule(userId?: string): Promise<Schedule[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SCHEDULE)
    if (rows.length < 2) return []

    // Check if sheet has User_ID column (column A)
    const hasUserIdColumn = rows[0]?.[0] === "User_ID"

    let items: Schedule[]

    if (hasUserIdColumn) {
      // New schema with User_ID column
      items = rows.slice(1).map((row) => ({
        userId: row[0] || "",
        day: row[1] || "",
        pillarId: row[2] || "",
        angleId: row[3] || "",
      }))
    } else {
      // Legacy schema without User_ID column
      items = rows.slice(1).map((row) => ({
        userId: undefined,
        day: row[0] || "",
        pillarId: row[1] || "",
        angleId: row[2] || "",
      }))
    }

    // Filter by userId if provided
    if (userId) {
      return items.filter((item) => item.userId === userId || !item.userId)
    }

    return items
  }

  // Voice
  async getVoice(userId?: string): Promise<Record<string, string>> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_VOICE)
    if (rows.length < 2) return {}

    // Check if sheet has User_ID column (column A)
    const hasUserIdColumn = rows[0]?.[0] === "User_ID"

    const voice: Record<string, string> = {}

    if (hasUserIdColumn) {
      // New schema with User_ID column
      rows.slice(1).forEach((row) => {
        const rowUserId = row[0] || ""
        const key = row[1]
        const value = row[2] || ""
        // Filter by userId if provided
        if (key && (!userId || rowUserId === userId || !rowUserId)) {
          voice[key.toLowerCase()] = value
        }
      })
    } else {
      // Legacy schema without User_ID column
      rows.slice(1).forEach((row) => {
        if (row[0]) {
          voice[row[0].toLowerCase()] = row[1] || ""
        }
      })
    }

    return voice
  }

  async updateVoice(voice: Record<string, string>, userId?: string): Promise<boolean> {
    await this.connect()

    const existingRows = await this.readSheet(SHEETS.CONFIG_VOICE)
    const hasUserIdColumn = existingRows[0]?.[0] === "User_ID"

    let rows: any[][]
    let header: any[]

    if (hasUserIdColumn) {
      header = existingRows[0] || ["User_ID", "Key", "Value"]
      rows = Object.entries(voice).map(([key, value]) => [userId || "", key, value])
    } else {
      header = existingRows[0] || ["Key", "Value"]
      rows = Object.entries(voice).map(([key, value]) => [key, value])
    }

    try {
      const range = hasUserIdColumn
        ? `${SHEETS.CONFIG_VOICE}!A1:C${rows.length + 1}`
        : `${SHEETS.CONFIG_VOICE}!A1:B${rows.length + 1}`

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [header, ...rows] },
      })
      return true
    } catch (error) {
      console.error("Error updating voice:", error)
      return false
    }
  }

  // Angles
  async getAngles(userId?: string): Promise<Angle[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_ANGLES)
    if (rows.length < 2) return []

    // Check if sheet has User_ID column (column B)
    const hasUserIdColumn = rows[0]?.[1] === "User_ID"

    let items: Angle[]

    if (hasUserIdColumn) {
      // New schema with User_ID column
      items = rows.slice(1).map((row) => ({
        id: row[0] || "",
        userId: row[1] || "",
        name: row[2] || "",
        description: row[3] || "",
        guidelines: row[4] || "",
      }))
    } else {
      // Legacy schema without User_ID column
      items = rows.slice(1).map((row) => ({
        id: row[0] || "",
        userId: undefined,
        name: row[1] || "",
        description: row[2] || "",
        guidelines: row[3] || "",
      }))
    }

    // Filter by userId if provided
    if (userId) {
      return items.filter((item) => item.userId === userId || !item.userId)
    }

    return items
  }

  // ==========================================
  // USER MANAGEMENT (Phase 2)
  // ==========================================

  async getUserByEmail(email: string): Promise<User | null> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_USERS)
    if (rows.length < 2) return null

    const normalizedEmail = email.toLowerCase().trim()
    const userRow = rows.slice(1).find((row) => row[1]?.toLowerCase() === normalizedEmail)
    if (!userRow) return null

    return this.rowToUser(userRow)
  }

  async getUserById(userId: string): Promise<User | null> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_USERS)
    if (rows.length < 2) return null

    const userRow = rows.slice(1).find((row) => row[0] === userId)
    if (!userRow) return null

    return this.rowToUser(userRow)
  }

  private rowToUser(row: any[]): User {
    return {
      userId: row[0] || "",
      email: row[1] || "",
      passwordHash: row[2] || "",
      name: row[3] || "",
      role: (row[4] || "user") as User["role"],
      persona: row[5] || null,
      onboardingStep: row[6] || "pending",
      onboardingCompleted: row[7] === "TRUE" || row[7] === true,
      emailVerified: row[8] === "TRUE" || row[8] === true,
      createdAt: row[9] || "",
      updatedAt: row[10] || "",
      lastLoginAt: row[11] || null,
      status: (row[12] || "active") as User["status"],
    }
  }

  private userToRow(user: User): any[] {
    return [
      user.userId,
      user.email,
      user.passwordHash,
      user.name,
      user.role || "user",
      user.persona || "",
      user.onboardingStep,
      user.onboardingCompleted ? "TRUE" : "FALSE",
      user.emailVerified ? "TRUE" : "FALSE",
      user.createdAt,
      user.updatedAt,
      user.lastLoginAt || "",
      user.status,
    ]
  }

  async createUser(user: User): Promise<boolean> {
    await this.connect()

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: SHEETS.CONFIG_USERS,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [this.userToRow(user)] },
      })
      return true
    } catch (error) {
      console.error("Error creating user:", error)
      return false
    }
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_USERS)
    const rowIndex = rows.findIndex((row) => row[0] === userId)

    if (rowIndex === -1) return false

    const currentUser = this.rowToUser(rows[rowIndex])
    const updatedUser: User = {
      ...currentUser,
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEETS.CONFIG_USERS}!A${rowIndex + 1}:M${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [this.userToRow(updatedUser)] },
      })
      return true
    } catch (error) {
      console.error("Error updating user:", error)
      return false
    }
  }

  // ==========================================
  // SESSION MANAGEMENT (Phase 2)
  // ==========================================

  async createSession(session: Session): Promise<boolean> {
    await this.connect()

    const row = [
      session.sessionId,
      session.userId,
      session.tokenHash,
      session.deviceInfo || "",
      session.ipAddress || "",
      session.createdAt,
      session.expiresAt,
      session.lastActiveAt,
      session.isValid ? "TRUE" : "FALSE",
    ]

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: SHEETS.CONFIG_SESSIONS,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [row] },
      })
      return true
    } catch (error) {
      console.error("Error creating session:", error)
      return false
    }
  }

  async getValidSessions(userId: string): Promise<Session[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SESSIONS)
    if (rows.length < 2) return []

    return rows
      .slice(1)
      .filter((row) => row[1] === userId && row[8] === "TRUE")
      .map((row) => this.rowToSession(row))
  }

  private rowToSession(row: any[]): Session {
    return {
      sessionId: row[0] || "",
      userId: row[1] || "",
      tokenHash: row[2] || "",
      deviceInfo: row[3] || null,
      ipAddress: row[4] || null,
      createdAt: row[5] || "",
      expiresAt: row[6] || "",
      lastActiveAt: row[7] || "",
      isValid: row[8] === "TRUE" || row[8] === true,
    }
  }

  async getSessionByTokenHash(tokenHash: string): Promise<Session | null> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SESSIONS)
    if (rows.length < 2) return null

    const sessionRow = rows.slice(1).find((row) => row[2] === tokenHash && row[8] === "TRUE")
    if (!sessionRow) return null

    return this.rowToSession(sessionRow)
  }

  async getAllValidSessions(): Promise<Session[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SESSIONS)
    if (rows.length < 2) return []

    return rows
      .slice(1)
      .filter((row) => row[8] === "TRUE")
      .map((row) => this.rowToSession(row))
  }

  async invalidateSession(sessionId: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SESSIONS)
    const rowIndex = rows.findIndex((row) => row[0] === sessionId)

    if (rowIndex === -1) return false

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEETS.CONFIG_SESSIONS}!I${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [["FALSE"]] },
      })
      return true
    } catch (error) {
      console.error("Error invalidating session:", error)
      return false
    }
  }

  async invalidateAllUserSessions(userId: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SESSIONS)

    const userSessionIndices = rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => row[1] === userId && row[8] === "TRUE")
      .map(({ index }) => index)

    if (userSessionIndices.length === 0) return true

    try {
      // Update each session's isValid to FALSE
      for (const rowIndex of userSessionIndices) {
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEETS.CONFIG_SESSIONS}!I${rowIndex + 1}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [["FALSE"]] },
        })
      }
      return true
    } catch (error) {
      console.error("Error invalidating user sessions:", error)
      return false
    }
  }

  async updateSessionActivity(sessionId: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SESSIONS)
    const rowIndex = rows.findIndex((row) => row[0] === sessionId)

    if (rowIndex === -1) return false

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEETS.CONFIG_SESSIONS}!H${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [[new Date().toISOString()]] },
      })
      return true
    } catch (error) {
      console.error("Error updating session activity:", error)
      return false
    }
  }

  // ==========================================
  // USER PROFILE MANAGEMENT (Phase 2)
  // ==========================================

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_USER_PROFILES)
    if (rows.length < 2) return null

    const profileRow = rows.slice(1).find((row) => row[0] === userId)
    if (!profileRow) return null

    return this.rowToProfile(profileRow)
  }

  private rowToProfile(row: any[]): UserProfile {
    return {
      userId: row[0] || "",
      profession: row[1] || null,
      industry: row[2] || null,
      experienceYears: row[3] ? parseInt(row[3], 10) : null,
      companyName: row[4] || null,
      productName: row[5] || null,
      productDescription: row[6] || null,
      targetAudience: row[7] || null,
      bio: row[8] || null,
      linkedinUrl: row[9] || null,
      twitterHandle: row[10] || null,
      websiteUrl: row[11] || null,
      goals: row[12] || null,
      detailedObjective: row[13] || null,
      cvResumeUrl: row[14] || null,
      platformPrimary: row[15] || "linkedin",
      platformSecondary: row[16] || null,
      createdAt: row[17] || "",
      updatedAt: row[18] || "",
    }
  }

  private profileToRow(profile: UserProfile): any[] {
    return [
      profile.userId,
      profile.profession || "",
      profile.industry || "",
      profile.experienceYears?.toString() || "",
      profile.companyName || "",
      profile.productName || "",
      profile.productDescription || "",
      profile.targetAudience || "",
      profile.bio || "",
      profile.linkedinUrl || "",
      profile.twitterHandle || "",
      profile.websiteUrl || "",
      profile.goals || "",
      profile.detailedObjective || "",
      profile.cvResumeUrl || "",
      profile.platformPrimary,
      profile.platformSecondary || "",
      profile.createdAt,
      profile.updatedAt,
    ]
  }

  async createUserProfile(profile: UserProfile): Promise<boolean> {
    await this.connect()

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: SHEETS.CONFIG_USER_PROFILES,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [this.profileToRow(profile)] },
      })
      return true
    } catch (error) {
      console.error("Error creating user profile:", error)
      return false
    }
  }

  async updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_USER_PROFILES)
    const rowIndex = rows.findIndex((row) => row[0] === userId)

    if (rowIndex === -1) return false

    const currentProfile = this.rowToProfile(rows[rowIndex])
    const updatedProfile: UserProfile = {
      ...currentProfile,
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEETS.CONFIG_USER_PROFILES}!A${rowIndex + 1}:Q${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [this.profileToRow(updatedProfile)] },
      })
      return true
    } catch (error) {
      console.error("Error updating user profile:", error)
      return false
    }
  }

  // Stats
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

  // Theme Context methods (for storing onboarding context answers)
  async getThemeContexts(userId: string): Promise<ThemeContext[]> {
    try {
      const rows = await this.readSheet(SHEETS.CONFIG_THEME_CONTEXT)
      if (!rows || rows.length <= 1) return []

      return rows
        .slice(1)
        .filter((row) => row[1] === userId)
        .map((row) => this.rowToThemeContext(row))
    } catch (error) {
      console.error("Error reading theme contexts:", error)
      return []
    }
  }

  async getThemeContext(userId: string, themeId: string): Promise<ThemeContext | null> {
    const contexts = await this.getThemeContexts(userId)
    return contexts.find((c) => c.themeId === themeId) || null
  }

  async saveThemeContext(context: ThemeContext): Promise<boolean> {
    await this.connect()

    try {
      // Check if context already exists
      const rows = await this.readSheet(SHEETS.CONFIG_THEME_CONTEXT)
      const existingIndex = rows.findIndex(
        (row) => row[1] === context.userId && row[2] === context.themeId && row[3] === context.question
      )

      if (existingIndex > 0) {
        // Update existing
        const updatedContext = { ...context, updatedAt: new Date().toISOString() }
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEETS.CONFIG_THEME_CONTEXT}!A${existingIndex + 1}:G${existingIndex + 1}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [this.themeContextToRow(updatedContext)] },
        })
      } else {
        // Create new
        await this.sheets.spreadsheets.values.append({
          spreadsheetId: this.spreadsheetId,
          range: SHEETS.CONFIG_THEME_CONTEXT,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [this.themeContextToRow(context)] },
        })
      }
      return true
    } catch (error) {
      console.error("Error saving theme context:", error)
      return false
    }
  }

  async saveThemeContexts(contexts: ThemeContext[]): Promise<boolean> {
    for (const context of contexts) {
      const success = await this.saveThemeContext(context)
      if (!success) return false
    }
    return true
  }

  private rowToThemeContext(row: any[]): ThemeContext {
    return {
      id: row[0] || "",
      userId: row[1] || "",
      themeId: row[2] || "",
      question: row[3] || "",
      answer: row[4] || "",
      createdAt: row[5] || "",
      updatedAt: row[6] || "",
    }
  }

  private themeContextToRow(context: ThemeContext): any[] {
    return [
      context.id,
      context.userId,
      context.themeId,
      context.question,
      context.answer,
      context.createdAt,
      context.updatedAt,
    ]
  }

  // ==========================================
  // PASSWORD RESET MANAGEMENT (Phase 2)
  // ==========================================

  async createPasswordResetToken(token: PasswordResetToken): Promise<boolean> {
    await this.connect()

    const row = [
      token.userId,
      token.tokenHash,
      token.expiresAt,
      token.used ? "TRUE" : "FALSE",
      token.createdAt,
    ]

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: SHEETS.CONFIG_PASSWORD_RESETS,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [row] },
      })
      return true
    } catch (error) {
      console.error("Error creating password reset token:", error)
      return false
    }
  }

  async getPasswordResetToken(tokenHash: string): Promise<PasswordResetToken | null> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PASSWORD_RESETS)
    if (rows.length < 2) return null

    // Find token by hash (column B, index 1)
    const tokenRow = rows.slice(1).find((row) => row[1] === tokenHash && row[3] !== "TRUE")
    if (!tokenRow) return null

    return {
      userId: tokenRow[0] || "",
      tokenHash: tokenRow[1] || "",
      expiresAt: tokenRow[2] || "",
      used: tokenRow[3] === "TRUE" || tokenRow[3] === true,
      createdAt: tokenRow[4] || "",
    }
  }

  async getAllPasswordResetTokens(): Promise<PasswordResetToken[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PASSWORD_RESETS)
    if (rows.length < 2) return []

    return rows.slice(1).map((row) => ({
      userId: row[0] || "",
      tokenHash: row[1] || "",
      expiresAt: row[2] || "",
      used: row[3] === "TRUE" || row[3] === true,
      createdAt: row[4] || "",
    }))
  }

  async markPasswordResetTokenUsed(tokenHash: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PASSWORD_RESETS)
    const rowIndex = rows.findIndex((row) => row[1] === tokenHash)

    if (rowIndex === -1) return false

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${SHEETS.CONFIG_PASSWORD_RESETS}!D${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [["TRUE"]] },
      })
      return true
    } catch (error) {
      console.error("Error marking token as used:", error)
      return false
    }
  }

  async invalidateUserResetTokens(userId: string): Promise<boolean> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_PASSWORD_RESETS)

    const userTokenIndices = rows
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => row[0] === userId && row[3] !== "TRUE")
      .map(({ index }) => index)

    if (userTokenIndices.length === 0) return true

    try {
      for (const rowIndex of userTokenIndices) {
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEETS.CONFIG_PASSWORD_RESETS}!D${rowIndex + 1}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [["TRUE"]] },
        })
      }
      return true
    } catch (error) {
      console.error("Error invalidating user reset tokens:", error)
      return false
    }
  }

  // ==========================================
  // TEMPLATES MANAGEMENT (Phase 2)
  // ==========================================

  async getTemplates(userId?: string): Promise<Template[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_TEMPLATES)
    if (rows.length < 2) return []

    // Headers: ID, User_ID, Name, Category, Description, Platforms, Icon, Fields, Prompt, Is_Active, Sort_Order, Created_At
    const templates = rows.slice(1).map((row) => this.rowToTemplate(row))

    // Return system templates (userId empty) and user-specific templates
    if (userId) {
      return templates.filter((t) => !t.userId || t.userId === userId)
    }

    // Return only system templates if no userId provided
    return templates.filter((t) => !t.userId)
  }

  async getTemplateById(id: string): Promise<Template | null> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_TEMPLATES)
    if (rows.length < 2) return null

    const templateRow = rows.slice(1).find((row) => row[0] === id)
    if (!templateRow) return null

    return this.rowToTemplate(templateRow)
  }

  private rowToTemplate(row: any[]): Template {
    return {
      id: row[0] || "",
      userId: row[1] || null,
      name: row[2] || "",
      category: row[3] || "",
      description: row[4] || "",
      platforms: this.parseJson(row[5], []),
      icon: row[6] || "",
      fields: this.parseJson(row[7], []),
      prompt: row[8] || "",
      isActive: row[9] === "TRUE" || row[9] === true,
      sortOrder: parseInt(row[10], 10) || 0,
      createdAt: row[11] || "",
    }
  }

  private parseJson<T>(value: string | undefined, defaultValue: T): T {
    if (!value) return defaultValue
    try {
      return JSON.parse(value)
    } catch {
      return defaultValue
    }
  }

  // ==========================================
  // SETTINGS MANAGEMENT (Phase 2)
  // ==========================================

  async getSettings(userId?: string): Promise<Setting[]> {
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SETTINGS)
    if (rows.length < 2) return []

    // Headers: User_ID, Setting_Key, Setting_Value, Setting_Type, Description, Updated_At
    const settings = rows.slice(1).map((row) => this.rowToSetting(row))

    // Return global defaults and user-specific settings
    if (userId) {
      return settings.filter((s) => !s.userId || s.userId === userId)
    }

    // Return only global defaults if no userId provided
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
    await this.connect()
    const rows = await this.readSheet(SHEETS.CONFIG_SETTINGS)

    // Find existing setting for this user/key combination
    const rowIndex = rows.findIndex((row, index) =>
      index > 0 && row[1] === key && (userId ? row[0] === userId : !row[0])
    )

    const now = new Date().toISOString()

    if (rowIndex > 0) {
      // Update existing
      try {
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${SHEETS.CONFIG_SETTINGS}!C${rowIndex + 1}:F${rowIndex + 1}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [[value, rows[rowIndex][3] || "string", rows[rowIndex][4] || "", now]] },
        })
        return true
      } catch (error) {
        console.error("Error updating setting:", error)
        return false
      }
    } else {
      // Create new user-specific setting
      try {
        await this.sheets.spreadsheets.values.append({
          spreadsheetId: this.spreadsheetId,
          range: SHEETS.CONFIG_SETTINGS,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [[userId || "", key, value, "string", "", now]] },
        })
        return true
      } catch (error) {
        console.error("Error creating setting:", error)
        return false
      }
    }
  }

  private rowToSetting(row: any[]): Setting {
    return {
      userId: row[0] || null,
      key: row[1] || "",
      value: row[2] || "",
      type: row[3] || "string",
      description: row[4] || "",
      updatedAt: row[5] || "",
    }
  }
}

export const sheetsClient = new SheetsClient()
