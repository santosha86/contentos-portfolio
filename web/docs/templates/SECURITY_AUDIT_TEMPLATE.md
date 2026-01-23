# Security Audit Report

**Project:** [Project Name]
**Date:** [YYYY-MM-DD]
**Auditor:** Claude Code (Security Testing Agent)
**Audit Type:** [Quick | Thorough | Pentest | Compliance]
**Risk Level:** [CRITICAL | HIGH | MEDIUM | LOW]

---

## Executive Summary

[2-3 sentence overview of security posture]

### Overall Security Score: X/100

| Category | Score | Risk |
|----------|-------|------|
| Authentication | /10 | |
| Authorization | /10 | |
| Input Validation | /10 | |
| API Security | /10 | |
| Data Protection | /10 | |
| Session Security | /10 | |
| Configuration | /10 | |
| Dependencies | /10 | |

### Findings Summary

| Severity | Count | Status |
|----------|-------|--------|
| CRITICAL | | |
| HIGH | | |
| MEDIUM | | |
| LOW | | |
| **Total** | | |

---

## 1. Critical Findings (P0 - Immediate Action)

### VULN-001: [Vulnerability Title]

| Field | Value |
|-------|-------|
| Severity | CRITICAL |
| CVSS Score | X.X |
| CWE | CWE-XXX |
| OWASP | AXX:2021 |
| Location | `file:line` |

**Description:**
[Detailed description of the vulnerability]

**Evidence:**
```
[Code snippet or proof]
```

**Impact:**
[What an attacker could do]

**Remediation:**
```typescript
// Recommended fix
```

**References:**
- [Link 1]
- [Link 2]

---

## 2. High Severity Findings (P1 - Fix Within 48 Hours)

### VULN-XXX: [Title]

| Field | Value |
|-------|-------|
| Severity | HIGH |
| CVSS Score | X.X |
| CWE | CWE-XXX |
| Location | `file:line` |

**Description:**
[Description]

**Remediation:**
[Fix instructions]

---

## 3. Medium Severity Findings (P2 - Fix This Sprint)

### VULN-XXX: [Title]

| Field | Value |
|-------|-------|
| Severity | MEDIUM |
| Location | `file:line` |

**Description:**
[Description]

**Remediation:**
[Fix instructions]

---

## 4. Low Severity Findings (P3 - Backlog)

| ID | Title | Location | Recommendation |
|----|-------|----------|----------------|
| | | | |

---

## 5. Authentication Security Audit

### 5.1 Password Security

| Check | Status | Notes |
|-------|--------|-------|
| Bcrypt hashing | | |
| Rounds >= 10 | | |
| Password complexity | | |
| Password not logged | | |

### 5.2 Login Security

| Check | Status | Notes |
|-------|--------|-------|
| Rate limiting | | |
| Account lockout | | |
| Brute force protection | | |
| Login attempt logging | | |

### 5.3 Password Reset

| Check | Status | Notes |
|-------|--------|-------|
| Token expiration | | |
| One-time use | | |
| Secure transmission | | |
| Token hashed in storage | | |

---

## 6. Session Security Audit

### 6.1 Token Security

| Check | Status | Notes |
|-------|--------|-------|
| Cryptographic randomness | | |
| Sufficient length (256+ bits) | | |
| Secure storage | | |

### 6.2 Cookie Configuration

| Flag | Expected | Actual | Status |
|------|----------|--------|--------|
| httpOnly | true | | |
| secure | true (prod) | | |
| sameSite | strict/lax | | |
| path | / | | |
| maxAge | configured | | |

### 6.3 Session Lifecycle

| Check | Status | Notes |
|-------|--------|-------|
| Expiration configured | | |
| Idle timeout | | |
| Logout invalidation | | |
| Regeneration on auth | | |

### 6.4 CSRF Protection

| Check | Status | Notes |
|-------|--------|-------|
| CSRF tokens implemented | | |
| Tokens validated | | |
| SameSite cookies | | |

---

## 7. Authorization Security Audit

### 7.1 Access Control

| Check | Status | Notes |
|-------|--------|-------|
| Auth middleware present | | |
| All routes protected | | |
| Resource ownership verified | | |
| Admin routes separated | | |

### 7.2 RBAC Implementation

| Check | Status | Notes |
|-------|--------|-------|
| Roles defined | | |
| Permissions mapped | | |
| Role checks enforced | | |
| Least privilege applied | | |

### 7.3 Privilege Escalation

| Check | Status | Notes |
|-------|--------|-------|
| Horizontal escalation prevented | | |
| Vertical escalation prevented | | |
| Role modification protected | | |

---

## 8. API Security Audit

### 8.1 Route-by-Route Analysis

| Route | Auth | AuthZ | Validation | Rate Limit | Issues |
|-------|------|-------|------------|------------|--------|
| POST /api/auth/login | N/A | N/A | | | |
| POST /api/auth/register | N/A | N/A | | | |
| GET /api/content | | | | | |
| POST /api/content | | | | | |
| PUT /api/content | | | | | |
| DELETE /api/content | | | | | |
| [Add all routes] | | | | | |

### 8.2 Input Validation

| Check | Status | Notes |
|-------|--------|-------|
| Schema validation (zod/joi) | | |
| Type checking | | |
| Size limits | | |
| Content-type validation | | |

