-- Migration: 010_profile_enhancements.sql
-- Purpose: Enhance user_profiles with detailed objective and CV/resume support
-- Date: 2026-02-21

-- ============================================================================
-- 1. Add detailed_objective column to user_profiles
-- ============================================================================
-- A rich text field for users to describe their content objectives in detail
-- This is CRITICAL for AI to generate personalized, relevant content pillars

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS
  detailed_objective TEXT;

COMMENT ON COLUMN user_profiles.detailed_objective IS
  'Detailed description of user content objectives (2-3 paragraphs). Critical for AI personalization.';

-- ============================================================================
-- 2. Add cv_resume_url column to user_profiles
-- ============================================================================
-- Optional URL to uploaded CV/resume for richer AI context

ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS
  cv_resume_url VARCHAR(500);

COMMENT ON COLUMN user_profiles.cv_resume_url IS
  'Optional URL to uploaded CV/resume file for richer AI context';

-- ============================================================================
-- Notes
-- ============================================================================
-- The 'goals' field in user_profiles already exists but was optional.
-- The application will now make it mandatory in the UI.
--
-- Profile fields after this migration:
--   - profession (required)
--   - industry (required)
--   - goals (required - enforced in UI)
--   - detailed_objective (required - enforced in UI)
--   - experience_years (optional)
--   - target_audience (optional)
--   - bio (optional)
--   - linkedin_url (optional)
--   - cv_resume_url (optional)
