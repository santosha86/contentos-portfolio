# Architecture & Code Review Report

**Project:** [Project Name]
**Date:** [YYYY-MM-DD]
**Reviewer:** Claude Code (Architecture Review)
**Phase:** [Current Phase]
**Overall Assessment:** [EXCELLENT | GOOD | SATISFACTORY | NEEDS_WORK | CRITICAL]

---

## Executive Summary

[2-3 sentence overview of the review findings]

### Scores Summary

| Category | Score | Status |
|----------|-------|--------|
| Architecture Design | /10 | |
| Code Quality | /10 | |
| Security | /10 | |
| Test Coverage | /10 | |
| Documentation | /10 | |
| Scalability | /10 | |
| Maintainability | /10 | |
| **Overall** | **/70** | |

---

## 1. Architecture Review

### 1.1 Strengths

- [Strength 1]
- [Strength 2]
- [Strength 3]

### 1.2 Areas for Improvement

**Issue 1: [Title]**
```
Location: [file:line]
Current: [what it does now]
Problem: [why it's an issue]
Recommendation: [how to fix]
```

**Issue 2: [Title]**
```
Location: [file:line]
Current: [what it does now]
Problem: [why it's an issue]
Recommendation: [how to fix]
```

---

## 2. Security Review

### 2.1 Authentication & Authorization

| Feature | Status | Notes |
|---------|--------|-------|
| Password Hashing | | |
| Session Management | | |
| Cookie Security | | |
| Rate Limiting | | |
| CSRF Protection | | |
| RBAC Implementation | | |

### 2.2 Input Validation

| Area | Status | Notes |
|------|--------|-------|
| API Input Validation | | |
| Type Safety | | |
| Sanitization | | |

### 2.3 Database Security

| Feature | Status | Notes |
|---------|--------|-------|
| RLS Enabled | | |
| FK Constraints | | |
| SQL Injection Prevention | | |
| Data Encryption | | |

### 2.4 API Security

| Header/Feature | Status | Notes |
|----------------|--------|-------|
| X-Content-Type-Options | | |
| X-Frame-Options | | |
| X-XSS-Protection | | |
| Strict-Transport-Security | | |
| Content-Security-Policy | | |

---

## 3. Code Quality Review

### 3.1 Patterns & Consistency

**Good Patterns:**
- [Pattern 1]
- [Pattern 2]

**Issues Found:**

| Issue | File | Recommendation |
|-------|------|----------------|
| | | |

### 3.2 Type Safety

| Area | Status | Notes |
|------|--------|-------|
| TypeScript Strict Mode | | |
| Any Types Usage | | |
| Interface Definitions | | |

### 3.3 Error Handling

| Area | Status | Notes |
|------|--------|-------|
| Try-Catch Usage | | |
| Error Logging | | |
| User-Facing Errors | | |
| Error Monitoring | | |

---

## 4. Test Coverage Review

### 4.1 Current Coverage

| Test Type | Files | Status |
|-----------|-------|--------|
| Unit Tests | | |
| Integration Tests | | |
| E2E Tests | | |
| Security Tests | | |

### 4.2 Coverage Gaps

| Area | Missing Tests | Priority |
|------|---------------|----------|
| | | |

---

## 5. Documentation Review

| Document | Exists | Current | Notes |
|----------|--------|---------|-------|
| README.md | | | |
| PRD | | | |
| HLD | | | |
| LLD | | | |
| API Docs | | | |
| Data Model | | | |

---

## 6. Scalability Assessment

### 6.1 Identified Bottlenecks

| Issue | Impact | Recommendation |
|-------|--------|----------------|
| | | |

### 6.2 Database Performance

| Query/Operation | Status | Notes |
|-----------------|--------|-------|
| Indexes | | |
| Pagination | | |
| N+1 Queries | | |

---

## 7. Recommendations Priority Matrix

### P0 - Critical (Immediate Action Required)

| Issue | Impact | Effort | Owner |
|-------|--------|--------|-------|
| | | | |

### P1 - High Priority (This Sprint)

| Issue | Impact | Effort | Owner |
|-------|--------|--------|-------|
| | | | |

### P2 - Medium Priority (Next Sprint)

| Issue | Impact | Effort | Owner |
|-------|--------|--------|-------|
| | | | |

### P3 - Low Priority (Backlog)

| Issue | Impact | Effort | Owner |
|-------|--------|--------|-------|
| | | | |

---

## 8. Security Checklist

### Authentication
- [ ] Password hashing (bcrypt 10+ rounds)
- [ ] Session tokens with expiry
- [ ] httpOnly cookies
- [ ] Secure cookie flag (production)
- [ ] SameSite cookie attribute
- [ ] Rate limiting on login
- [ ] Account lockout mechanism
- [ ] CSRF protection
- [ ] Session rotation on privilege change

### Authorization
- [ ] Middleware route protection
- [ ] API-level authorization
- [ ] User data isolation
- [ ] RBAC enforcement
- [ ] Permission checks

### Data Protection
- [ ] Input validation library (zod/joi)
- [ ] Output encoding
- [ ] SQL injection prevention
- [ ] XSS prevention
- [ ] Sensitive data encryption
- [ ] PII handling compliance

### Infrastructure
- [ ] Security headers configured
- [ ] HTTPS enforced
- [ ] Dependency vulnerability scanning
- [ ] Error monitoring
- [ ] Audit logging

---

## 9. Positive Highlights

1. [Highlight 1]
2. [Highlight 2]
3. [Highlight 3]
4. [Highlight 4]
5. [Highlight 5]

---

## 10. Action Items Summary

### Immediate (P0)
1. [ ] [Action item]

### This Sprint (P1)
1. [ ] [Action item]

### Next Sprint (P2)
1. [ ] [Action item]

---

## Appendix

### A. Files Reviewed

```
[List of key files reviewed]
```

### B. Tools Used

- Static Analysis: [tools]
- Security Scan: [tools]
- Test Coverage: [tools]

---

**Report Generated:** [Date]
**Next Review Recommended:** [Date or trigger]
**Review History:** [Link to previous reports if any]
