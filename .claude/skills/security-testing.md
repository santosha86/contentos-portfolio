# Security Testing Skill

Performs comprehensive security audits following OWASP guidelines and industry best practices.

## Usage

```
/security-testing
/security-testing --auth        # Authentication focus
/security-testing --api         # API security focus
/security-testing --data        # Data protection focus
```

## When to Use

- Before production deployments
- After authentication changes
- During security audits
- Quarterly compliance checks
- After adding new API endpoints

## Security Testing Scope

### 1. Authentication Security (Score: /10)
- Password policies and hashing
- Session management
- Token security
- Multi-factor authentication
- Account lockout mechanisms

### 2. Authorization Security (Score: /10)
- Role-based access control (RBAC)
- Permission enforcement
- Resource isolation
- Privilege escalation prevention

### 3. Input Validation (Score: /10)
- SQL injection prevention
- XSS prevention
- Command injection prevention
- Path traversal prevention
- Input sanitization

### 4. API Security (Score: /10)
- Authentication on endpoints
- Rate limiting
- CORS configuration
- Request validation
- Error handling (no info leakage)

### 5. Data Protection (Score: /10)
- Encryption at rest
- Encryption in transit
- PII handling
- Secure storage
- Data exposure prevention

### 6. Session Security (Score: /10)
- Cookie security flags
- Session expiration
- Session fixation prevention
- CSRF protection
- Session invalidation

### 7. Infrastructure Security (Score: /10)
- Security headers
- HTTPS enforcement
- Dependency vulnerabilities
- Environment variables
- Secret management

## Instructions for Claude

When `/security-testing` is invoked:

### Step 1: Identify Security-Critical Files

```
Priority files to review:
├── lib/auth.ts              # Authentication logic
├── lib/session.ts           # Session management
├── middleware.ts            # Route protection
├── app/api/auth/**          # Auth endpoints
├── app/api/**/route.ts      # All API routes
├── lib/*-db.ts              # Database layer
├── supabase/migrations/     # Schema & RLS
└── .env.example             # Environment vars
```

### Step 2: Authentication Audit

Check for:
```
[ ] Password hashing algorithm (bcrypt 10+ rounds)
[ ] Password complexity requirements
[ ] Secure password reset flow
[ ] Login attempt limiting
[ ] Account lockout after failures
[ ] Secure "remember me" implementation
[ ] Password not logged or exposed
```

### Step 3: Session Security Audit

Check for:
```
[ ] Cryptographically random session tokens
[ ] Session token length (min 128 bits)
[ ] httpOnly cookie flag
[ ] secure cookie flag (production)
[ ] sameSite cookie attribute
[ ] Session expiration configured
[ ] Session invalidation on logout
[ ] Session rotation on privilege change
[ ] No session token in URL
```

### Step 4: Authorization Audit

Check for:
```
[ ] Auth check on all protected routes
[ ] User can only access own data
[ ] Admin routes properly protected
[ ] No horizontal privilege escalation
[ ] No vertical privilege escalation
[ ] RBAC properly enforced
[ ] Resource ownership verified
```

### Step 5: Input Validation Audit

Check each API route for:
```
[ ] Request body validation
[ ] Query parameter validation
[ ] Path parameter validation
[ ] File upload validation
[ ] Content-type validation
[ ] Size limits enforced
```

### Step 6: OWASP Top 10 Check

```
A01: Broken Access Control
- [ ] Enforce least privilege
- [ ] Deny by default
- [ ] Validate permissions server-side

A02: Cryptographic Failures
- [ ] No sensitive data in plain text
- [ ] Strong encryption algorithms
- [ ] Proper key management

A03: Injection
- [ ] Parameterized queries
- [ ] Input validation
- [ ] Output encoding

A04: Insecure Design
- [ ] Threat modeling done
- [ ] Security requirements defined
- [ ] Secure development lifecycle

A05: Security Misconfiguration
- [ ] Unnecessary features disabled
- [ ] Default credentials changed
- [ ] Error messages don't leak info

A06: Vulnerable Components
- [ ] Dependencies up to date
- [ ] No known vulnerabilities
- [ ] Components from trusted sources

A07: Auth Failures
- [ ] Strong password policy
- [ ] Brute force protection
- [ ] Secure session management

A08: Data Integrity Failures
- [ ] Verify data integrity
- [ ] Secure CI/CD pipeline
- [ ] Signed updates

A09: Security Logging
- [ ] Log security events
- [ ] Monitor for anomalies
- [ ] Audit trail maintained

A10: SSRF
- [ ] Validate user-supplied URLs
- [ ] Whitelist allowed domains
- [ ] Block internal IPs
```

### Step 7: Security Headers Audit

Check middleware/responses for:
```
[ ] Strict-Transport-Security (HSTS)
[ ] X-Content-Type-Options: nosniff
[ ] X-Frame-Options: DENY
[ ] X-XSS-Protection: 1; mode=block
[ ] Content-Security-Policy
[ ] Referrer-Policy
[ ] Permissions-Policy
```

### Step 8: Database Security Audit

Check for:
```
[ ] RLS (Row Level Security) enabled
[ ] RLS policies for all tables
[ ] No SQL injection vulnerabilities
[ ] Prepared statements used
[ ] Database user has minimal privileges
[ ] Sensitive columns encrypted
[ ] Audit logging enabled
```

### Step 9: Generate Report

Use template: `docs/templates/SECURITY_AUDIT_TEMPLATE.md`
Save to: `docs/SECURITY_AUDIT_REPORT.md`

Include:
- Severity ratings (CRITICAL/HIGH/MEDIUM/LOW)
- CVE references if applicable
- Remediation steps
- Compliance status

## Severity Ratings

| Severity | Definition | Examples |
|----------|------------|----------|
| CRITICAL | Exploitable now, high impact | SQL injection, auth bypass, RCE |
| HIGH | Likely exploitable, significant impact | Weak crypto, session fixation |
| MEDIUM | Harder to exploit or lower impact | Missing headers, verbose errors |
| LOW | Minor issues, defense in depth | Informational leaks |

## Output

1. **Full Report**: `docs/SECURITY_AUDIT_REPORT.md`
2. **Chat Summary**: Critical/High issues highlighted
3. **Compliance Status**: OWASP Top 10 checklist

## Compliance Frameworks

This skill checks against:
- OWASP Top 10 (2021)
- OWASP ASVS Level 1
- CWE Top 25
- NIST Guidelines

## Remediation Priority

| Priority | Timeline | Criteria |
|----------|----------|----------|
| P0 | Immediate | CRITICAL severity |
| P1 | 24-48 hours | HIGH severity |
| P2 | This sprint | MEDIUM severity |
| P3 | Backlog | LOW severity |
