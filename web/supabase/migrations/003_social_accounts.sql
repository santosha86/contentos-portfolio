-- ============================================================================
-- SM Automation (ContentOS) - Social Accounts Schema
-- Version: 1.0.0
-- Created: 2026-01-22
-- ============================================================================
--
-- This migration adds tables for storing user's connected social accounts
-- Enables direct publishing to LinkedIn/X without Typefully dependency
--
-- Tables:
--   1. social_accounts - OAuth tokens for connected platforms
--   2. social_posts - Track posts published directly to platforms
--
-- ============================================================================

-- ============================================================================
-- 1. SOCIAL ACCOUNTS TABLE
-- ============================================================================
-- Stores OAuth tokens for each user's connected social media accounts

CREATE TABLE IF NOT EXISTS social_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Platform identification
    platform VARCHAR(20) NOT NULL, -- 'linkedin', 'twitter', 'threads', 'bluesky'
    platform_user_id VARCHAR(255) NOT NULL, -- User ID on the platform
    platform_username VARCHAR(255), -- Username/handle on the platform
    platform_display_name VARCHAR(255), -- Display name on the platform
    platform_profile_url VARCHAR(500), -- Profile URL
    platform_avatar_url VARCHAR(500), -- Avatar/profile image URL

    -- OAuth tokens (encrypted in production)
    access_token TEXT NOT NULL,
    refresh_token TEXT, -- Some platforms use refresh tokens
    token_type VARCHAR(50) DEFAULT 'Bearer',
    token_scope TEXT, -- OAuth scopes granted

    -- Token expiration
    access_token_expires_at TIMESTAMPTZ,
    refresh_token_expires_at TIMESTAMPTZ,

    -- Account status
    is_active BOOLEAN DEFAULT TRUE,
    is_primary BOOLEAN DEFAULT FALSE, -- Primary account for this platform
    last_used_at TIMESTAMPTZ,
    last_verified_at TIMESTAMPTZ, -- Last time we verified token works

    -- Metadata
    metadata JSONB DEFAULT '{}', -- Platform-specific data
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Constraints
    CONSTRAINT uq_social_accounts_user_platform_id UNIQUE (user_id, platform, platform_user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_social_accounts_user_id ON social_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_platform ON social_accounts(platform);
CREATE INDEX IF NOT EXISTS idx_social_accounts_user_platform ON social_accounts(user_id, platform);
CREATE INDEX IF NOT EXISTS idx_social_accounts_active ON social_accounts(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- 2. SOCIAL POSTS TABLE
-- ============================================================================
-- Tracks posts published directly to social platforms (not via Typefully)

CREATE TABLE IF NOT EXISTS social_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    social_account_id UUID NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,
    content_id UUID REFERENCES content_calendar(id) ON DELETE SET NULL, -- Link to content_calendar

    -- Platform data
    platform VARCHAR(20) NOT NULL,
    platform_post_id VARCHAR(255), -- Post ID on the platform (after publishing)
    platform_post_url VARCHAR(500), -- URL to the post

    -- Post content (snapshot at time of publishing)
    content_text TEXT NOT NULL,
    content_type VARCHAR(20) DEFAULT 'post', -- 'post', 'thread', 'article'

    -- Publishing status
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'scheduled', 'published', 'failed'
    scheduled_for TIMESTAMPTZ,
    published_at TIMESTAMPTZ,

    -- Error handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    last_retry_at TIMESTAMPTZ,

    -- Engagement metrics (updated via webhook or polling)
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    shares_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    metrics_updated_at TIMESTAMPTZ,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_social_posts_user_id ON social_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_account_id ON social_posts(social_account_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_content_id ON social_posts(content_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_status ON social_posts(status);
CREATE INDEX IF NOT EXISTS idx_social_posts_scheduled ON social_posts(scheduled_for) WHERE status = 'scheduled';

-- ============================================================================
-- 3. OAUTH STATE TABLE
-- ============================================================================
-- Temporary storage for OAuth state during authentication flow

CREATE TABLE IF NOT EXISTS oauth_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    state VARCHAR(255) NOT NULL UNIQUE, -- Random state parameter
    platform VARCHAR(20) NOT NULL,
    redirect_url VARCHAR(500),
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for lookup
CREATE INDEX IF NOT EXISTS idx_oauth_states_state ON oauth_states(state);
CREATE INDEX IF NOT EXISTS idx_oauth_states_expires ON oauth_states(expires_at);

-- Auto-cleanup old states (optional - can be done via cron)
-- DELETE FROM oauth_states WHERE expires_at < NOW() OR used = TRUE;

-- ============================================================================
-- 4. HELPER FUNCTIONS
-- ============================================================================

-- Function to get user's connected accounts
CREATE OR REPLACE FUNCTION get_user_social_accounts(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    platform VARCHAR(20),
    platform_username VARCHAR(255),
    platform_display_name VARCHAR(255),
    platform_avatar_url VARCHAR(500),
    is_primary BOOLEAN,
    is_active BOOLEAN,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        sa.id,
        sa.platform,
        sa.platform_username,
        sa.platform_display_name,
        sa.platform_avatar_url,
        sa.is_primary,
        sa.is_active,
        sa.last_used_at,
        sa.created_at
    FROM social_accounts sa
    WHERE sa.user_id = p_user_id
      AND sa.is_active = TRUE
    ORDER BY sa.platform, sa.is_primary DESC, sa.created_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has connected a specific platform
CREATE OR REPLACE FUNCTION user_has_platform_connected(p_user_id UUID, p_platform VARCHAR(20))
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM social_accounts
        WHERE user_id = p_user_id
          AND platform = p_platform
          AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get primary account for a platform
CREATE OR REPLACE FUNCTION get_primary_social_account(p_user_id UUID, p_platform VARCHAR(20))
RETURNS UUID AS $$
DECLARE
    v_account_id UUID;
BEGIN
    SELECT id INTO v_account_id
    FROM social_accounts
    WHERE user_id = p_user_id
      AND platform = p_platform
      AND is_active = TRUE
    ORDER BY is_primary DESC, created_at ASC
    LIMIT 1;

    RETURN v_account_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update token after refresh
CREATE OR REPLACE FUNCTION update_social_account_token(
    p_account_id UUID,
    p_access_token TEXT,
    p_refresh_token TEXT DEFAULT NULL,
    p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE social_accounts
    SET
        access_token = p_access_token,
        refresh_token = COALESCE(p_refresh_token, refresh_token),
        access_token_expires_at = p_expires_at,
        last_verified_at = NOW(),
        updated_at = NOW()
    WHERE id = p_account_id;

    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark account as used
CREATE OR REPLACE FUNCTION mark_social_account_used(p_account_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE social_accounts
    SET last_used_at = NOW(), updated_at = NOW()
    WHERE id = p_account_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create OAuth state
CREATE OR REPLACE FUNCTION create_oauth_state(
    p_user_id UUID,
    p_platform VARCHAR(20),
    p_redirect_url VARCHAR(500) DEFAULT NULL
)
RETURNS VARCHAR(255) AS $$
DECLARE
    v_state VARCHAR(255);
BEGIN
    -- Generate random state
    v_state := encode(gen_random_bytes(32), 'hex');

    -- Insert state record (expires in 10 minutes)
    INSERT INTO oauth_states (user_id, state, platform, redirect_url, expires_at)
    VALUES (p_user_id, v_state, p_platform, p_redirect_url, NOW() + INTERVAL '10 minutes');

    RETURN v_state;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate and consume OAuth state
CREATE OR REPLACE FUNCTION validate_oauth_state(p_state VARCHAR(255))
RETURNS TABLE (
    user_id UUID,
    platform VARCHAR(20),
    redirect_url VARCHAR(500)
) AS $$
DECLARE
    v_record oauth_states%ROWTYPE;
BEGIN
    -- Get and lock the state record
    SELECT * INTO v_record
    FROM oauth_states os
    WHERE os.state = p_state
      AND os.expires_at > NOW()
      AND os.used = FALSE
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN;
    END IF;

    -- Mark as used
    UPDATE oauth_states SET used = TRUE WHERE id = v_record.id;

    -- Return the data
    RETURN QUERY SELECT v_record.user_id, v_record.platform, v_record.redirect_url;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_states ENABLE ROW LEVEL SECURITY;

-- Users can only see their own social accounts
CREATE POLICY social_accounts_user_policy ON social_accounts
    FOR ALL USING (user_id = auth.uid());

-- Users can only see their own social posts
CREATE POLICY social_posts_user_policy ON social_posts
    FOR ALL USING (user_id = auth.uid());

-- Users can only see their own OAuth states
CREATE POLICY oauth_states_user_policy ON oauth_states
    FOR ALL USING (user_id = auth.uid());

-- ============================================================================
-- 6. TRIGGERS
-- ============================================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_social_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER social_accounts_updated_at
    BEFORE UPDATE ON social_accounts
    FOR EACH ROW EXECUTE FUNCTION update_social_updated_at();

CREATE TRIGGER social_posts_updated_at
    BEFORE UPDATE ON social_posts
    FOR EACH ROW EXECUTE FUNCTION update_social_updated_at();

-- ============================================================================
-- 7. CLEANUP FUNCTION (call periodically)
-- ============================================================================

CREATE OR REPLACE FUNCTION cleanup_expired_oauth_states()
RETURNS INTEGER AS $$
DECLARE
    v_deleted INTEGER;
BEGIN
    DELETE FROM oauth_states
    WHERE expires_at < NOW() OR used = TRUE;

    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    RETURN v_deleted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- NOTES FOR IMPLEMENTATION
-- ============================================================================
--
-- LinkedIn OAuth 2.0:
--   - Scopes needed: r_liteprofile, r_emailaddress, w_member_social
--   - Token expires: 60 days (access), 365 days (refresh)
--   - Docs: https://docs.microsoft.com/en-us/linkedin/shared/authentication/
--
-- X/Twitter OAuth 2.0:
--   - Scopes needed: tweet.read, tweet.write, users.read
--   - Token expires: 2 hours (access), indefinite (refresh)
--   - Docs: https://developer.twitter.com/en/docs/authentication/oauth-2-0
--
-- Environment Variables Needed:
--   LINKEDIN_CLIENT_ID
--   LINKEDIN_CLIENT_SECRET
--   TWITTER_CLIENT_ID
--   TWITTER_CLIENT_SECRET
--   OAUTH_CALLBACK_URL (e.g., https://app.contentos.com/api/auth/callback)
--
-- ============================================================================
