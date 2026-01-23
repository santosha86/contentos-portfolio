import { google } from "googleapis"
import path from "path"
import fs from "fs"

// Load environment variables from .env.local
const envPath = path.resolve(__dirname, "../.env.local")
const envContent = fs.readFileSync(envPath, "utf-8")
const envVars: Record<string, string> = {}
envContent.split("\n").forEach((line) => {
  const [key, ...valueParts] = line.split("=")
  if (key && valueParts.length > 0) {
    envVars[key.trim()] = valueParts.join("=").trim().replace(/^["']|["']$/g, "")
  }
})

const SPREADSHEET_ID = envVars.GOOGLE_SHEET_ID || ""

const SHEETS_TO_CREATE = [
  {
    name: "Config_Users",
    headers: [
      "User_ID",
      "Email",
      "Password_Hash",
      "Name",
      "Persona",
      "Onboarding_Step",
      "Onboarding_Completed",
      "Email_Verified",
      "Created_At",
      "Updated_At",
      "Last_Login_At",
      "Status",
    ],
  },
  {
    name: "Config_Sessions",
    headers: [
      "Session_ID",
      "User_ID",
      "Token_Hash",
      "Device_Info",
      "IP_Address",
      "Created_At",
      "Expires_At",
      "Last_Active_At",
      "Is_Valid",
    ],
  },
  {
    name: "Config_UserProfiles",
    headers: [
      "User_ID",
      "Profession",
      "Industry",
      "Experience_Years",
      "Company_Name",
      "Product_Name",
      "Product_Description",
      "Target_Audience",
      "Bio",
      "LinkedIn_URL",
      "Twitter_Handle",
      "Website_URL",
      "Goals",
      "Platform_Primary",
      "Platform_Secondary",
      "Created_At",
      "Updated_At",
    ],
  },
]

async function createSheets() {
  try {
    const credentialsPath = path.resolve(
      process.cwd(),
      envVars.GOOGLE_CREDENTIALS_FILE || "../credentials.json"
    )

    console.log("Connecting to Google Sheets...")
    console.log("Spreadsheet ID:", SPREADSHEET_ID)
    console.log("Credentials path:", credentialsPath)

    const auth = new google.auth.GoogleAuth({
      keyFile: credentialsPath,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    })

    const sheets = google.sheets({ version: "v4", auth })

    // Get existing sheets to check if they already exist
    const spreadsheet = await sheets.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
    })

    const existingSheets = spreadsheet.data.sheets?.map(
      (s) => s.properties?.title
    ) || []

    console.log("Existing sheets:", existingSheets)

    for (const sheetConfig of SHEETS_TO_CREATE) {
      if (existingSheets.includes(sheetConfig.name)) {
        console.log(`Sheet "${sheetConfig.name}" already exists, skipping creation...`)
      } else {
        // Create the sheet
        console.log(`Creating sheet "${sheetConfig.name}"...`)
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: SPREADSHEET_ID,
          requestBody: {
            requests: [
              {
                addSheet: {
                  properties: {
                    title: sheetConfig.name,
                  },
                },
              },
            ],
          },
        })
        console.log(`Sheet "${sheetConfig.name}" created successfully!`)
      }

      // Add headers to the sheet
      console.log(`Adding headers to "${sheetConfig.name}"...`)
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `${sheetConfig.name}!A1:${String.fromCharCode(64 + sheetConfig.headers.length)}1`,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [sheetConfig.headers],
        },
      })
      console.log(`Headers added to "${sheetConfig.name}"!`)
    }

    console.log("\n✅ All sheets created successfully!")
  } catch (error) {
    console.error("Error creating sheets:", error)
    process.exit(1)
  }
}

createSheets()
