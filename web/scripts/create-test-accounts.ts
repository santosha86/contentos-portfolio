/**
 * P4C-08: Create Test Accounts
 *
 * Creates test accounts for each persona type for validation.
 * Run with: npx tsx scripts/create-test-accounts.ts
 *
 * Accounts created:
 * 1. builder@test.com - Builder persona
 * 2. thoughtleader@test.com - Thought Leader persona
 * 3. career@test.com - Career Professional persona
 * 4. personalbrand@test.com - Personal Brand Builder persona
 */

const BASE_URL = process.env.BASE_URL || "http://localhost:3000"

interface TestAccount {
  name: string
  email: string
  password: string
  persona: string
  profession: string
  industry: string
  goals: string
}

const TEST_ACCOUNTS: TestAccount[] = [
  {
    name: "Builder Test",
    email: "builder@test.com",
    password: process.env.TEST_PASSWORD || "ChangeMe123!",
    persona: "builder",
    profession: "Full Stack Developer",
    industry: "SaaS / Startups",
    goals: "Build in public and share my indie hacker journey",
  },
  {
    name: "Thought Leader Test",
    email: "thoughtleader@test.com",
    password: process.env.TEST_PASSWORD || "ChangeMe123!",
    persona: "thought-leader",
    profession: "VP of Engineering",
    industry: "Enterprise Technology",
    goals: "Establish thought leadership in engineering management",
  },
  {
    name: "Career Pro Test",
    email: "career@test.com",
    password: process.env.TEST_PASSWORD || "ChangeMe123!",
    persona: "career-professional",
    profession: "Senior Product Manager",
    industry: "FinTech",
    goals: "Grow professional network and visibility for career advancement",
  },
  {
    name: "Personal Brand Test",
    email: "personalbrand@test.com",
    password: process.env.TEST_PASSWORD || "ChangeMe123!",
    persona: "personal-brand",
    profession: "Data Scientist",
    industry: "AI / Machine Learning",
    goals: "Build personal brand as AI/ML thought leader",
  },
]

async function createAccount(account: TestAccount): Promise<boolean> {
  try {
    // Step 1: Register
    console.log(`\n📝 Registering ${account.email}...`)
    const registerRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: account.name,
        email: account.email,
        password: account.password,
      }),
    })

    const registerData = await registerRes.json()

    if (!registerRes.ok) {
      if (registerData.error?.includes("already exists")) {
        console.log(`  ⚠️  Already exists, skipping registration`)
      } else {
        console.error(`  ❌ Registration failed: ${registerData.error}`)
        return false
      }
    } else {
      console.log(`  ✅ Registered successfully`)
    }

    // Step 2: Login to get session
    console.log(`  🔑 Logging in...`)
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: account.email,
        password: account.password,
      }),
    })

    const loginData = await loginRes.json()

    if (!loginRes.ok) {
      console.error(`  ❌ Login failed: ${loginData.error}`)
      return false
    }

    const sessionToken = loginData.sessionToken
    if (!sessionToken) {
      console.error(`  ❌ No session token returned`)
      return false
    }
    console.log(`  ✅ Logged in`)

    // Step 3: Update profile
    console.log(`  📋 Setting profile...`)
    const profileRes = await fetch(`${BASE_URL}/api/onboarding/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: `session=${sessionToken}`,
      },
      body: JSON.stringify({
        profession: account.profession,
        industry: account.industry,
        goals: account.goals,
      }),
    })

    if (profileRes.ok) {
      console.log(`  ✅ Profile set: ${account.profession} in ${account.industry}`)
    } else {
      console.log(`  ⚠️  Profile update returned ${profileRes.status}`)
    }

    // Step 4: Set persona
    console.log(`  🎭 Setting persona: ${account.persona}...`)
    const personaRes = await fetch(`${BASE_URL}/api/onboarding/persona`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: `session=${sessionToken}`,
      },
      body: JSON.stringify({ persona: account.persona }),
    })

    if (personaRes.ok) {
      console.log(`  ✅ Persona set: ${account.persona}`)
    } else {
      console.log(`  ⚠️  Persona update returned ${personaRes.status}`)
    }

    console.log(`  ✅ Account ready: ${account.email} / ${account.password}`)
    return true
  } catch (error) {
    console.error(
      `  ❌ Error: ${error instanceof Error ? error.message : "Unknown"}`
    )
    return false
  }
}

async function main() {
  console.log("=" .repeat(60))
  console.log("🔧 ContentOS - Test Account Creator")
  console.log("=" .repeat(60))
  console.log(`Target: ${BASE_URL}`)
  console.log(`Accounts: ${TEST_ACCOUNTS.length}`)

  let success = 0
  let failed = 0

  for (const account of TEST_ACCOUNTS) {
    const result = await createAccount(account)
    if (result) success++
    else failed++
  }

  console.log("\n" + "=" .repeat(60))
  console.log("📊 Results")
  console.log("=" .repeat(60))
  console.log(`  ✅ Success: ${success}`)
  console.log(`  ❌ Failed: ${failed}`)

  console.log("\n📋 Test Accounts Summary:")
  console.log("─".repeat(60))
  console.log("| Email                       | Password | Persona           |")
  console.log("─".repeat(60))
  for (const a of TEST_ACCOUNTS) {
    console.log(
      `| ${a.email.padEnd(28)}| ${a.password.padEnd(9)}| ${a.persona.padEnd(18)}|`
    )
  }
  console.log("─".repeat(60))
}

main().catch(console.error)
