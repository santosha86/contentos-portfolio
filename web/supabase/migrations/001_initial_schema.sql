-- ============================================================================
-- SM Automation (ContentOS) - Supabase Database Schema
-- Version: 1.0.0 (Phase 3 Migration)
-- Created: 2026-01-19
-- ============================================================================
--
-- This migration creates all tables required for ContentOS
-- Based on: docs/DATA_MODEL.md v2.0
--
-- Tables:
--   1. users - User accounts & authentication
--   2. user_profiles - User profile data for AI context
--   3. sessions - Active login sessions
--   4. pillars - Content themes/pillars
--   5. theme_context - Per-theme context for AI
--   6. schedule - Weekly day→pillar mapping
--   7. voice - Voice/tone configuration (key-value)
--   8. angles - Content angle templates
--   9. content_calendar - Main content table
--  10. templates - Content templates
--  11. settings - App and user settings
--  12. password_resets - Password reset tokens
--
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. USERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    persona VARCHAR(50), -- 'builder', 'thought-leader', 'career-professional'
    onboarding_step VARCHAR(50) DEFAULT 'pending', -- 'pending', 'profile', 'persona', 'themes', 'context', 'schedule', 'voice', 'completed'
    onboarding_completed BOOLEAN DEFAULT FALSE,
    email_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for email lookup
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ============================================================================
-- 2. USER PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    profession VARCHAR(255),
    industry VARCHAR(255),
    experience_years INTEGER,
    company_name VARCHAR(255),
    product_name VARCHAR(255),
    product_description TEXT,
    target_audience TEXT,
    bio TEXT,
    goals TEXT, -- JSON array
    linkedin_url VARCHAR(500),
    twitter_handle VARCHAR(100),
    website_url VARCHAR(500),
    platform_primary VARCHAR(50) DEFAULT 'linkedin', -- 'linkedin', 'twitter', 'threads', 'bluesky'
    platform_secondary VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uq_user_profiles_user_id UNIQUE (user_id)
);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);

-- ============================================================================
-- 3. SESSIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    device_info VARCHAR(255),
    ip_address VARCHAR(45),
    is_valid BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMPTZ NOT NULL,
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for session lookup
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- ============================================================================
-- 4. PILLARS TABLE (Content Themes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS pillars (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pillar_id VARCHAR(50) NOT NULL, -- e.g., 'P1', 'P2', 'build-in-public'
    name VARCHAR(255) NOT NULL,
    description TEXT,
    example_topics TEXT,
    hashtags VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_pillars_user_pillar UNIQUE (user_id, pillar_id)
);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_pillars_user_id ON pillars(user_id);

-- ============================================================================
-- 5. THEME CONTEXT TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS theme_context (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    theme_id VARCHAR(50) NOT NULL, -- References pillar_id
    question TEXT NOT NULL,
    answer TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_theme_context UNIQUE (user_id, theme_id, question)
);

-- Index for user and theme lookup
CREATE INDEX IF NOT EXISTS idx_theme_context_user_id ON theme_context(user_id);
CREATE INDEX IF NOT EXISTS idx_theme_context_theme_id ON theme_context(user_id, theme_id);

-- ============================================================================
-- 6. SCHEDULE TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS schedule (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day VARCHAR(3) NOT NULL, -- 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'
    pillar_id VARCHAR(50), -- Can be NULL or 'OFF' for day off
    angle_id VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_schedule_user_day UNIQUE (user_id, day)
);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_schedule_user_id ON schedule(user_id);

-- ============================================================================
-- 7. VOICE TABLE (Key-Value Store)
-- ============================================================================
CREATE TABLE IF NOT EXISTS voice (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key VARCHAR(100) NOT NULL, -- 'tone', 'style', 'audience', 'emoji_usage', etc.
    value TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_voice_user_key UNIQUE (user_id, key)
);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_voice_user_id ON voice(user_id);

-- ============================================================================
-- 8. ANGLES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS angles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    angle_id VARCHAR(50) NOT NULL, -- e.g., 'A1', 'story', 'howto'
    name VARCHAR(255) NOT NULL,
    description TEXT,
    guidelines TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_angles_user_angle UNIQUE (user_id, angle_id)
);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_angles_user_id ON angles(user_id);

-- ============================================================================
-- 9. CONTENT CALENDAR TABLE (Main Content)
-- ============================================================================
CREATE TABLE IF NOT EXISTS content_calendar (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id VARCHAR(100) NOT NULL, -- e.g., '2026-01-17-P1-1'
    date DATE NOT NULL,
    weekday VARCHAR(3) NOT NULL,
    pillar_id VARCHAR(50),
    angle_id VARCHAR(50),
    topic TEXT,
    hook TEXT,
    why_this_works TEXT,
    li_draft TEXT, -- LinkedIn content
    x_draft TEXT, -- Twitter/X content
    x_content_type VARCHAR(20), -- 'single', 'thread'
    status VARCHAR(20) DEFAULT 'idea', -- 'idea', 'selected', 'draft', 'ready', 'scheduled', 'published', 'archived'
    image_prompt TEXT,
    cta TEXT,
    li_typefully_id VARCHAR(100), -- Typefully draft ID for LinkedIn
    x_typefully_id VARCHAR(100), -- Typefully draft ID for Twitter
    li_url VARCHAR(500), -- Published LinkedIn post URL
    x_url VARCHAR(500), -- Published Twitter post URL
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_content_calendar_user_content UNIQUE (user_id, content_id)
);

