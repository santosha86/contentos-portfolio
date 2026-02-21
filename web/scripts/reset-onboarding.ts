import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseKey)

async function resetOnboarding() {
  const email = "santosh.achanta64@gmail.com"
  
  // Get user ID
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .single()
  
  if (userError || !user) {
    console.error("User not found:", userError)
    return
  }
  
  const userId = user.id
  console.log("Found user:", userId)
  
  // Reset onboarding status
  const { error: updateError } = await supabase
    .from("users")
    .update({ 
      onboarding_completed: false,
      onboarding_step: "profile",
      persona: null
    })
    .eq("id", userId)
  
  if (updateError) {
    console.error("Error updating user:", updateError)
    return
  }
  console.log("Reset onboarding_completed to false")
  
  // Clear existing data for fresh start
  const tables = ["user_profiles", "pillars", "schedule", "voice", "theme_context"]
  
  for (const table of tables) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq("user_id", userId)
    
    if (error) {
      console.log(`Note: Could not clear ${table}:`, error.message)
    } else {
      console.log(`Cleared ${table}`)
    }
  }
  
  console.log("\nOnboarding reset complete!")
  console.log("Login at https://smautomation.vercel.app with:")
  console.log("  Email: santosh.achanta64@gmail.com")
  console.log("  Password: ***REMOVED***")
}

resetOnboarding()
