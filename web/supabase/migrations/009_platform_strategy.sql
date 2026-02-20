-- Migration: 009_platform_strategy.sql
-- Purpose: Add platform strategy support for separate LinkedIn/Twitter content strategies
-- Date: 2026-02-19

-- ============================================================================
-- 1. Add platform_strategy column to users table
-- ============================================================================
-- Values:
--   'same' = One unified strategy for both platforms (default, current behavior)
--   'different' = Separate content streams per platform

ALTER TABLE users ADD COLUMN IF NOT EXISTS
  platform_strategy VARCHAR(20) DEFAULT 'same'
  CHECK (platform_strategy IN ('same', 'different'));

-- ============================================================================
-- 2. Pillars remain SHARED across platforms
-- ============================================================================
-- Pillars define WHAT you talk about (expertise areas)
-- They are the same for both platforms - only the EXPRESSION differs
-- (tone, format, schedule differ per platform, not the pillar itself)
-- NO platform column needed for pillars

-- ============================================================================
-- 3. Add platform column to schedule table
-- ============================================================================
-- Allows separate posting schedules per platform

ALTER TABLE schedule ADD COLUMN IF NOT EXISTS
  platform VARCHAR(20) DEFAULT NULL
  CHECK (platform IN ('linkedin', 'twitter') OR platform IS NULL);

-- Index for efficient platform filtering
CREATE INDEX IF NOT EXISTS idx_schedule_platform
  ON schedule(user_id, platform);

-- ============================================================================
-- 4. Add platform column to voice table
-- ============================================================================
-- Allows separate voice/tone configuration per platform

ALTER TABLE voice ADD COLUMN IF NOT EXISTS
  platform VARCHAR(20) DEFAULT NULL
  CHECK (platform IN ('linkedin', 'twitter') OR platform IS NULL);

-- Index for efficient platform filtering
CREATE INDEX IF NOT EXISTS idx_voice_platform
  ON voice(user_id, platform);

-- ============================================================================
-- 5. Add index to content_calendar for platform filtering
-- ============================================================================
-- content_calendar already has a platform column, just add an index

CREATE INDEX IF NOT EXISTS idx_content_calendar_platform
  ON content_calendar(user_id, platform);

-- ============================================================================
-- 6. Create composite index for common queries
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_users_platform_strategy
  ON users(platform_strategy) WHERE platform_strategy = 'different';

-- ============================================================================
-- Comments for documentation
-- ============================================================================

COMMENT ON COLUMN users.platform_strategy IS
  'Content strategy mode: same = unified strategy for both platforms, different = separate schedules/voice per platform (pillars stay shared)';

-- Note: pillars.platform column removed - pillars are always shared across platforms
-- Only schedule and voice have platform-specific configurations

COMMENT ON COLUMN schedule.platform IS
  'Platform this schedule applies to: NULL = both platforms, linkedin = LinkedIn only, twitter = X/Twitter only';

COMMENT ON COLUMN voice.platform IS
  'Platform this voice config applies to: NULL = both platforms, linkedin = LinkedIn only, twitter = X/Twitter only';
