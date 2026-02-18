-- ============================================================================
-- SM Automation (ContentOS) - Enable RLS on Security Tables
-- Version: 1.0.0
-- Created: 2026-02-18
-- ============================================================================
--
-- Fixes Supabase Security Advisor warnings for tables missing RLS:
--   - login_attempts
--   - user_permission_cache
--   - audit_log
--
-- ============================================================================

-- 1. Enable RLS on login_attempts
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;

-- Policy: Only service role can access (used by server-side rate limiting)
CREATE POLICY "Service role only" ON login_attempts
    FOR ALL USING (auth.role() = 'service_role');

-- 2. Enable RLS on user_permission_cache
ALTER TABLE user_permission_cache ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own cache, service role can see all
CREATE POLICY "Users view own cache" ON user_permission_cache
    FOR SELECT USING (user_id = auth.uid() OR auth.role() = 'service_role');

CREATE POLICY "Service role manages cache" ON user_permission_cache
    FOR ALL USING (auth.role() = 'service_role');

-- 3. Enable RLS on audit_log
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Policy: Users can see their own audit logs, service role can see all
CREATE POLICY "Users view own audit logs" ON audit_log
    FOR SELECT USING (user_id = auth.uid() OR auth.role() = 'service_role');

CREATE POLICY "Service role manages audit logs" ON audit_log
    FOR ALL USING (auth.role() = 'service_role');