-- Indexes for content lookup
CREATE INDEX IF NOT EXISTS idx_content_calendar_user_id ON content_calendar(user_id);
CREATE INDEX IF NOT EXISTS idx_content_calendar_date ON content_calendar(user_id, date);
CREATE INDEX IF NOT EXISTS idx_content_calendar_status ON content_calendar(user_id, status);
CREATE INDEX IF NOT EXISTS idx_content_calendar_pillar ON content_calendar(user_id, pillar_id);

-- ============================================================================
-- 10. TEMPLATES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE, -- NULL = system template
    template_id VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL, -- 'build-in-public', 'career', 'thought-leadership'
    platforms JSONB NOT NULL DEFAULT '["linkedin", "twitter"]'::jsonb,
    icon VARCHAR(50),
    fields JSONB NOT NULL DEFAULT '[]'::jsonb, -- Form fields configuration
    prompt TEXT NOT NULL, -- AI generation prompt
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for template lookup
CREATE INDEX IF NOT EXISTS idx_templates_user_id ON templates(user_id);
CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category);

-- ============================================================================
-- 11. SETTINGS TABLE (Key-Value Store)
-- ============================================================================
CREATE TABLE IF NOT EXISTS settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE, -- NULL = global default
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NOT NULL,
    setting_type VARCHAR(20) DEFAULT 'string', -- 'string', 'number', 'boolean', 'json'
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_settings_user_key UNIQUE (user_id, setting_key)
);

-- Index for settings lookup
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(setting_key);

-- ============================================================================
-- 12. PASSWORD RESETS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS password_resets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for token lookup
CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE theme_context ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice ENABLE ROW LEVEL SECURITY;
ALTER TABLE angles ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
-- Note: Service role key bypasses RLS, so server-side operations work normally

-- Users table: Users can read their own record
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- User profiles: Users can CRUD their own profile
CREATE POLICY "Users can manage own profile" ON user_profiles
    FOR ALL USING (auth.uid() = user_id);

-- Sessions: Users can view their own sessions
CREATE POLICY "Users can view own sessions" ON sessions
    FOR SELECT USING (auth.uid() = user_id);

-- Pillars: Users can CRUD their own pillars
CREATE POLICY "Users can manage own pillars" ON pillars
    FOR ALL USING (auth.uid() = user_id);

-- Theme context: Users can CRUD their own context
CREATE POLICY "Users can manage own theme context" ON theme_context
    FOR ALL USING (auth.uid() = user_id);

-- Schedule: Users can CRUD their own schedule
CREATE POLICY "Users can manage own schedule" ON schedule
    FOR ALL USING (auth.uid() = user_id);

-- Voice: Users can CRUD their own voice settings
CREATE POLICY "Users can manage own voice" ON voice
    FOR ALL USING (auth.uid() = user_id);

-- Angles: Users can CRUD their own angles
CREATE POLICY "Users can manage own angles" ON angles
    FOR ALL USING (auth.uid() = user_id);

-- Content calendar: Users can CRUD their own content
CREATE POLICY "Users can manage own content" ON content_calendar
    FOR ALL USING (auth.uid() = user_id);

-- Templates: Users can view system templates and manage their own
CREATE POLICY "Users can view system templates" ON templates
    FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Users can manage own templates" ON templates
    FOR ALL USING (auth.uid() = user_id);

-- Settings: Users can view global settings and manage their own
CREATE POLICY "Users can view global settings" ON settings
    FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Users can manage own settings" ON settings
    FOR ALL USING (auth.uid() = user_id);

-- Password resets: Users can view their own reset tokens
CREATE POLICY "Users can view own password resets" ON password_resets
    FOR SELECT USING (auth.uid() = user_id);

-- ============================================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pillars_updated_at BEFORE UPDATE ON pillars
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_theme_context_updated_at BEFORE UPDATE ON theme_context
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_schedule_updated_at BEFORE UPDATE ON schedule
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_voice_updated_at BEFORE UPDATE ON voice
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_angles_updated_at BEFORE UPDATE ON angles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_calendar_updated_at BEFORE UPDATE ON content_calendar
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_templates_updated_at BEFORE UPDATE ON templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- INSERT DEFAULT SYSTEM DATA
-- ============================================================================

