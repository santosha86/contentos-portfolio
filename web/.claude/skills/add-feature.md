# add-feature

Plan and implement a new feature following ContentOS patterns.

## Description
Comprehensive feature implementation: creates delivery plan, implements API, UI, tests, and updates documentation.

## Instructions

1. **Understand the feature**:
   - What problem does it solve?
   - Which persona benefits? (Builder, Thought Leader, Career Pro)
   - What's the user journey?

2. **Create implementation plan**:
   - Use Plan agent for architecture
   - Break into tasks
   - Add to DELIVERY_TRACKER.csv

3. **Implementation order**:
   ```
   1. Database changes (if any)     → /db-migrate
   2. API routes                    → /generate-api
   3. UI components                 → /generate-component
   4. Page integration
   5. Tests
   6. Documentation
   ```

4. **Follow ContentOS patterns**:
   - Auth: `getCurrentUser()` from `@/lib/session`
   - DB: `supabaseDb` from `@/lib/supabase-db`
   - UI: shadcn/ui + Tailwind
   - State: React hooks (useState, useEffect)

5. **Update documentation**:
   - DELIVERY_TRACKER.csv
   - CLAUDE.md (if architectural change)
   - HLD.md/LLD.md (if significant)

6. **Create commit**:
   - Use `/commit` skill

## Parameters
- `name`: Feature name (required)
- `--plan-only`: Just create plan, don't implement
- `--no-tests`: Skip test creation

## Examples
```
/add-feature "email notifications"
/add-feature "content templates" --plan-only
/add-feature "export to PDF"
```

## ContentOS Feature Checklist
- [ ] API route with auth
- [ ] Database table (if needed)
- [ ] UI component
- [ ] Page integration
- [ ] Error handling
- [ ] Loading states
- [ ] Tests
- [ ] Delivery tracker updated

## Scope
**Project-Specific** - ContentOS full-stack feature
