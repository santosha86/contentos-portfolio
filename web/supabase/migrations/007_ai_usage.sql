-- ============================================================================
-- SM Automation (ContentOS) - AI Usage Tracking
-- Version: 1.0.0
-- Created: 2026-02-18
-- ============================================================================
--
-- Tracks AI API usage for:
--   - Cost monitoring and alerts
--   - Per-user rate limiting
--   - Usage analytics
--
-- ============================================================================

-- ============================================================================
-- 1. AI USAGE TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Request details
    endpoint VARCHAR(100) NOT NULL,        -- e.g., 'generate/content', 'voice/analyze'
    model VARCHAR(50) NOT NULL,            -- e.g., 'claude-sonnet-4-20250514'

    -- Token tracking
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER GENERATED ALWAYS AS (input_tokens + output_tokens) STORED,

    -- Cost tracking (in USD cents for precision)
    cost_cents INTEGER NOT NULL DEFAULT 0,

    -- Request metadata
    request_id VARCHAR(100),               -- For correlation/debugging
    duration_ms INTEGER,                   -- Request duration
    success BOOLEAN NOT NULL DEFAULT TRUE,
    error_message TEXT,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_id ON ai_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_created_at ON ai_usage(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date ON ai_usage(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_endpoint ON ai_usage(endpoint);

-- ============================================================================
-- 2. AI RATE LIMITS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Rate limit configuration (overrides defaults)
    requests_per_minute INTEGER DEFAULT 10,
    requests_per_hour INTEGER DEFAULT 100,
    requests_per_day INTEGER DEFAULT 500,
    tokens_per_day INTEGER DEFAULT 100000,
    cost_cents_per_day INTEGER DEFAULT 500,  -- $5/day default

    -- Current usage tracking (reset daily)
    current_day_requests INTEGER DEFAULT 0,
    current_day_tokens INTEGER DEFAULT 0,
    current_day_cost_cents INTEGER DEFAULT 0,
    last_reset_at TIMESTAMPTZ DEFAULT NOW(),

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT uq_ai_rate_limits_user UNIQUE (user_id)
);

-- ============================================================================
-- 3. HELPER FUNCTIONS
-- ============================================================================

-- Get user's AI usage for a time period
CREATE OR REPLACE FUNCTION get_ai_usage_summary(
    p_user_id UUID,
    p_start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '24 hours',
    p_end_date TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TABLE (
    total_requests BIGINT,
    total_input_tokens BIGINT,
    total_output_tokens BIGINT,
    total_tokens BIGINT,
    total_cost_cents BIGINT,
    avg_duration_ms NUMERIC,
    success_rate NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*)::BIGINT AS total_requests,
        COALESCE(SUM(input_tokens), 0)::BIGINT AS total_input_tokens,
        COALESCE(SUM(output_tokens), 0)::BIGINT AS total_output_tokens,
        COALESCE(SUM(input_tokens + output_tokens), 0)::BIGINT AS total_tokens,
        COALESCE(SUM(cost_cents), 0)::BIGINT AS total_cost_cents,
        COALESCE(AVG(duration_ms), 0)::NUMERIC AS avg_duration_ms,
        CASE
            WHEN COUNT(*) > 0 THEN
                (COUNT(*) FILTER (WHERE success = TRUE)::NUMERIC / COUNT(*)::NUMERIC * 100)
            ELSE 100
        END AS success_rate
    FROM ai_usage
    WHERE user_id = p_user_id
      AND created_at >= p_start_date
      AND created_at < p_end_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user is rate limited
CREATE OR REPLACE FUNCTION check_ai_rate_limit(
    p_user_id UUID,
    p_check_type VARCHAR DEFAULT 'request'  -- 'request', 'tokens', 'cost'
)
RETURNS TABLE (
    is_limited BOOLEAN,
    reason TEXT,
    current_value BIGINT,
    limit_value INTEGER,
    reset_at TIMESTAMPTZ
) AS $$
DECLARE
    v_limits ai_rate_limits%ROWTYPE;
    v_hour_requests BIGINT;
    v_minute_requests BIGINT;
    v_day_start TIMESTAMPTZ;
BEGIN
    -- Get or create rate limits for user
    SELECT * INTO v_limits FROM ai_rate_limits WHERE user_id = p_user_id;

    IF NOT FOUND THEN
        -- Create default limits
        INSERT INTO ai_rate_limits (user_id)
        VALUES (p_user_id)
        RETURNING * INTO v_limits;
    END IF;

    -- Check if we need to reset daily counters
    v_day_start := DATE_TRUNC('day', NOW());
    IF v_limits.last_reset_at < v_day_start THEN
        UPDATE ai_rate_limits
        SET current_day_requests = 0,
            current_day_tokens = 0,
            current_day_cost_cents = 0,
            last_reset_at = NOW()
        WHERE user_id = p_user_id
        RETURNING * INTO v_limits;
    END IF;

    -- Count requests in last hour/minute
    SELECT COUNT(*) INTO v_hour_requests
    FROM ai_usage
    WHERE user_id = p_user_id
      AND created_at > NOW() - INTERVAL '1 hour';

    SELECT COUNT(*) INTO v_minute_requests
    FROM ai_usage
    WHERE user_id = p_user_id
      AND created_at > NOW() - INTERVAL '1 minute';

    -- Check limits based on type
    IF p_check_type = 'request' THEN
        -- Check per-minute limit
        IF v_minute_requests >= v_limits.requests_per_minute THEN
            RETURN QUERY SELECT
                TRUE,
                'Rate limit exceeded: too many requests per minute'::TEXT,
                v_minute_requests,
                v_limits.requests_per_minute,
                NOW() + INTERVAL '1 minute';
            RETURN;
        END IF;

        -- Check per-hour limit
        IF v_hour_requests >= v_limits.requests_per_hour THEN
            RETURN QUERY SELECT
                TRUE,
                'Rate limit exceeded: too many requests per hour'::TEXT,
                v_hour_requests,
                v_limits.requests_per_hour,
                NOW() + INTERVAL '1 hour';
            RETURN;
        END IF;

        -- Check per-day limit
        IF v_limits.current_day_requests >= v_limits.requests_per_day THEN
            RETURN QUERY SELECT
                TRUE,
                'Rate limit exceeded: daily request limit reached'::TEXT,
                v_limits.current_day_requests::BIGINT,
                v_limits.requests_per_day,
                v_day_start + INTERVAL '1 day';
            RETURN;
        END IF;
    ELSIF p_check_type = 'tokens' THEN
        IF v_limits.current_day_tokens >= v_limits.tokens_per_day THEN
            RETURN QUERY SELECT
                TRUE,
                'Rate limit exceeded: daily token limit reached'::TEXT,
                v_limits.current_day_tokens::BIGINT,
                v_limits.tokens_per_day,
                v_day_start + INTERVAL '1 day';
            RETURN;
        END IF;
    ELSIF p_check_type = 'cost' THEN
        IF v_limits.current_day_cost_cents >= v_limits.cost_cents_per_day THEN
            RETURN QUERY SELECT
                TRUE,
                'Rate limit exceeded: daily cost limit reached'::TEXT,
                v_limits.current_day_cost_cents::BIGINT,
                v_limits.cost_cents_per_day,
                v_day_start + INTERVAL '1 day';
            RETURN;
        END IF;
    END IF;

    -- Not rate limited
    RETURN QUERY SELECT FALSE, NULL::TEXT, 0::BIGINT, 0, NULL::TIMESTAMPTZ;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Record AI usage and update rate limit counters
CREATE OR REPLACE FUNCTION record_ai_usage(
    p_user_id UUID,
    p_endpoint VARCHAR,
    p_model VARCHAR,
    p_input_tokens INTEGER,
    p_output_tokens INTEGER,
    p_cost_cents INTEGER,
    p_duration_ms INTEGER DEFAULT NULL,
    p_request_id VARCHAR DEFAULT NULL,
    p_success BOOLEAN DEFAULT TRUE,
    p_error_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_usage_id UUID;
BEGIN
    -- Insert usage record
    INSERT INTO ai_usage (
        user_id, endpoint, model,
        input_tokens, output_tokens, cost_cents,
        duration_ms, request_id, success, error_message
    )
    VALUES (
        p_user_id, p_endpoint, p_model,
        p_input_tokens, p_output_tokens, p_cost_cents,
        p_duration_ms, p_request_id, p_success, p_error_message
    )
    RETURNING id INTO v_usage_id;

    -- Update daily counters
    INSERT INTO ai_rate_limits (user_id, current_day_requests, current_day_tokens, current_day_cost_cents)
    VALUES (p_user_id, 1, p_input_tokens + p_output_tokens, p_cost_cents)
    ON CONFLICT (user_id) DO UPDATE SET
        current_day_requests = ai_rate_limits.current_day_requests + 1,
        current_day_tokens = ai_rate_limits.current_day_tokens + EXCLUDED.current_day_tokens,
        current_day_cost_cents = ai_rate_limits.current_day_cost_cents + EXCLUDED.current_day_cost_cents,
        updated_at = NOW();

    RETURN v_usage_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_rate_limits ENABLE ROW LEVEL SECURITY;

-- Users can see their own usage
CREATE POLICY "Users view own AI usage" ON ai_usage
    FOR SELECT USING (user_id = auth.uid() OR auth.role() = 'service_role');

-- Service role can manage all usage records
CREATE POLICY "Service role manages AI usage" ON ai_usage
    FOR ALL USING (auth.role() = 'service_role');

-- Users can see their own rate limits
CREATE POLICY "Users view own rate limits" ON ai_rate_limits
    FOR SELECT USING (user_id = auth.uid() OR auth.role() = 'service_role');

-- Service role can manage rate limits
CREATE POLICY "Service role manages rate limits" ON ai_rate_limits
    FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- 5. ADMIN VIEW
-- ============================================================================

-- View for admin dashboard
CREATE OR REPLACE VIEW ai_usage_daily_summary AS
SELECT
    DATE_TRUNC('day', created_at) AS day,
    user_id,
    endpoint,
    COUNT(*) AS request_count,
    SUM(input_tokens) AS total_input_tokens,
    SUM(output_tokens) AS total_output_tokens,
    SUM(cost_cents) AS total_cost_cents,
    AVG(duration_ms)::INTEGER AS avg_duration_ms,
    COUNT(*) FILTER (WHERE success = TRUE) AS successful_requests,
    COUNT(*) FILTER (WHERE success = FALSE) AS failed_requests
FROM ai_usage
GROUP BY DATE_TRUNC('day', created_at), user_id, endpoint
ORDER BY day DESC, total_cost_cents DESC;
