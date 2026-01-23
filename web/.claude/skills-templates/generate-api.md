# generate-api

Generate a new API route with authentication and error handling.

## Description
Creates a new API route following project patterns with proper auth, database access, and error handling.

## Instructions

1. **Get route details**:
   - Route name (e.g., "users", "analytics")
   - HTTP methods needed (GET, POST, PUT, DELETE)
   - Whether it needs authentication

2. **Create route file** at `API_DIR/<name>/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from "next/server"
   import { DB_IMPORT } from "DB_PATH"
   import { AUTH_IMPORT } from "AUTH_PATH"

   export async function GET(request: NextRequest) {
     try {
       // Auth check
       const session = await AUTH_FUNCTION()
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

3. **Add to task tracker** if significant feature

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

## Customization Points (MUST CONFIGURE)
```
- API_DIR: app/api/
- DB_IMPORT: { db } from "@/lib/db"
- DB_PATH: @/lib/db
- AUTH_IMPORT: { getCurrentUser } from "@/lib/session"
- AUTH_PATH: @/lib/session
- AUTH_FUNCTION: getCurrentUser()
- ERROR_FORMAT: { error: string }
- SUCCESS_FORMAT: { success: boolean, data?: any }
```

## Scope
**GENERIC TEMPLATE** - Customize DB_IMPORT, AUTH_IMPORT for your project
