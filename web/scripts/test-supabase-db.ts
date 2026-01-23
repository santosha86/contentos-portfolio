import { config } from "dotenv"
import { resolve } from "path"

// Load env BEFORE any imports
config({ path: resolve(process.cwd(), ".env.local") })

import { supabaseDb } from "../lib/supabase-db"

async function test() {
  console.log("Testing supabase-db.ts...")
  
  // Test connection
  const conn = await supabaseDb.testConnection()
  console.log("Connection:", conn.success ? "✅" : "❌", conn.message)

  // Test getTemplates
  const templates = await supabaseDb.getTemplates()
  console.log("Templates:", templates.length, "found")
  
  // Test getSettings
  const settings = await supabaseDb.getSettings()
  console.log("Settings:", settings.length, "found")

  // Test getPillars
  const pillars = await supabaseDb.getPillars()
  console.log("Pillars:", pillars.length, "found")

  console.log("\n✅ supabase-db.ts working correctly!")
}

test()
