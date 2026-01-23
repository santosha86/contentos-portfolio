# db-migrate

Run Supabase database migrations.

## Description
Manages Supabase database migrations: create new migrations, run pending migrations, check status.

## Instructions

1. **Check current status**:
   - List migration files in `supabase/migrations/`
   - Test database connection

2. **For new migration**:
   - Create file: `supabase/migrations/<timestamp>_<name>.sql`
   - Include proper SQL with:
     - Table creation with `IF NOT EXISTS`
     - RLS policies
     - Indexes
     - Triggers for `updated_at`

3. **Run migration**:
   - Option A: Direct in Supabase Dashboard SQL Editor
   - Option B: Using Supabase CLI
     ```bash
     supabase db push
     ```

4. **Verify**:
   ```typescript
   // Run test script
   npx tsx scripts/test-supabase.ts
   ```

5. **Update delivery tracker** if significant schema change

## Parameters
- `--status`: Show migration status only
- `--new <name>`: Create new migration file
- `--run`: Execute pending migrations

## Examples
```
/db-migrate --status              # Check status
/db-migrate --new add-analytics   # Create new migration
/db-migrate --run                 # Run migrations
```

## Migration Template
```sql
-- Migration: <name>
-- Created: <date>

-- Create table
CREATE TABLE IF NOT EXISTS <table_name> (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_<table>_user_id ON <table_name>(user_id);

-- RLS
ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own data" ON <table_name>
    FOR ALL USING (auth.uid() = user_id);

-- Trigger
CREATE TRIGGER update_<table>_updated_at
    BEFORE UPDATE ON <table_name>
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Scope
**Project-Specific** - ContentOS (Supabase PostgreSQL)
