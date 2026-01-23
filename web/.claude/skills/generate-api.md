# generate-api

Generate a new API route with authentication and error handling.

## Description
Creates a new Next.js API route following ContentOS patterns: Supabase database, session authentication, proper error handling.

## Instructions

1. **Get route details**:
   - Route name (e.g., "users", "analytics")
   - HTTP methods needed (GET, POST, PUT, DELETE)
   - Whether it needs authentication

2. **Create route file** at `app/api/<name>/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from "next/server"
   import { supabaseDb } from "@/lib/supabase-db"
   import { getCurrentUser } from "@/lib/session"

   export async function GET(request: NextRequest) {
     try {
       // Auth check
       const session = await getCurrentUser()
       if (!session) {
         return NextResponse.json(
           { error: "Unauthorized" },
           { status: 401 }
         )
       }

       const { user } = session

       // TODO: Implement logic

       return NextResponse.json({ success: true, data: [] })
     } catch (error) {
       console.error("Error:", error)
       return NextResponse.json(
         { error: "An unexpected error occurred" },
         { status: 500 }
       )
     }
   }
   ```

3. **Add to delivery tracker** if significant feature

4. **Suggest tests** to create

## Parameters
- `name`: Route name (required)
- `--methods`: HTTP methods (default: GET)
- `--no-auth`: Skip authentication (public route)

## Examples
```
/generate-api notifications
/generate-api exports --methods GET,POST
/generate-api webhooks --no-auth
```

## Template Variables (ContentOS-specific)
- Auth: `@/lib/session` → `getCurrentUser()`
- DB: `@/lib/supabase-db` → `supabaseDb`
- Error format: `{ error: string }`
- Success format: `{ success: boolean, data?: any }`

## Scope
**Project-Specific** - ContentOS (Next.js + Supabase)
