/**
 * Quick script to check data in sheets
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

const SHEETS_TO_CHECK = [
  "Config_Users",
  "Config_UserProfiles",
  "Config_Sessions",
  "Config_ThemeContext",
  "Config_PasswordResets",
  "Config_Pillars",
  "Content_Calendar",
]

async function main() {
  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  console.log("📊 Checking data in sheets...\n")

  for (const sheetName of SHEETS_TO_CHECK) {
    try {
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: sheetName,
      })

      const rows = response.data.values || []
      const dataRows = rows.length > 1 ? rows.length - 1 : 0

      console.log(`${sheetName}: ${dataRows} data rows`)

      if (dataRows > 0 && dataRows <= 3) {
        // Show first few rows for small datasets
        console.log(`  Sample: ${JSON.stringify(rows[1]?.slice(0, 4))}`)
      }
    } catch (error: any) {
      console.log(`${sheetName}: ERROR - ${error.message}`)
    }
  }
}

main().catch(console.error)
