# explore

Explore ContentOS codebase.

## Description
Uses Explore subagent to thoroughly understand code structure, patterns, and implementations.

## Instructions

1. **Use Task tool with Explore agent**:
   ```
   Task({
     subagent_type: "Explore",
     prompt: "<user's question>",
     description: "Explore ContentOS codebase"
   })
   ```

2. **Key areas to search**:

   | Area | Location |
   |------|----------|
   | API Routes | `app/api/` |
   | Pages | `app/(dashboard)/`, `app/(auth)/` |
   | Components | `components/` |
   | Database | `lib/supabase-db.ts` |
   | Auth | `lib/auth.ts`, `lib/session.ts` |
   | Config | `lib/sheets.ts` (legacy) |

3. **Report**: Key files with line numbers, architecture diagram

## Examples
```
/explore "How does authentication work?"
/explore "Where is content generated?"
/explore "How are pillars stored?"
/explore "What's the onboarding flow?"
```

## ContentOS Architecture
```
app/
├── (auth)/          # Login, Register pages
├── (dashboard)/     # Main app pages
│   ├── topics/      # Topic generation
│   ├── content/     # Content calendar
│   ├── pillars/     # Content pillars
│   └── settings/    # User settings
└── api/             # API routes
    ├── auth/        # Auth endpoints
    ├── generate/    # AI generation
    └── onboarding/  # Onboarding steps
```