-- Default global settings
INSERT INTO settings (user_id, setting_key, setting_value, setting_type, description) VALUES
    (NULL, 'claude_model', 'claude-sonnet-4-20250514', 'string', 'Claude model for AI generation'),
    (NULL, 'linkedin_max_tokens', '2000', 'number', 'Max tokens for LinkedIn content'),
    (NULL, 'twitter_max_tokens', '1000', 'number', 'Max tokens for Twitter content'),
    (NULL, 'topics_per_day', '3', 'number', 'Topic variants per day'),
    (NULL, 'max_days_ahead', '21', 'number', 'Max days for topic generation (3 weeks)'),
    (NULL, 'default_generation_days', '7', 'number', 'Default days to generate'),
    (NULL, 'default_post_time', '10:00', 'string', 'Default posting time')
ON CONFLICT (user_id, setting_key) DO NOTHING;

-- Default system templates (Build-in-Public)
INSERT INTO templates (user_id, template_id, name, description, category, platforms, icon, fields, prompt, sort_order) VALUES
    (NULL, 'launch', 'Launch Announcement', 'Announce your product launch to the world', 'build-in-public', '["linkedin", "twitter"]', 'Rocket',
     '[{"name":"productName","label":"Product Name","type":"input","placeholder":"e.g., ContentOS"},{"name":"tagline","label":"Tagline","type":"input","placeholder":"One-line description"},{"name":"features","label":"Key Features","type":"textarea","placeholder":"Main features (one per line)"},{"name":"link","label":"Link","type":"input","placeholder":"https://..."}]',
     'Write an exciting launch announcement for {productName}. Tagline: {tagline}. Key features: {features}. Link: {link}. Make it personal, share the journey, and create excitement.',
     1),
    (NULL, 'milestone', 'Milestone Celebration', 'Celebrate a product or business milestone', 'build-in-public', '["linkedin", "twitter"]', 'Trophy',
     '[{"name":"milestone","label":"Milestone","type":"input","placeholder":"e.g., 1000 users, $10K MRR"},{"name":"timeframe","label":"Timeframe","type":"input","placeholder":"e.g., in 6 months"},{"name":"keyLearnings","label":"Key Learnings","type":"textarea","placeholder":"What you learned along the way"}]',
     'Write a milestone celebration post for reaching {milestone} in {timeframe}. Key learnings: {keyLearnings}. Be humble but proud, share specific insights.',
     2),
    (NULL, 'weekly-update', 'Weekly Update', 'Share your weekly building progress', 'build-in-public', '["linkedin", "twitter"]', 'Calendar',
     '[{"name":"weekNumber","label":"Week Number","type":"input","placeholder":"e.g., Week 12"},{"name":"shipped","label":"What I Shipped","type":"textarea","placeholder":"Features, fixes, improvements"},{"name":"learned","label":"What I Learned","type":"textarea","placeholder":"Insights and lessons"},{"name":"nextWeek","label":"Next Week Goals","type":"textarea","placeholder":"What''s coming"}]',
     'Write a weekly building update for {weekNumber}. Shipped: {shipped}. Learned: {learned}. Next week: {nextWeek}. Keep it real and engaging.',
     3),
    (NULL, 'failure', 'Failure/Learning', 'Share a failure and what you learned', 'build-in-public', '["linkedin", "twitter"]', 'AlertTriangle',
     '[{"name":"failure","label":"What Failed","type":"textarea","placeholder":"What went wrong"},{"name":"context","label":"Context","type":"textarea","placeholder":"What were you trying to do"},{"name":"lesson","label":"Lesson Learned","type":"textarea","placeholder":"What you''ll do differently"}]',
     'Write an honest post about a failure. What failed: {failure}. Context: {context}. Lesson: {lesson}. Be vulnerable but constructive.',
     4),
    (NULL, 'mrr-update', 'MRR/Revenue Update', 'Share your revenue progress transparently', 'build-in-public', '["linkedin", "twitter"]', 'DollarSign',
     '[{"name":"currentMRR","label":"Current MRR","type":"input","placeholder":"e.g., $5,000"},{"name":"growth","label":"Growth","type":"input","placeholder":"e.g., +20% MoM"},{"name":"insights","label":"Key Insights","type":"textarea","placeholder":"What drove the growth or challenges"}]',
     'Write an MRR update post. Current MRR: {currentMRR}. Growth: {growth}. Insights: {insights}. Be transparent and share actionable insights.',
     5),
    (NULL, 'feature', 'Feature Announcement', 'Announce a new feature or improvement', 'build-in-public', '["linkedin", "twitter"]', 'Sparkles',
     '[{"name":"featureName","label":"Feature Name","type":"input","placeholder":"e.g., AI Content Generation"},{"name":"problem","label":"Problem Solved","type":"textarea","placeholder":"What problem does it solve"},{"name":"howItWorks","label":"How It Works","type":"textarea","placeholder":"Brief explanation"}]',
     'Write a feature announcement for {featureName}. Problem solved: {problem}. How it works: {howItWorks}. Show excitement and practical value.',
     6)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
--
-- Next steps:
-- 1. Run this SQL in Supabase SQL Editor (Dashboard → SQL Editor)
-- 2. Verify tables created: SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
-- 3. Test RLS policies
-- 4. Create lib/supabase-db.ts for database operations
-- 5. Migrate data from Google Sheets if needed
--
-- ============================================================================
