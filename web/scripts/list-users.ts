/**
 * List users in the system (for admin purposes)
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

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

  // Get users
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Users",
  })

  const rows = response.data.values || []

  if (rows.length < 2) {
    console.log("No users found")
    return
  }

  const headers = rows[0]
  console.log("\n📋 Users in System:\n")
  console.log("=" .repeat(80))

  rows.slice(1).forEach((row, index) => {
    const user: Record<string, string> = {}
    headers.forEach((header, i) => {
      user[header] = row[i] || ""
    })

    // Don't show password hash
    console.log(`\n${index + 1}. ${user.Email || user.email || "No email"}`)
    console.log(`   User ID: ${user.User_ID || user.user_id || "N/A"}`)
    console.log(`   Name: ${user.Name || user.name || "N/A"}`)
    console.log(`   Persona: ${user.Persona || user.persona || "N/A"}`)
    console.log(`   Onboarding: ${user.Onboarding_Step || user.onboardingStep || "N/A"}`)
    console.log(`   Created: ${user.Created_At || user.createdAt || "N/A"}`)
    console.log(`   Status: ${user.Status || user.status || "N/A"}`)
  })

  console.log("\n" + "=".repeat(80))
  console.log(`Total: ${rows.length - 1} users\n`)
}

main().catch(console.error)
