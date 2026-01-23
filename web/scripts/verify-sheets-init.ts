/**
 * Verify sheets initialization works correctly
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

async function main() {
  console.log("🔍 Testing sheets initialization...\n")

  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // Get all sheets
  const spreadsheet = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
  })

  const existingSheets = spreadsheet.data.sheets?.map(s => s.properties?.title) || []

  console.log("📋 All sheets in spreadsheet:")
  existingSheets.forEach((name, i) => {
    console.log(`   ${i + 1}. ${name}`)
  })

  // Required sheets list from code
  const REQUIRED_SHEETS = [
    "Content_Calendar",
    "Config_Pillars",
    "Config_Schedule",
    "Config_Voice",
    "Config_Angles",
    "Config_Users",
    "Config_Sessions",
    "Config_UserProfiles",
    "Config_ThemeContext",
    "Config_PasswordResets",
    "Config_Templates",
    "Config_Settings",
  ]

  console.log("\n📊 Required sheets status:")
  let allPresent = true
  for (const sheetName of REQUIRED_SHEETS) {
    const exists = existingSheets.includes(sheetName)
    console.log(`   ${exists ? "✅" : "❌"} ${sheetName}`)
    if (!exists) allPresent = false
  }

  if (allPresent) {
    console.log("\n✅ All required sheets are present!")
  } else {
    console.log("\n❌ Some sheets are missing!")
  }

  // Check data counts
  console.log("\n📈 Data counts:")
  for (const sheetName of REQUIRED_SHEETS) {
    if (existingSheets.includes(sheetName)) {
      try {
        const response = await sheets.spreadsheets.values.get({
          spreadsheetId: SPREADSHEET_ID,
          range: sheetName,
        })
        const rows = response.data.values || []
        const dataRows = rows.length > 1 ? rows.length - 1 : 0
        console.log(`   ${sheetName}: ${dataRows} rows`)
      } catch {
        console.log(`   ${sheetName}: ERROR`)
      }
    }
  }
}

main().catch(console.error)
