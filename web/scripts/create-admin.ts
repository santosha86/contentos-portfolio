/**
 * Create admin account script
 * Usage: npx tsx scripts/create-admin.ts
 */

import { google } from "googleapis"
import path from "path"
import * as dotenv from "dotenv"
import { v4 as uuidv4 } from "uuid"
import bcrypt from "bcryptjs"

dotenv.config({ path: path.resolve(__dirname, "../.env.local") })

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || ""

// Admin account details
const ADMIN_EMAIL = "santosh.achanta64@gmail.com"
const ADMIN_NAME = "Santosh Achanta"
const ADMIN_PASSWORD = "Admin@ContentOS2026" // Change this after first login!

async function main() {
  console.log("\n=== Creating Admin Account ===\n")

  const credentialsPath = path.resolve(
    process.cwd(),
    process.env.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
  )

  const auth = new google.auth.GoogleAuth({
    keyFile: credentialsPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })

  const sheets = google.sheets({ version: "v4", auth })

  // Check if user already exists
  const existingUsers = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Users",
  })

  const rows = existingUsers.data.values || []
  const existingAdmin = rows.slice(1).find(
    (row) => row[1]?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  )

  if (existingAdmin) {
    console.log(`User ${ADMIN_EMAIL} already exists!`)
    console.log(`User ID: ${existingAdmin[0]}`)
    console.log(`Current Role: ${existingAdmin[4] || "user"}`)

    // Update role to admin if needed
    if (existingAdmin[4] !== "admin") {
      const rowIndex = rows.findIndex(
        (row) => row[1]?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
      )

      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `Config_Users!E${rowIndex + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [["admin"]] },
      })

      console.log("\nUpdated role to: admin")
    }

    return
  }

  // Create new admin user
  const now = new Date().toISOString()
  const userId = `usr_${uuidv4().replace(/-/g, "").substring(0, 8)}`
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10)

  // User row: User_ID, Email, Password_Hash, Name, Role, Persona, Onboarding_Step, Onboarding_Completed, Email_Verified, Created_At, Updated_At, Last_Login_At, Status
  const userRow = [
    userId,
    ADMIN_EMAIL.toLowerCase(),
    passwordHash,
    ADMIN_NAME,
    "admin",
    "", // persona (set during onboarding)
    "pending", // onboarding_step
    "FALSE", // onboarding_completed
    "TRUE", // email_verified (admin is pre-verified)
    now,
    now,
    "", // last_login_at
    "active",
  ]

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "Config_Users",
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [userRow] },
  })

  console.log("Admin account created successfully!")
  console.log("\n=== Account Details ===")
  console.log(`Email: ${ADMIN_EMAIL}`)
  console.log(`Password: ${ADMIN_PASSWORD}`)
  console.log(`User ID: ${userId}`)
  console.log(`Role: admin`)
  console.log("\nIMPORTANT: Please change your password after first login!")
  console.log("\nYou can now login at: http://localhost:3000/login")
}

main().catch(console.error)
