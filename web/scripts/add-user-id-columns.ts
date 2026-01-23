/**
 * Migration Script: Add User_ID columns to existing Phase 1 sheets
 *
 * This script adds User_ID column headers to:
 * - Content_Calendar (column B)
 * - Config_Pillars (column B)
 * - Config_Schedule (column A)
 * - Config_Voice (column A)
 * - Config_Angles (column B)
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

interface SheetMigration {
  sheetName: string
  userIdPosition: "A" | "B" // Where User_ID should be
  expectedFirstHeader: string // What the current first column header should be
}

const MIGRATIONS: SheetMigration[] = [
  {
    sheetName: "Content_Calendar",
    userIdPosition: "B",
    expectedFirstHeader: "ID",
  },
  {
    sheetName: "Config_Pillars",
    userIdPosition: "B",
    expectedFirstHeader: "ID",
  },
  {
    sheetName: "Config_Schedule",
    userIdPosition: "A",
    expectedFirstHeader: "Day",
  },
  {
    sheetName: "Config_Voice",
    userIdPosition: "A",
    expectedFirstHeader: "Key",
  },
  {
    sheetName: "Config_Angles",
    userIdPosition: "B",
    expectedFirstHeader: "ID",
  },
]

async function main() {
  console.log("🚀 Starting User_ID column migration...\n")

  // Initialize Google Sheets API
  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  console.log(`📁 Using credentials: ${credentialsPath}`)
  console.log(`📊 Spreadsheet ID: ${SPREADSHEET_ID}\n`)

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // Get spreadsheet metadata to find sheet IDs
  const spreadsheet = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
  })

  const sheetList = spreadsheet.data.sheets || []
  console.log("📋 Found sheets:", sheetList.map(s => s.properties?.title).join(", "), "\n")

  for (const migration of MIGRATIONS) {
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`📝 Processing: ${migration.sheetName}`)
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    try {
      // Find sheet ID
      const sheet = sheetList.find(s => s.properties?.title === migration.sheetName)
      if (!sheet) {
        console.log(`   ⚠️  Sheet not found: ${migration.sheetName}`)
        continue
      }

      const sheetId = sheet.properties?.sheetId
      if (sheetId === undefined) {
        console.log(`   ⚠️  Could not get sheet ID for: ${migration.sheetName}`)
        continue
      }

      // Read current headers
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `${migration.sheetName}!1:1`,
      })

      const headers = response.data.values?.[0] || []
      console.log(`   Current headers: [${headers.slice(0, 5).join(", ")}${headers.length > 5 ? ", ..." : ""}]`)

      // Check if User_ID already exists
      if (migration.userIdPosition === "A" && headers[0] === "User_ID") {
        console.log(`   ✅ User_ID column already exists at position A`)
        continue
      }
      if (migration.userIdPosition === "B" && headers[1] === "User_ID") {
        console.log(`   ✅ User_ID column already exists at position B`)
        continue
      }

      // Verify expected structure
      if (migration.userIdPosition === "A" && headers[0] !== migration.expectedFirstHeader) {
        console.log(`   ⚠️  Unexpected first header: "${headers[0]}" (expected "${migration.expectedFirstHeader}")`)
        console.log(`   ⚠️  Skipping to avoid data corruption`)
        continue
      }
      if (migration.userIdPosition === "B" && headers[0] !== migration.expectedFirstHeader) {
        console.log(`   ⚠️  Unexpected first header: "${headers[0]}" (expected "${migration.expectedFirstHeader}")`)
        console.log(`   ⚠️  Skipping to avoid data corruption`)
        continue
      }

      // Insert column
      const insertIndex = migration.userIdPosition === "A" ? 0 : 1
      console.log(`   📌 Inserting User_ID column at position ${migration.userIdPosition} (index ${insertIndex})`)

      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: {
          requests: [
            {
              insertDimension: {
                range: {
                  sheetId: sheetId,
                  dimension: "COLUMNS",
                  startIndex: insertIndex,
                  endIndex: insertIndex + 1,
                },
                inheritFromBefore: false,
              },
            },
          ],
        },
      })

      // Set header value
      const headerCell = `${migration.sheetName}!${migration.userIdPosition}1`
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: headerCell,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [["User_ID"]],
        },
      })

      console.log(`   ✅ Successfully added User_ID column`)

      // Verify the change
      const verifyResponse = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `${migration.sheetName}!1:1`,
      })
      const newHeaders = verifyResponse.data.values?.[0] || []
      console.log(`   New headers: [${newHeaders.slice(0, 5).join(", ")}${newHeaders.length > 5 ? ", ..." : ""}]`)

    } catch (error) {
      console.error(`   ❌ Error processing ${migration.sheetName}:`, error)
    }
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
  console.log("✅ Migration complete!")
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n")
}

main().catch(console.error)
