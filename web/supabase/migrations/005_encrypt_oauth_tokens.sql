-- ============================================================================
-- SM Automation (ContentOS) - OAuth Token Encryption Migration
-- Version: 1.0.0
-- Created: 2026-02-18
-- ============================================================================
--
-- This migration prepares the social_accounts table for encrypted OAuth tokens.
--
-- IMPORTANT: This is a structural migration only.
-- Actual encryption happens at the APPLICATION LAYER using AES-256-GCM.
-- The encryption key (TOKEN_ENCRYPTION_KEY) stays in the application environment,
-- never in the database - this prevents a database breach from exposing tokens.
--
-- Migration Steps:
--   1. Add encrypted token columns (access_token_encrypted, refresh_token_encrypted)
--   2. Add a flag to track migration status
--   3. Create a helper view for monitoring migration progress
--
-- Post-Migration Steps (to be done in application):
--   1. Deploy app with encryption enabled
--   2. Run token migration script to encrypt existing plaintext tokens
--   3. Verify all tokens are encrypted
--   4. Drop plaintext columns (005b_remove_plaintext_tokens.sql)
--
-- ============================================================================

-- ============================================================================
-- 1. ADD ENCRYPTED TOKEN COLUMNS
-- ============================================================================

-- Add columns for encrypted tokens
-- These store base64(IV + ciphertext + authTag) from AES-256-GCM encryption
ALTER TABLE social_accounts
ADD COLUMN IF NOT EXISTS access_token_encrypted TEXT,
ADD COLUMN IF NOT EXISTS refresh_token_encrypted TEXT,
ADD COLUMN IF NOT EXISTS tokens_encrypted_at TIMESTAMPTZ;

-- Comment explaining the encryption
COMMENT ON COLUMN social_accounts.access_token_encrypted IS
    'AES-256-GCM encrypted access token. Format: base64(IV + ciphertext + authTag). Decrypted by application.';

COMMENT ON COLUMN social_accounts.refresh_token_encrypted IS
    'AES-256-GCM encrypted refresh token. Format: base64(IV + ciphertext + authTag). Decrypted by application.';

COMMENT ON COLUMN social_accounts.tokens_encrypted_at IS
    'Timestamp when tokens were encrypted. NULL means tokens are still plaintext.';

-- ============================================================================
-- 2. CREATE MONITORING VIEW
-- ============================================================================

-- View to monitor token encryption migration progress
CREATE OR REPLACE VIEW social_accounts_encryption_status AS
SELECT
    COUNT(*) AS total_accounts,
    COUNT(tokens_encrypted_at) AS encrypted_accounts,
    COUNT(*) - COUNT(tokens_encrypted_at) AS plaintext_accounts,
    CASE
        WHEN COUNT(*) = 0 THEN 100
        ELSE ROUND((COUNT(tokens_encrypted_at)::NUMERIC / COUNT(*)) * 100, 2)
    END AS encryption_percentage,
    MIN(tokens_encrypted_at) AS first_encrypted_at,
    MAX(tokens_encrypted_at) AS last_encrypted_at
FROM social_accounts
WHERE is_active = TRUE;

-- ============================================================================
-- 3. UPDATE HELPER FUNCTIONS FOR ENCRYPTED TOKENS
-- ============================================================================

-- Update the token update function to handle both encrypted and plaintext
-- During migration, the application will write to both columns
CREATE OR REPLACE FUNCTION update_social_account_token(
    p_account_id UUID,
    p_access_token TEXT,
    p_refresh_token TEXT DEFAULT NULL,
    p_expires_at TIMESTAMPTZ DEFAULT NULL,
    p_access_token_encrypted TEXT DEFAULT NULL,
    p_refresh_token_encrypted TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE social_accounts
    SET
        -- Plaintext tokens (will be removed after migration)
        access_token = COALESCE(p_access_token, access_token),
        refresh_token = COALESCE(p_refresh_token, refresh_token),
        -- Encrypted tokens
        access_token_encrypted = COALESCE(p_access_token_encrypted, access_token_encrypted),
        refresh_token_encrypted = COALESCE(p_refresh_token_encrypted, refresh_token_encrypted),
        tokens_encrypted_at = CASE
            WHEN p_access_token_encrypted IS NOT NULL THEN NOW()
            ELSE tokens_encrypted_at
        END,
        -- Common fields
        access_token_expires_at = COALESCE(p_expires_at, access_token_expires_at),
        last_verified_at = NOW(),
        updated_at = NOW()
    WHERE id = p_account_id;

    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 4. SECURITY NOTES
-- ============================================================================

-- Note: The actual encryption/decryption happens in the application layer.
-- This provides defense-in-depth:
--   1. Database breach alone cannot reveal tokens (no key in DB)
--   2. Application breach alone may not have DB access
--   3. Both would be needed to access tokens
--
-- Encryption Key Management:
--   - Key stored in TOKEN_ENCRYPTION_KEY environment variable
--   - 256-bit key (64 hex characters)
--   - Generate with: openssl rand -hex 32
--   - Rotate by: decrypt all with old key, re-encrypt with new key
--
-- After migration is complete, run 005b_remove_plaintext_tokens.sql to:
--   - Make access_token_encrypted NOT NULL
--   - Drop access_token and refresh_token columns
--   - Update functions to only use encrypted columns

-- ============================================================================
-- MIGRATION VERIFICATION QUERY
-- ============================================================================
-- Run this after deploying the application migration script:
--
-- SELECT * FROM social_accounts_encryption_status;
--
-- Expected result after full migration:
--   total_accounts: N
--   encrypted_accounts: N
--   plaintext_accounts: 0
--   encryption_percentage: 100.00
-- ============================================================================
