/**
 * Fix admin onboarding step from "pending" to "profile"
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""
const ADMIN_EMAIL = "santosh.achanta64@gmail.com"

async function main() {
  console.log("\n=== Fixing Admin Onboarding Step ===\n")

  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // Get users
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Users",
  })

  const rows = response.data.values || []
  const rowIndex = rows.findIndex(
    (row) => row[1]?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  )

  if (rowIndex === -1) {
    console.log("Admin user not found!")
    return
  }

  console.log(`Found user at row ${rowIndex + 1}`)
  console.log(`Current onboarding step: ${rows[rowIndex][6]}`)

  // Update onboarding step to "profile" (column G, index 6)
  // Schema: User_ID(0), Email(1), Password_Hash(2), Name(3), Role(4), Persona(5), Onboarding_Step(6)...
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `Config_Users!G${rowIndex + 1}`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [["profile"]] },
  })

  console.log("Updated onboarding step to: profile")
  console.log("\nNow try: http://localhost:3001/login")
}

main().catch(console.error)
