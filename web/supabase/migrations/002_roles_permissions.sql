-- ============================================================================
-- SM Automation (ContentOS) - Roles & Permissions Schema
-- Version: 1.0.0 (Phase 3 - RBAC)
-- Created: 2026-01-22
-- ============================================================================
--
-- This migration adds Role-Based Access Control (RBAC) to ContentOS
--
-- New Tables:
--   1. roles - Predefined user roles
--   2. permissions - Permission definitions
--   3. role_permissions - Role-to-permission mapping
--   4. user_roles - User-to-role assignment
--
-- Roles:
--   - admin: Full system access, user management
--   - user: Standard user, own content only
--   - team_member: Shared workspace access
--   - viewer: Read-only access
--
-- ============================================================================

-- ============================================================================
-- 1. ROLES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system BOOLEAN DEFAULT FALSE, -- System roles cannot be deleted
    priority INTEGER DEFAULT 0, -- Higher = more privileges (for role hierarchy)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default roles
INSERT INTO roles (name, display_name, description, is_system, priority) VALUES
    ('admin', 'Administrator', 'Full system access including user management, settings, and billing', TRUE, 100),
    ('user', 'User', 'Standard user with access to own content and settings', TRUE, 50),
    ('team_member', 'Team Member', 'Shared workspace access for team collaboration', TRUE, 40),
    ('viewer', 'Viewer', 'Read-only access to shared content', TRUE, 10)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- 2. PERMISSIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(150) NOT NULL,
    description TEXT,
    resource VARCHAR(50) NOT NULL, -- e.g., 'content', 'users', 'settings'
    action VARCHAR(50) NOT NULL, -- e.g., 'create', 'read', 'update', 'delete'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert permission definitions
-- Content permissions
INSERT INTO permissions (name, display_name, description, resource, action) VALUES
    ('content:create', 'Create Content', 'Create new content items', 'content', 'create'),
    ('content:read', 'Read Content', 'View content items', 'content', 'read'),
    ('content:read_own', 'Read Own Content', 'View own content only', 'content', 'read_own'),
    ('content:update', 'Update Content', 'Edit content items', 'content', 'update'),
    ('content:update_own', 'Update Own Content', 'Edit own content only', 'content', 'update_own'),
    ('content:delete', 'Delete Content', 'Delete content items', 'content', 'delete'),
    ('content:delete_own', 'Delete Own Content', 'Delete own content only', 'content', 'delete_own'),
    ('content:publish', 'Publish Content', 'Schedule and publish content', 'content', 'publish'),
    ('content:publish_own', 'Publish Own Content', 'Schedule and publish own content', 'content', 'publish_own'),

    -- User management permissions
    ('users:create', 'Create Users', 'Create new user accounts', 'users', 'create'),
    ('users:read', 'Read Users', 'View all user accounts', 'users', 'read'),
    ('users:update', 'Update Users', 'Edit user accounts', 'users', 'update'),
    ('users:delete', 'Delete Users', 'Delete user accounts', 'users', 'delete'),
    ('users:manage_roles', 'Manage User Roles', 'Assign and remove user roles', 'users', 'manage_roles'),

    -- Profile permissions
    ('profile:read', 'Read Profile', 'View own profile', 'profile', 'read'),
    ('profile:update', 'Update Profile', 'Edit own profile', 'profile', 'update'),

    -- Pillars/Themes permissions
    ('pillars:create', 'Create Pillars', 'Create content themes', 'pillars', 'create'),
    ('pillars:read', 'Read Pillars', 'View content themes', 'pillars', 'read'),
    ('pillars:update', 'Update Pillars', 'Edit content themes', 'pillars', 'update'),
    ('pillars:delete', 'Delete Pillars', 'Delete content themes', 'pillars', 'delete'),

    -- Schedule permissions
    ('schedule:read', 'Read Schedule', 'View content schedule', 'schedule', 'read'),
    ('schedule:update', 'Update Schedule', 'Edit content schedule', 'schedule', 'update'),

    -- Voice/Settings permissions
    ('voice:read', 'Read Voice Settings', 'View voice configuration', 'voice', 'read'),
    ('voice:update', 'Update Voice Settings', 'Edit voice configuration', 'voice', 'update'),

    -- System settings permissions
    ('settings:read', 'Read Settings', 'View system settings', 'settings', 'read'),
    ('settings:update', 'Update Settings', 'Edit system settings', 'settings', 'update'),
    ('settings:read_global', 'Read Global Settings', 'View global app settings', 'settings', 'read_global'),
    ('settings:update_global', 'Update Global Settings', 'Edit global app settings', 'settings', 'update_global'),

    -- Templates permissions
    ('templates:read', 'Read Templates', 'View content templates', 'templates', 'read'),
    ('templates:create', 'Create Templates', 'Create custom templates', 'templates', 'create'),
    ('templates:update', 'Update Templates', 'Edit templates', 'templates', 'update'),
    ('templates:delete', 'Delete Templates', 'Delete templates', 'templates', 'delete'),
    ('templates:manage_system', 'Manage System Templates', 'Manage system-wide templates', 'templates', 'manage_system'),

    -- Analytics permissions
    ('analytics:read', 'Read Analytics', 'View own analytics', 'analytics', 'read'),
    ('analytics:read_all', 'Read All Analytics', 'View all user analytics', 'analytics', 'read_all'),

    -- Team/Workspace permissions
    ('team:invite', 'Invite Team Members', 'Invite users to team workspace', 'team', 'invite'),
    ('team:remove', 'Remove Team Members', 'Remove users from team', 'team', 'remove'),
    ('team:manage', 'Manage Team', 'Full team management access', 'team', 'manage')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- 3. ROLE_PERMISSIONS TABLE (Many-to-Many)
