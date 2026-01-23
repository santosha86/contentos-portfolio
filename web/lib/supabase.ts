import { createClient, SupabaseClient } from "@supabase/supabase-js"

// Lazy-initialized clients (avoids issues with dotenv loading order)
let _supabase: SupabaseClient | null = null
let _supabaseAdmin: SupabaseClient | null = null

function getEnvVars() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  return { supabaseUrl, supabaseAnonKey, supabaseServiceRoleKey }
}

/**
 * Supabase client for browser-side usage (uses anon key)
 * - Safe to use in client components
 * - Respects Row Level Security (RLS)
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!_supabase) {
      const { supabaseUrl, supabaseAnonKey } = getEnvVars()
      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Supabase environment variables not configured (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)")
      }
      _supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    }
    return (_supabase as any)[prop]
  },
})

/**
 * Supabase admin client for server-side usage (uses service role key)
 * - ONLY use in API routes and server components
 * - Bypasses Row Level Security (RLS)
 * - Has full database access
 */
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    if (!_supabaseAdmin) {
      const { supabaseUrl, supabaseServiceRoleKey } = getEnvVars()
      if (!supabaseUrl || !supabaseServiceRoleKey) {
        throw new Error("Supabase environment variables not configured (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)")
      }
      _supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    }
    return (_supabaseAdmin as any)[prop]
  },
})

/**
 * Create a Supabase client for a specific user session
 * Useful for server-side operations that need to respect RLS
 */
export function createUserClient(accessToken: string) {
  const { supabaseUrl, supabaseAnonKey } = getEnvVars()
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase environment variables not configured")
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  })
}

/**
 * Database types (will be expanded after schema creation)
 */
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          password_hash: string
          name: string | null
          persona: string | null
          onboarding_completed: boolean
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["users"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>
      }
      user_profiles: {
        Row: {
          id: string
          user_id: string
          profession: string | null
          industry: string | null
          experience_years: number | null
          company_name: string | null
          product_name: string | null
          product_description: string | null
          target_audience: string | null
          bio: string | null
          goals: string | null
          linkedin_url: string | null
          twitter_handle: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["user_profiles"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["user_profiles"]["Insert"]>
      }
      pillars: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          example_topics: string | null
          hashtags: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["pillars"]["Row"], "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["pillars"]["Insert"]>
      }
      content_calendar: {
        Row: {
          id: string
          user_id: string
          date: string
          weekday: string
          pillar_id: string | null
          angle_id: string | null
          topic: string
          hook: string | null
          why_this_works: string | null
          li_draft: string | null
          x_draft: string | null
          x_content_type: string | null
          status: "idea" | "selected" | "draft" | "ready" | "scheduled" | "published"
          image_prompt: string | null
          cta: string | null
          li_typefully_id: string | null
          x_typefully_id: string | null
          li_url: string | null
          x_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["content_calendar"]["Row"], "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["content_calendar"]["Insert"]>
      }
    }
  }
}

/**
 * Test Supabase connection
 * Returns true if connection is successful, false otherwise
 */
export async function testConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    // Try a simple query to test the connection
    const { data, error } = await supabaseAdmin.from("users").select("count").limit(1)

    if (error) {
      // If table doesn't exist yet, that's okay - connection still works
      if (error.code === "42P01") {
        return {
          success: true,
          message: "Connection successful (tables not yet created)",
          details: { code: error.code, hint: "Run migrations to create tables" }
        }
      }
      return {
        success: false,
        message: `Connection error: ${error.message}`,
        details: error
      }
    }

    return {
      success: true,
      message: "Connection successful",
      details: data
    }
  } catch (err) {
    return {
      success: false,
      message: `Connection failed: ${err instanceof Error ? err.message : "Unknown error"}`,
      details: err
    }
  }
}

export default supabase