### 8.3 Error Handling

| Check | Status | Notes |
|-------|--------|-------|
| Generic error messages | | |
| No stack traces exposed | | |
| Consistent error format | | |
| Error logging (internal) | | |

---

## 9. Injection Vulnerability Audit

### 9.1 SQL Injection

| Check | Status | Notes |
|-------|--------|-------|
| Parameterized queries | | |
| ORM/Query builder used | | |
| No string concatenation | | |
| Input sanitization | | |

### 9.2 XSS Prevention

| Check | Status | Notes |
|-------|--------|-------|
| Output encoding | | |
| No dangerouslySetInnerHTML | | |
| CSP headers | | |
| React auto-escaping | | |

### 9.3 Command Injection

| Check | Status | Notes |
|-------|--------|-------|
| No exec/spawn with user input | | |
| Input sanitization | | |
| Whitelist commands | | |

---

## 10. Data Protection Audit

### 10.1 Sensitive Data Handling

| Data Type | Encrypted at Rest | Encrypted in Transit | Access Controlled |
|-----------|-------------------|---------------------|-------------------|
| Passwords | | | |
| Session tokens | | | |
| API keys | | | |
| User PII | | | |

### 10.2 Secrets Management

| Check | Status | Notes |
|-------|--------|-------|
| No hardcoded secrets | | |
| Environment variables used | | |
| .env in .gitignore | | |
| Secrets rotatable | | |

### 10.3 Data Exposure

| Check | Status | Notes |
|-------|--------|-------|
| API responses minimal | | |
| No sensitive data in logs | | |
| No sensitive data in errors | | |
| No debug info in production | | |

---

## 11. Configuration Security Audit

### 11.1 Security Headers

| Header | Expected | Actual | Status |
|--------|----------|--------|--------|
| Strict-Transport-Security | max-age=31536000 | | |
| X-Content-Type-Options | nosniff | | |
| X-Frame-Options | DENY | | |
| X-XSS-Protection | 1; mode=block | | |
| Content-Security-Policy | [policy] | | |
| Referrer-Policy | strict-origin | | |

### 11.2 CORS Configuration

| Check | Status | Notes |
|-------|--------|-------|
| Origins whitelisted | | |
| Credentials properly handled | | |
| Methods restricted | | |
| Headers restricted | | |

### 11.3 TLS/HTTPS

| Check | Status | Notes |
|-------|--------|-------|
| HTTPS enforced | | |
| HTTP redirects to HTTPS | | |
| Secure cookies (production) | | |
| TLS 1.2+ required | | |

---

## 12. Database Security Audit

### 12.1 Row Level Security (RLS)

| Table | RLS Enabled | Policies Defined | Tested |
|-------|-------------|------------------|--------|
| users | | | |
| user_profiles | | | |
| sessions | | | |
| content_calendar | | | |
| pillars | | | |
| [all tables] | | | |

### 12.2 Query Security

| Check | Status | Notes |
|-------|--------|-------|
| Parameterized queries | | |
| No raw SQL | | |
| Connection pooling | | |
| Least privilege DB user | | |

---

## 13. Dependency Audit

### 13.1 Vulnerable Dependencies

| Package | Version | Vulnerability | Severity | Fix Version |
|---------|---------|---------------|----------|-------------|
| | | | | |

### 13.2 Outdated Dependencies

| Package | Current | Latest | Risk |
|---------|---------|--------|------|
| | | | |

### 13.3 Security-Critical Packages

| Package | Version | Purpose | Status |
|---------|---------|---------|--------|
| bcryptjs | | Password hashing | |
| @supabase/supabase-js | | Database | |
| next | | Framework | |

---

## 14. OWASP Top 10 Compliance

| # | Category | Status | Findings |
|---|----------|--------|----------|
| A01 | Broken Access Control | | |
| A02 | Cryptographic Failures | | |
| A03 | Injection | | |
| A04 | Insecure Design | | |
| A05 | Security Misconfiguration | | |
| A06 | Vulnerable Components | | |
| A07 | Auth Failures | | |
| A08 | Data Integrity Failures | | |
| A09 | Security Logging Failures | | |
| A10 | SSRF | | |

**Compliance Score: X/10 categories passing**

---

## 15. Remediation Roadmap

### Immediate (P0) - Within 24 Hours

| # | Issue | Owner | Due |
|---|-------|-------|-----|
| 1 | | | |

### Short-term (P1) - Within 1 Week

| # | Issue | Owner | Due |
|---|-------|-------|-----|
| 1 | | | |

### Medium-term (P2) - Within 1 Month

| # | Issue | Owner | Due |
|---|-------|-------|-----|
| 1 | | | |

### Long-term (P3) - Backlog

| # | Issue | Priority |
|---|-------|----------|
| 1 | | |

---

## 16. Positive Security Findings

Security controls that are properly implemented:

1. [Finding 1]
2. [Finding 2]
3. [Finding 3]

---

## Appendix A: Files Reviewed

```
[List of all files analyzed]
```

## Appendix B: Tools Used

- Static Analysis: [tools]
- Dependency Scan: [tools]
- Configuration Check: [tools]

## Appendix C: Testing Methodology

[Description of testing approach]

---

**Report Generated:** [Timestamp]
**Next Audit Recommended:** [Date]
**Classification:** [Internal/Confidential]
