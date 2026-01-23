/**
 * Script to check and create missing sheets
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

// Required sheets with their headers
const REQUIRED_SHEETS: Record<string, string[]> = {
  Config_ThemeContext: ["ID", "User_ID", "Theme_ID", "Question", "Answer", "Created_At", "Updated_At"],
  Config_PasswordResets: ["User_ID", "Token_Hash", "Expires_At", "Used", "Created_At"],
  Config_Templates: ["ID", "User_ID", "Name", "Category", "Description", "Platforms", "Icon", "Fields", "Prompt", "Is_Active", "Sort_Order", "Created_At"],
  Config_Settings: ["User_ID", "Setting_Key", "Setting_Value", "Setting_Type", "Description", "Updated_At"],
}

async function main() {
  console.log("🔍 Checking for missing sheets...\n")

  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // Get existing sheets
  const spreadsheet = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
  })

  const existingSheets = spreadsheet.data.sheets?.map(s => s.properties?.title) || []
  console.log("📋 Existing sheets:", existingSheets.join(", "), "\n")

  for (const [sheetName, headers] of Object.entries(REQUIRED_SHEETS)) {
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`📝 Checking: ${sheetName}`)
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    if (existingSheets.includes(sheetName)) {
      // Sheet exists, check headers
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `${sheetName}!1:1`,
      })
      const currentHeaders = response.data.values?.[0] || []
      console.log(`   ✅ Sheet exists`)
      console.log(`   Headers: [${currentHeaders.join(", ")}]`)
    } else {
      // Create the sheet
      console.log(`   ⚠️  Sheet does not exist, creating...`)

      try {
        // Add new sheet
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: SPREADSHEET_ID,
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
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `${sheetName}!A1`,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [headers],
          },
        })

        console.log(`   ✅ Created sheet with headers: [${headers.join(", ")}]`)
      } catch (error) {
        console.error(`   ❌ Error creating sheet:`, error)
      }
    }
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
  console.log("✅ Check complete!")
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n")
}

main().catch(console.error)
