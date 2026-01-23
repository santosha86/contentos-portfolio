# Architecture Review Skill

Performs comprehensive architecture and code quality reviews for ContentOS.

## Usage

```
/architecture-review
```

## When to Use

- Before major releases
- After significant feature implementations
- During code audits
- Quarterly health checks

## Review Scope

### 1. Architecture Design (Score: /10)
- Project structure and organization
- Separation of concerns
- Design patterns used
- Technology choices

### 2. Code Quality (Score: /10)
- Type safety
- Consistency across codebase
- Error handling patterns
- Code duplication

### 3. Security (Score: /10)
- Authentication implementation
- Authorization and RBAC
- Input validation
- Session management
- Security headers
- Rate limiting

### 4. Test Coverage (Score: /10)
- Unit test coverage
- E2E test coverage
- Coverage gaps
- Test quality

### 5. Documentation (Score: /10)
- PRD/HLD/LLD completeness
- Code comments
- API documentation
- README accuracy

### 6. Scalability (Score: /10)
- Database query efficiency
- API pagination
- Caching strategy
- Performance bottlenecks

### 7. Maintainability (Score: /10)
- Code organization
- Technical debt
- Dependency management

## Instructions for Claude

When `/architecture-review` is invoked:

1. **Explore Codebase**
   ```
   - Read package.json, tsconfig.json
   - Explore /app, /lib, /components directories
   - Check test directories
   ```

2. **Review Key Files**
   ```
   - lib/auth.ts - Authentication
   - lib/session.ts - Session management
   - lib/*-db.ts - Database layer
   - middleware.ts - Route protection
   - app/api/**/*.ts - API routes
   - supabase/migrations/*.sql - Schema
   ```

3. **Security Checklist**
   ```
   [ ] Password hashing (bcrypt 10+ rounds)
   [ ] Session tokens (httpOnly, secure, sameSite)
   [ ] Rate limiting on auth endpoints
   [ ] CSRF protection
   [ ] Input validation (zod/joi)
   [ ] SQL injection prevention
   [ ] XSS prevention
   [ ] Security headers
   [ ] RLS enabled
   [ ] Authorization checks in APIs
   ```

4. **Generate Report**
   - Use template: `docs/templates/ARCHITECTURE_REVIEW_TEMPLATE.md`
   - Save to: `docs/ARCHITECTURE_REVIEW_REPORT.md`
   - Include date and scores
   - Prioritize recommendations (P0-P3)

5. **Summarize Findings**
   - Highlight critical issues (P0)
   - List top 5 recommendations
   - Note positive aspects

## Priority Levels

| Level | Definition | Action |
|-------|------------|--------|
| P0 | Critical security/stability | Fix immediately |
| P1 | High impact issues | Fix this sprint |
| P2 | Medium improvements | Plan for next sprint |
| P3 | Nice to have | Add to backlog |

## Output Files

1. `docs/ARCHITECTURE_REVIEW_REPORT.md` - Full report
2. Summary in chat with key findings
