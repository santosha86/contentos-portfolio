/**
 * Migration Script: Add User_ID columns to existing sheets
 *
 * This script adds User_ID columns to:
 * - Content_Calendar (column B)
 * - Config_Pillars (column B)
 * - Config_Schedule (column A)
 * - Config_Voice (column A)
 * - Config_Angles (column B)
 *
 * Run with: npx tsx scripts/migrate-user-id-columns.ts
 */

import { config } from "dotenv"
import { google } from "googleapis"
import path from "path"

// Load environment variables from parent .env file
config({ path: path.resolve(process.cwd(), "../.env") })
// Also try .env.local in current directory
config({ path: path.resolve(process.cwd(), ".env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

if (!SPREADSHEET_ID) {
  console.error("Error: GOOGLE_SHEET_ID not found in environment variables")
  console.error("Make sure .env file exists with GOOGLE_SHEET_ID=your_sheet_id")
  process.exit(1)
}

const SHEETS_TO_MIGRATE = [
  {
    name: "Content_Calendar",
    insertColumn: "B",  // Insert User_ID as column B
    newHeaders: ["ID", "User_ID", "Date", "Weekday", "Pillar_ID", "Angle_ID", "Topic", "Hook",
      "Why_This_Works", "LI_Draft", "X_Draft", "X_Content_Type", "Status",
      "Image_Prompt", "CTA", "LI_Typefully_ID", "X_Typefully_ID",
      "LI_URL", "X_URL", "Created_At", "Updated_At"],
    checkColumn: 1,  // Check if column B (index 1) is already "User_ID"
  },
  {
    name: "Config_Pillars",
    insertColumn: "B",  // Insert User_ID as column B
    newHeaders: ["ID", "User_ID", "Name", "Description", "Example_Topics", "Hashtags"],
    checkColumn: 1,
  },
  {
    name: "Config_Schedule",
    insertColumn: "A",  // Insert User_ID as column A
    newHeaders: ["User_ID", "Day", "Pillar_ID", "Angle_ID"],
    checkColumn: 0,
  },
  {
    name: "Config_Voice",
    insertColumn: "A",  // Insert User_ID as column A
    newHeaders: ["User_ID", "Key", "Value"],
    checkColumn: 0,
  },
  {
    name: "Config_Angles",
    insertColumn: "B",  // Insert User_ID as column B
    newHeaders: ["ID", "User_ID", "Name", "Description", "Guidelines"],
    checkColumn: 1,
  },
]

async function migrate() {
  console.log("Starting User_ID column migration...")
  console.log("Spreadsheet ID:", SPREADSHEET_ID)

  // Credentials file is in the parent directory (sm_automation/)
  const credentialsFile = process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  const credentialsPath = path.resolve(process.cwd(), credentialsFile)
  console.log("Credentials path:", credentialsPath)

  // Check if file exists, if not try parent directory
  const fs = await import("fs")
  let finalCredentialsPath = credentialsPath
  if (!fs.existsSync(credentialsPath)) {
    const parentPath = path.resolve(process.cwd(), "..", "credentials.json")
    if (fs.existsSync(parentPath)) {
      finalCredentialsPath = parentPath
      console.log("Using parent directory credentials:", finalCredentialsPath)
    } else {
      console.error("Credentials file not found at:", credentialsPath)
      console.error("Also checked:", parentPath)
      process.exit(1)
    }
  }

  const auth = new google.auth.GoogleAuth({
    keyFile: finalCredentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // Get spreadsheet info
  const spreadsheet = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
  })

  for (const sheetConfig of SHEETS_TO_MIGRATE) {
    console.log(`\nProcessing ${sheetConfig.name}...`)

    // Find sheet ID
    const sheet = spreadsheet.data.sheets?.find(
      (s) => s.properties?.title === sheetConfig.name
    )

    if (!sheet) {
      console.log(`  Sheet not found: ${sheetConfig.name}`)
      continue
    }

    const sheetId = sheet.properties?.sheetId

    // Read current data
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: sheetConfig.name,
    })

    const rows = response.data.values || []

    if (rows.length === 0) {
      console.log(`  Sheet is empty, adding headers...`)
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `${sheetConfig.name}!A1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [sheetConfig.newHeaders] },
      })
      console.log(`  Headers added.`)
      continue
    }

    // Check if already migrated
    const headerRow = rows[0]
    if (headerRow[sheetConfig.checkColumn] === "User_ID") {
      console.log(`  Already migrated (User_ID column exists).`)
      continue
    }

    console.log(`  Current headers: ${headerRow.join(", ")}`)
    console.log(`  Inserting User_ID column...`)

    // Insert column at the specified position
    const insertIndex = sheetConfig.insertColumn === "A" ? 0 : 1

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

    // Update header row with new column name
    const headerCell = insertIndex === 0 ? "A1" : "B1"
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetConfig.name}!${headerCell}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [["User_ID"]] },
    })

    console.log(`  User_ID column added at position ${sheetConfig.insertColumn}.`)
  }

  console.log("\nMigration complete!")
}

migrate().catch(console.error)