-- ============================================================================
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_role_permission UNIQUE (role_id, permission_id)
);

-- Index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);

-- ============================================================================
-- 4. USER_ROLES TABLE (Many-to-Many with context)
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ, -- NULL = never expires
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT, -- Reason for assignment

    CONSTRAINT uq_user_role UNIQUE (user_id, role_id)
);

-- Indexes for user role lookups
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_active ON user_roles(user_id, is_active);

-- ============================================================================
-- 5. ASSIGN PERMISSIONS TO ROLES
-- ============================================================================

-- Admin role: All permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- User role: Own content, own profile, own settings
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'user'
AND p.name IN (
    'content:create',
    'content:read_own',
    'content:update_own',
    'content:delete_own',
    'content:publish_own',
    'profile:read',
    'profile:update',
    'pillars:create',
    'pillars:read',
    'pillars:update',
    'pillars:delete',
    'schedule:read',
    'schedule:update',
    'voice:read',
    'voice:update',
    'settings:read',
    'settings:update',
    'templates:read',
    'templates:create',
    'analytics:read'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Team Member role: Shared content access
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'team_member'
AND p.name IN (
    'content:create',
    'content:read',
    'content:update',
    'content:publish',
    'profile:read',
    'profile:update',
    'pillars:read',
    'schedule:read',
    'voice:read',
    'settings:read',
    'templates:read',
    'analytics:read'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Viewer role: Read-only access
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'viewer'
AND p.name IN (
    'content:read',
    'profile:read',
    'pillars:read',
    'schedule:read',
    'voice:read',
    'templates:read',
    'analytics:read'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ============================================================================
-- 6. ADD role COLUMN TO users TABLE
-- ============================================================================
-- Add default_role column for primary role (legacy support)
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'user';

-- Update existing users to have 'user' role
UPDATE users SET role = 'user' WHERE role IS NULL;

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Roles: Anyone can read roles
CREATE POLICY "Anyone can view roles" ON roles
    FOR SELECT USING (TRUE);

-- Permissions: Anyone can read permissions
CREATE POLICY "Anyone can view permissions" ON permissions
    FOR SELECT USING (TRUE);

-- Role permissions: Anyone can read
CREATE POLICY "Anyone can view role permissions" ON role_permissions
    FOR SELECT USING (TRUE);

-- User roles: Users can view their own roles, admins can view all
CREATE POLICY "Users can view own roles" ON user_roles
    FOR SELECT USING (
        auth.uid() = user_id
        OR EXISTS (
            SELECT 1 FROM user_roles ur
            JOIN roles r ON ur.role_id = r.id
            WHERE ur.user_id = auth.uid()
            AND r.name = 'admin'
            AND ur.is_active = TRUE
        )
    );

-- Only admins can modify user roles
CREATE POLICY "Admins can manage user roles" ON user_roles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_roles ur
            JOIN roles r ON ur.role_id = r.id
            WHERE ur.user_id = auth.uid()
            AND r.name = 'admin'
            AND ur.is_active = TRUE
        )
    );

-- ============================================================================
-- 8. HELPER FUNCTIONS
-- ============================================================================

-- Function to check if user has a specific role
CREATE OR REPLACE FUNCTION user_has_role(p_user_id UUID, p_role_name VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.user_id = p_user_id
        AND r.name = p_role_name
        AND ur.is_active = TRUE
        AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has a specific permission
CREATE OR REPLACE FUNCTION user_has_permission(p_user_id UUID, p_permission_name VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_roles ur
        JOIN role_permissions rp ON ur.role_id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE ur.user_id = p_user_id
        AND p.name = p_permission_name
        AND ur.is_active = TRUE
        AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get all permissions for a user
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id UUID)
RETURNS TABLE(permission_name VARCHAR, resource VARCHAR, action VARCHAR) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT p.name, p.resource, p.action
    FROM user_roles ur
    JOIN role_permissions rp ON ur.role_id = rp.role_id
    JOIN permissions p ON rp.permission_id = p.id
    WHERE ur.user_id = p_user_id
    AND ur.is_active = TRUE
    AND (ur.expires_at IS NULL OR ur.expires_at > NOW());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get all roles for a user
CREATE OR REPLACE FUNCTION get_user_roles(p_user_id UUID)
RETURNS TABLE(role_name VARCHAR, display_name VARCHAR, priority INTEGER) AS $$
BEGIN
    RETURN QUERY
    SELECT r.name, r.display_name, r.priority
    FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.user_id = p_user_id
    AND ur.is_active = TRUE
    AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
    ORDER BY r.priority DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 9. TRIGGERS
-- ============================================================================

-- Auto-assign 'user' role to new users
CREATE OR REPLACE FUNCTION assign_default_role()
RETURNS TRIGGER AS $$
DECLARE
    default_role_id UUID;
BEGIN
    SELECT id INTO default_role_id FROM roles WHERE name = 'user';

    INSERT INTO user_roles (user_id, role_id, notes)
    VALUES (NEW.id, default_role_id, 'Auto-assigned on registration')
    ON CONFLICT (user_id, role_id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_assign_default_role
    AFTER INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION assign_default_role();

-- Update role updated_at timestamp
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 10. MIGRATE EXISTING USERS
-- ============================================================================
-- Assign 'user' role to all existing users who don't have any role yet
INSERT INTO user_roles (user_id, role_id, notes)
SELECT u.id, r.id, 'Migrated from Phase 2'
FROM users u
CROSS JOIN roles r
WHERE r.name = 'user'
AND NOT EXISTS (
    SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id
)
ON CONFLICT (user_id, role_id) DO NOTHING;

-- ============================================================================
-- 11. LOGIN RATE LIMITING TABLE (Security Enhancement)
-- ============================================================================
-- Tracks login attempts for rate limiting (per Architecture Review 2.1)

CREATE TABLE IF NOT EXISTS login_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45), -- IPv6 compatible
    user_agent TEXT,
    success BOOLEAN NOT NULL DEFAULT FALSE,
    attempted_at TIMESTAMPTZ DEFAULT NOW(),

    -- Index for efficient lookups
    CONSTRAINT idx_login_attempts_email_time
        CHECK (attempted_at IS NOT NULL)
);

-- Index for rate limit queries
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_attempts_time ON login_attempts(attempted_at);

-- Function to check if login is rate limited
-- Returns TRUE if rate limited (too many attempts)
CREATE OR REPLACE FUNCTION is_login_rate_limited(
    p_email VARCHAR,
    p_ip_address VARCHAR DEFAULT NULL,
    p_max_attempts INTEGER DEFAULT 5,
    p_window_minutes INTEGER DEFAULT 15
)
RETURNS BOOLEAN AS $$
DECLARE
    attempt_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO attempt_count
    FROM login_attempts
    WHERE (email = p_email OR (p_ip_address IS NOT NULL AND ip_address = p_ip_address))
    AND success = FALSE
    AND attempted_at > NOW() - (p_window_minutes || ' minutes')::INTERVAL;

    RETURN attempt_count >= p_max_attempts;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to record login attempt
CREATE OR REPLACE FUNCTION record_login_attempt(
    p_email VARCHAR,
    p_success BOOLEAN,
    p_ip_address VARCHAR DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO login_attempts (email, ip_address, user_agent, success)
    VALUES (p_email, p_ip_address, p_user_agent, p_success);

    -- Clean up old attempts (older than 24 hours)
    DELETE FROM login_attempts
    WHERE attempted_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clear login attempts (after successful login)
CREATE OR REPLACE FUNCTION clear_login_attempts(p_email VARCHAR)
RETURNS VOID AS $$
BEGIN
    DELETE FROM login_attempts
    WHERE email = p_email
    AND attempted_at > NOW() - INTERVAL '15 minutes';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 12. PERMISSION CACHE TABLE (Performance Enhancement)
-- ============================================================================
-- Caches user permissions to avoid repeated joins (per Architecture Review 7)

CREATE TABLE IF NOT EXISTS user_permission_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permissions TEXT[] NOT NULL, -- Array of permission names
    roles TEXT[] NOT NULL, -- Array of role names
    cached_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '5 minutes',

    CONSTRAINT uq_user_permission_cache UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_permission_cache_user ON user_permission_cache(user_id);
CREATE INDEX IF NOT EXISTS idx_permission_cache_expires ON user_permission_cache(expires_at);

-- Function to get or refresh permission cache
CREATE OR REPLACE FUNCTION get_cached_permissions(p_user_id UUID)
RETURNS TABLE(permissions TEXT[], roles TEXT[]) AS $$
DECLARE
    cached_record RECORD;
BEGIN
    -- Try to get from cache
    SELECT upc.permissions, upc.roles, upc.expires_at INTO cached_record
    FROM user_permission_cache upc
    WHERE upc.user_id = p_user_id
    AND upc.expires_at > NOW();

    -- If cache hit, return cached data
    IF FOUND THEN
        RETURN QUERY SELECT cached_record.permissions, cached_record.roles;
        RETURN;
    END IF;

    -- Cache miss or expired - rebuild cache
    DELETE FROM user_permission_cache WHERE user_id = p_user_id;

    INSERT INTO user_permission_cache (user_id, permissions, roles)
    SELECT
        p_user_id,
        ARRAY(SELECT DISTINCT p.name FROM get_user_permissions(p_user_id) p),
        ARRAY(SELECT DISTINCT r.role_name FROM get_user_roles(p_user_id) r);

    -- Return fresh data
    RETURN QUERY
    SELECT upc.permissions, upc.roles
    FROM user_permission_cache upc
    WHERE upc.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to invalidate permission cache (call when roles change)
CREATE OR REPLACE FUNCTION invalidate_permission_cache(p_user_id UUID DEFAULT NULL)
RETURNS VOID AS $$
BEGIN
    IF p_user_id IS NULL THEN
        -- Invalidate all caches
        DELETE FROM user_permission_cache;
    ELSE
        -- Invalidate specific user
        DELETE FROM user_permission_cache WHERE user_id = p_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to invalidate cache when user_roles changes
CREATE OR REPLACE FUNCTION trigger_invalidate_permission_cache()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM invalidate_permission_cache(OLD.user_id);
    ELSE
        PERFORM invalidate_permission_cache(NEW.user_id);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER invalidate_cache_on_role_change
    AFTER INSERT OR UPDATE OR DELETE ON user_roles
    FOR EACH ROW
    EXECUTE FUNCTION trigger_invalidate_permission_cache();

-- ============================================================================
-- 13. SESSION TOKEN ROTATION SUPPORT (Security Enhancement)
-- ============================================================================
-- Add columns for session token rotation (per Architecture Review 2.1)

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS
    previous_token_hash VARCHAR(255);

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS
    rotated_at TIMESTAMPTZ;

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS
    rotation_count INTEGER DEFAULT 0;

-- Function to rotate session token
CREATE OR REPLACE FUNCTION rotate_session_token(
    p_old_token_hash VARCHAR,
    p_new_token_hash VARCHAR
)
RETURNS BOOLEAN AS $$
DECLARE
    session_record RECORD;
BEGIN
    -- Find the session
    SELECT * INTO session_record
    FROM sessions
    WHERE token_hash = p_old_token_hash
    AND is_valid = TRUE
    AND expires_at > NOW();

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    -- Rotate the token
    UPDATE sessions
    SET
        previous_token_hash = token_hash,
        token_hash = p_new_token_hash,
        rotated_at = NOW(),
        rotation_count = COALESCE(rotation_count, 0) + 1
    WHERE id = session_record.id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 14. AUDIT LOG TABLE (Security Enhancement)
-- ============================================================================
-- Track security-related events for compliance

CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL, -- e.g., 'login', 'logout', 'role_change', 'permission_denied'
    resource VARCHAR(100), -- e.g., 'user', 'content', 'settings'
    resource_id VARCHAR(255), -- ID of affected resource
    details JSONB, -- Additional context
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_log_time ON audit_log(created_at);

-- Function to log audit events
CREATE OR REPLACE FUNCTION log_audit_event(
    p_user_id UUID,
    p_action VARCHAR,
    p_resource VARCHAR DEFAULT NULL,
    p_resource_id VARCHAR DEFAULT NULL,
    p_details JSONB DEFAULT NULL,
    p_ip_address VARCHAR DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    new_id UUID;
BEGIN
    INSERT INTO audit_log (user_id, action, resource, resource_id, details, ip_address, user_agent)
    VALUES (p_user_id, p_action, p_resource, p_resource_id, p_details, p_ip_address, p_user_agent)
    RETURNING id INTO new_id;

    RETURN new_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
--
-- Tables Created:
--   1. roles - User roles (admin, user, team_member, viewer)
--   2. permissions - Permission definitions (40+ permissions)
--   3. role_permissions - Role-to-permission mapping
--   4. user_roles - User-to-role assignments
--   5. login_attempts - Rate limiting for login (NEW)
--   6. user_permission_cache - Cached permissions (NEW)
--   7. audit_log - Security audit trail (NEW)
--
-- Functions Created:
--   - user_has_role(user_id, role_name)
--   - user_has_permission(user_id, permission_name)
--   - get_user_permissions(user_id)
--   - get_user_roles(user_id)
--   - is_login_rate_limited(email, ip, max_attempts, window_minutes)
--   - record_login_attempt(email, success, ip, user_agent)
--   - clear_login_attempts(email)
--   - get_cached_permissions(user_id)
--   - invalidate_permission_cache(user_id)
--   - rotate_session_token(old_hash, new_hash)
--   - log_audit_event(user_id, action, resource, resource_id, details, ip, user_agent)
--
-- Usage examples:
--
-- Check if user is admin:
--   SELECT user_has_role('user-uuid', 'admin');
--
-- Check if user can create content:
--   SELECT user_has_permission('user-uuid', 'content:create');
--
-- Check rate limit before login:
--   SELECT is_login_rate_limited('user@example.com', '192.168.1.1');
--
-- Get cached permissions (faster):
--   SELECT * FROM get_cached_permissions('user-uuid');
--
-- Log security event:
--   SELECT log_audit_event('user-uuid', 'login', NULL, NULL, '{"method": "password"}'::jsonb);
--
-- ============================================================================
