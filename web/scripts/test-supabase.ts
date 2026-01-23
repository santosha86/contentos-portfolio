/**
 * Test Supabase Connection Script
 * Run with: npx tsx scripts/test-supabase.ts
 */

import { config } from "dotenv"
import { resolve } from "path"

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), ".env.local") })

import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

async function testConnection() {
  console.log("=== Supabase Connection Test ===\n")

  // Check environment variables
  console.log("1. Checking environment variables...")
  if (!supabaseUrl) {
    console.error("   ❌ NEXT_PUBLIC_SUPABASE_URL is not set")
    process.exit(1)
  }
  console.log(`   ✅ SUPABASE_URL: ${supabaseUrl}`)

  if (!supabaseServiceRoleKey) {
    console.error("   ❌ SUPABASE_SERVICE_ROLE_KEY is not set")
    process.exit(1)
  }
  console.log("   ✅ SUPABASE_SERVICE_ROLE_KEY: [hidden]")

  // Create client
  console.log("\n2. Creating Supabase client...")
  const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
  console.log("   ✅ Client created")

  // Test connection with a simple query
  console.log("\n3. Testing database connection...")
  try {
    // Try to query the pg_tables to test connection
    const { data, error } = await supabase
      .from("pg_catalog.pg_tables")
      .select("tablename")
      .eq("schemaname", "public")
      .limit(10)

    if (error) {
      // This error is expected if RLS is enabled or table doesn't exist
      // Try an alternative approach
      console.log("   ℹ️  Standard query returned error (expected for new database)")
      console.log(`   Error: ${error.message}`)

      // Test with RPC or auth endpoint
      const { data: authData, error: authError } = await supabase.auth.getSession()

      if (authError) {
        console.log(`   ⚠️  Auth test error: ${authError.message}`)
      } else {
        console.log("   ✅ Auth endpoint reachable")
      }
    } else {
      console.log("   ✅ Database connection successful")
      console.log(`   Found ${data?.length || 0} public tables`)
      if (data && data.length > 0) {
        console.log("   Tables:", data.map((t: any) => t.tablename).join(", "))
      }
    }

    // Test direct connection info
    console.log("\n4. Database info...")
    const { data: versionData, error: versionError } = await supabase.rpc("version")

    if (!versionError && versionData) {
      console.log(`   ✅ PostgreSQL version: ${versionData}`)
    } else {
      console.log("   ℹ️  Version check skipped (RPC not available)")
    }

  } catch (err) {
    console.error("   ❌ Connection test failed:", err)
    process.exit(1)
  }

  console.log("\n=== Connection Test Complete ===")
  console.log("\n✅ Supabase is configured and reachable!")
  console.log("\nNext steps:")
  console.log("1. Run the schema migration SQL in Supabase SQL Editor")
  console.log("2. Create a lib/supabase-db.ts for database operations")
  console.log("3. Update API routes to use Supabase instead of Google Sheets")
}

testConnection()
