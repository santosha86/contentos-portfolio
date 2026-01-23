/**
 * Run Migration 002: Roles & Permissions
 *
 * This script runs the RBAC migration against your Supabase database.
 *
 * Usage:
 *   npx tsx scripts/run-migration-002.ts
 *
 * Requirements:
 *   - NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient } from "@supabase/supabase-js"
import * as fs from "fs"
import * as path from "path"
import * as dotenv from "dotenv"

// Load environment variables
dotenv.config({ path: ".env.local" })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error("Error: Missing Supabase environment variables")
  console.error("Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})

async function runMigration() {
  console.log("Starting migration 002: Roles & Permissions")
  console.log("=" .repeat(60))

  // Read the migration file
  const migrationPath = path.join(__dirname, "../supabase/migrations/002_roles_permissions.sql")
  const migrationSQL = fs.readFileSync(migrationPath, "utf-8")

  // Split into individual statements (roughly - SQL parsing is complex)
  // We'll run the whole thing as one query since Supabase supports multi-statement
  console.log("\nRunning migration SQL...")

  try {
    // Execute the migration using Supabase's SQL function
    const { data, error } = await supabase.rpc("exec_sql", {
      sql: migrationSQL,
    })

    if (error) {
      // If exec_sql doesn't exist, we need to run statements individually
      if (error.message.includes("function") || error.code === "42883") {
        console.log("Note: exec_sql function not available, running via REST API...")
        await runMigrationViaRest(migrationSQL)
        return
      }
      throw error
    }

    console.log("Migration completed successfully!")
    console.log(data)
  } catch (err: any) {
    console.error("\nMigration failed:", err.message)
    console.log("\n" + "=".repeat(60))
    console.log("MANUAL MIGRATION REQUIRED")
    console.log("=".repeat(60))
    console.log("\nPlease run the migration manually in the Supabase Dashboard:")
    console.log("1. Go to https://supabase.com/dashboard")
    console.log("2. Select your project")
    console.log("3. Go to SQL Editor")
    console.log("4. Copy the contents of: supabase/migrations/002_roles_permissions.sql")
    console.log("5. Paste and run the SQL")
    console.log("\nAlternatively, install Supabase CLI:")
    console.log("  brew install supabase/tap/supabase")
    console.log("  supabase db push")
    process.exit(1)
  }
}

async function runMigrationViaRest(sql: string) {
  // For Supabase, we can use the REST API to run SQL
  // This requires the service role key
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": supabaseServiceRoleKey!,
      "Authorization": `Bearer ${supabaseServiceRoleKey}`,
    },
    body: JSON.stringify({ sql }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`REST API error: ${response.status} - ${text}`)
  }

  const data = await response.json()
  console.log("Migration completed successfully via REST API!")
  return data
}

// Verify migration was successful
async function verifyMigration() {
  console.log("\n" + "=".repeat(60))
  console.log("Verifying migration...")

  // Check if tables exist
  const tables = ["roles", "permissions", "role_permissions", "user_roles", "login_attempts", "user_permission_cache", "audit_log"]

  for (const table of tables) {
    const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true })

    if (error) {
      console.log(`  [FAIL] ${table}: ${error.message}`)
    } else {
      console.log(`  [OK] ${table} exists (${count} rows)`)
    }
  }

  // Check if default roles exist
  const { data: roles, error: rolesError } = await supabase.from("roles").select("name, display_name")

  if (rolesError) {
    console.log("\n  [FAIL] Could not fetch roles:", rolesError.message)
  } else {
    console.log("\n  Default roles:")
    roles?.forEach((r: any) => console.log(`    - ${r.name}: ${r.display_name}`))
  }

  // Check if functions exist (by trying to call them)
  console.log("\n  Testing helper functions...")

  try {
    // Test user_has_role function
    const { error: funcError } = await supabase.rpc("user_has_role", {
      p_user_id: "00000000-0000-0000-0000-000000000000",
      p_role_name: "admin",
    })
    if (funcError && !funcError.message.includes("does not exist")) {
      console.log(`    [OK] user_has_role function exists`)
    } else if (funcError) {
      console.log(`    [FAIL] user_has_role: ${funcError.message}`)
    } else {
      console.log(`    [OK] user_has_role function works`)
    }
  } catch (e) {
    console.log(`    [WARN] Could not test user_has_role`)
  }

  console.log("\n" + "=".repeat(60))
  console.log("Migration verification complete!")
}

// Main execution
runMigration()
  .then(() => verifyMigration())
  .catch((err) => {
    console.error("Unexpected error:", err)
    process.exit(1)
  })
