# Security Testing Agent

An advanced autonomous agent for comprehensive security auditing with parallel vulnerability scanning.

## Usage

```
/security-testing-agent
/security-testing-agent --quick         # Fast vulnerability scan
/security-testing-agent --thorough      # Deep security analysis
/security-testing-agent --pentest       # Penetration testing mode
/security-testing-agent --compliance    # Compliance-focused audit
```

## Agent Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                   Security Testing Agent                          │
│                      (Orchestrator)                               │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Phase 1: Reconnaissance                                         │
│  ┌─────────────────┐                                             │
│  │  Recon Agent    │  → Maps attack surface, identifies assets   │
│  └─────────────────┘                                             │
│                                                                   │
│  Phase 2: Parallel Vulnerability Scanning                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │    Auth      │  │   Injection  │  │    API       │           │
│  │   Scanner    │  │   Scanner    │  │   Scanner    │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │   Session    │  │    Data      │  │   Config     │           │
│  │   Scanner    │  │   Scanner    │  │   Scanner    │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
│                                                                   │
│  Phase 3: Deep Analysis                                          │
│  ┌──────────────┐  ┌──────────────┐                             │
│  │  Dependency  │  │   Code       │                             │
│  │   Auditor    │  │   Analyzer   │                             │
│  └──────────────┘  └──────────────┘                             │
│                                                                   │
│  Phase 4: Report Generation                                      │
│  ┌─────────────────────────────────────────────────────┐        │
│  │  Consolidator → Risk Scorer → Report Generator      │        │
│  └─────────────────────────────────────────────────────┘        │
└──────────────────────────────────────────────────────────────────┘
```

## Agent Execution Flow

### Phase 1: Reconnaissance Agent

**Purpose:** Map the attack surface and identify security-critical components.

```
Recon Agent Tasks:
1. Identify all entry points (API routes, pages)
2. Map authentication boundaries
3. List sensitive data stores
4. Identify third-party integrations
5. Catalog environment dependencies

Output: Attack surface map
```

**Agent Prompt:**
```
You are a security reconnaissance specialist analyzing a Next.js application.

Tasks:
1. Use Glob to find all API routes: app/api/**/*.ts
2. Use Glob to find all page routes: app/**/page.tsx
3. Identify middleware and protection layers
4. List all external API integrations
5. Find configuration files with sensitive data
6. Map database tables and relationships

Create an attack surface inventory:
{
  "apiEndpoints": [
    {"path": "/api/auth/login", "methods": ["POST"], "auth": false, "sensitive": true}
  ],
  "pages": [...],
  "dataStores": [...],
  "externalServices": [...],
  "sensitiveFiles": [...]
}
```

### Phase 2: Parallel Vulnerability Scanners

Launch these 6 agents simultaneously:

---

**Agent 2A: Authentication Scanner**

```
You are an authentication security specialist.

Files to analyze:
- lib/auth.ts
- lib/session.ts
- app/api/auth/**/*.ts

Vulnerabilities to check:

1. WEAK PASSWORD HASHING
   - Is bcrypt used? Check rounds >= 10
   - Look for: MD5, SHA1, plain text

2. INSECURE TOKEN GENERATION
   - Are tokens cryptographically random?
   - Check token length (min 256 bits recommended)
   - Look for: Math.random(), predictable patterns

3. BRUTE FORCE VULNERABILITY
   - Is rate limiting implemented?
   - Is account lockout present?
   - Check for exponential backoff

4. CREDENTIAL EXPOSURE
   - Are passwords logged?
   - Are tokens in URLs?
   - Check error messages for leaks

5. INSECURE PASSWORD RESET
   - Token expiration present?
   - One-time use tokens?
   - Secure token transmission?

Return findings:
{
  "vulnerabilities": [
    {
      "id": "AUTH-001",
      "title": "Missing rate limiting on login",
      "severity": "HIGH",
      "location": "app/api/auth/login/route.ts",
      "description": "...",
      "evidence": "...",
      "remediation": "..."
    }
  ],
  "passed": ["Password uses bcrypt with 10 rounds"],
  "score": 6
}
```

---

**Agent 2B: Injection Scanner**

```
You are an injection vulnerability specialist.

Scan for:

1. SQL INJECTION
   - Search for string concatenation in queries
   - Check for parameterized queries
   - Look for: raw SQL, string templates in queries

2. NOSQL INJECTION
   - Check MongoDB/Supabase query patterns
   - Look for user input in query operators

3. COMMAND INJECTION
   - Search for: exec, spawn, system calls
   - Check if user input reaches shell commands

4. LDAP INJECTION
   - Check LDAP query construction

5. XSS (Cross-Site Scripting)
   - Check for dangerouslySetInnerHTML
   - Look for unescaped output
   - Check URL parameter reflection

6. PATH TRAVERSAL
   - Check file read/write operations
   - Look for: ../, user input in paths

For each API route, check:
- Is input validated before use?
- Is output properly encoded?
- Are queries parameterized?

Return findings with severity and remediation.
```

---

**Agent 2C: API Security Scanner**

```
You are an API security specialist.

For EVERY route in app/api/:

1. AUTHENTICATION CHECK
   - Does route check for session/auth?
   - Can it be accessed without auth?

2. AUTHORIZATION CHECK
   - Does it verify user owns the resource?
   - Can user A access user B's data?

3. INPUT VALIDATION
   - Is request body validated?
   - Are query params sanitized?
   - Are path params checked?

4. RATE LIMITING
   - Is rate limiting applied?
   - What are the limits?

5. ERROR HANDLING
   - Do errors expose internal details?
   - Are stack traces hidden?

6. CORS CONFIGURATION
   - Is CORS properly configured?
   - Are origins whitelisted?

7. HTTP METHODS
   - Are only needed methods allowed?
   - Is OPTIONS properly handled?

Create a route-by-route audit:
{
  "routes": [
    {
      "path": "/api/content",
      "methods": ["GET", "POST", "PUT", "DELETE"],
      "authRequired": true,
      "authImplemented": true,
      "inputValidation": false,
      "rateLimited": false,
      "issues": ["Missing input validation", "No rate limiting"]
    }
  ],
  "summary": {
    "totalRoutes": 34,
    "protectedRoutes": 30,
    "unprotectedRoutes": 4,
    "criticalIssues": 2
  }
}
```

---

**Agent 2D: Session Security Scanner**

```
You are a session security specialist.

Analyze session implementation:

1. SESSION TOKEN SECURITY
   - Token generation method
   - Token entropy/length
   - Token storage mechanism

2. COOKIE SECURITY
   Location: lib/auth.ts setSessionCookie()

   Check flags:
   - [ ] httpOnly: true
   - [ ] secure: true (production)
   - [ ] sameSite: 'strict' or 'lax'
   - [ ] path: '/'
   - [ ] maxAge/expires set

3. SESSION LIFECYCLE
   - Session expiration configured?
   - Idle timeout implemented?
   - Session invalidation on logout?

4. SESSION FIXATION
   - Is session regenerated after login?
   - Is old session invalidated?

5. CSRF PROTECTION
   - Are CSRF tokens implemented?
   - Do mutations require tokens?

6. CONCURRENT SESSIONS
   - Can user have multiple sessions?
   - Is there session limit?
   - Can user view/revoke sessions?

Return detailed findings with code evidence.
```

---

**Agent 2E: Data Protection Scanner**

```
You are a data protection specialist.

Scan for:

1. SENSITIVE DATA EXPOSURE
   - PII in logs?
   - Sensitive data in error responses?
   - Data in client-side storage?

2. ENCRYPTION
   - Is sensitive data encrypted at rest?
   - Is TLS enforced?
   - Are API keys properly stored?

3. DATA LEAKAGE
   - Check API responses for over-exposure
   - Look for debug information
   - Check for verbose logging

4. SECRETS MANAGEMENT
   - Hardcoded secrets in code?
   - Secrets in version control?
   - Environment variables properly used?

Files to check:
- .env.example (what secrets exist)
- All API routes (response data)
- lib/*.ts (logging statements)
- Database schema (sensitive columns)

Return findings:
{
  "exposures": [...],
  "encryptionIssues": [...],
  "secretsIssues": [...],
  "recommendations": [...]
}
```

---

**Agent 2F: Configuration Scanner**

```
You are a security configuration specialist.

Check:

1. SECURITY HEADERS
   Grep for headers in middleware.ts and API routes:
   - Strict-Transport-Security
   - X-Content-Type-Options
   - X-Frame-Options
   - X-XSS-Protection
   - Content-Security-Policy
   - Referrer-Policy

2. HTTPS ENFORCEMENT
   - Is HTTP redirected to HTTPS?
   - Are secure cookies production-only?

3. DEBUG/DEV MODE
   - Is debug mode disabled in production?
   - Are dev tools disabled?
   - Source maps in production?

4. ERROR HANDLING
   - Are detailed errors shown to users?
   - Are stack traces exposed?

5. CORS CONFIGURATION
   - Origins properly restricted?
   - Credentials handling correct?

6. DATABASE CONFIGURATION
   - RLS enabled on all tables?
   - Service role key protected?
   - Connection string secure?

Return configuration audit results.
```

### Phase 3: Deep Analysis Agents

---

**Agent 3A: Dependency Auditor**

```
You are a dependency security auditor.

Tasks:
1. Read package.json
2. Identify security-critical dependencies
3. Check for known vulnerabilities
4. Assess dependency freshness

Critical dependencies to check:
- bcryptjs (password hashing)
- @supabase/supabase-js (database)
- next (framework)
- Any auth-related packages

Check for:
- Outdated packages with known CVEs
- Deprecated packages
- Packages with security advisories

Run: npm audit (if available)

Return:
{
  "totalDependencies": X,
  "directDependencies": X,
  "criticalVulnerabilities": [...],
  "highVulnerabilities": [...],
  "outdatedPackages": [...],
  "recommendations": [...]
}
```

---

**Agent 3B: Code Pattern Analyzer**

```
You are a secure coding pattern analyzer.

Search for dangerous patterns:

1. DANGEROUS FUNCTIONS
   Grep for:
   - eval(
   - Function(
   - setTimeout/setInterval with strings
   - dangerouslySetInnerHTML
   - innerHTML =

2. UNSAFE CRYPTO
   Grep for:
   - Math.random (for security)
   - MD5, SHA1 (for passwords)
   - DES, RC4 (weak encryption)

3. UNSAFE DATA HANDLING
   Grep for:
   - JSON.parse without try/catch
   - Unvalidated redirects
   - File operations with user input

4. LOGGING ISSUES
   Check for:
   - console.log with sensitive data
   - Password logging
   - Token logging

5. ERROR HANDLING
   Look for:
   - Empty catch blocks
   - Error details exposed to client

Return findings with line numbers and remediation.
```

### Phase 4: Report Generation

After all agents complete:

1. **Consolidate Findings**
   - Merge all vulnerability reports
   - Deduplicate issues
   - Calculate risk scores

2. **Prioritize by Risk**
   ```
   Risk Score = Severity × Exploitability × Impact

   CRITICAL: Score >= 9
   HIGH:     Score 7-8
   MEDIUM:   Score 4-6
   LOW:      Score 1-3
   ```

3. **Generate Report**
   - Executive summary
   - Detailed findings
   - Remediation roadmap
   - Compliance status

4. **Output Summary**
   ```
   ╔═══════════════════════════════════════════════════════╗
   ║          SECURITY AUDIT COMPLETE                      ║
   ╠═══════════════════════════════════════════════════════╣
   ║  Risk Level: MEDIUM                                   ║
   ║                                                       ║
   ║  Findings:                                            ║
   ║  ├── CRITICAL: 1                                      ║
   ║  ├── HIGH:     3                                      ║
   ║  ├── MEDIUM:   5                                      ║
   ║  └── LOW:      8                                      ║
   ║                                                       ║
   ║  Top Vulnerabilities:                                 ║
   ║  1. [CRITICAL] No rate limiting on login              ║
   ║  2. [HIGH] Session validation O(n) timing attack      ║
   ║  3. [HIGH] Missing CSRF protection                    ║
   ║                                                       ║
   ║  OWASP Compliance: 7/10 categories passing            ║
   ║                                                       ║
   ║  Report: docs/SECURITY_AUDIT_REPORT.md               ║
   ╚═══════════════════════════════════════════════════════╝
   ```

## Execution Modes

### Quick Mode (--quick)
**Runtime:** ~5-10 minutes
```
Agents: Auth Scanner, API Scanner, Config Scanner
Focus: Critical vulnerabilities only
Output: Summary report
```

### Thorough Mode (--thorough) [Default]
**Runtime:** ~20-30 minutes
```
Agents: All Phase 1-3 agents
Focus: Comprehensive analysis
Output: Full detailed report
```

### Pentest Mode (--pentest)
**Runtime:** ~30-45 minutes
```
Agents: All + exploitation verification
Focus: Active vulnerability testing
Output: Pentest report with PoC
```

### Compliance Mode (--compliance)
**Runtime:** ~15-20 minutes
```
Agents: All + compliance checkers
Focus: OWASP, PCI-DSS, SOC2 requirements
Output: Compliance status report
```

## Vulnerability Database

The agent checks against:

| Category | Checks |
|----------|--------|
| CWE Top 25 | 25 most dangerous software weaknesses |
| OWASP Top 10 | 10 most critical web app risks |
| SANS Top 25 | 25 most dangerous programming errors |
| CVE Database | Known vulnerabilities in dependencies |

## Output Files

| File | Description |
|------|-------------|
| `docs/SECURITY_AUDIT_REPORT.md` | Full security audit report |
| `docs/security/vulnerabilities-[date].json` | Machine-readable findings |
| `docs/security/compliance-status.md` | Compliance checklist status |
| `docs/security/remediation-plan.md` | Prioritized fix plan |

## Integration

### Pre-commit Hook
```bash
# .husky/pre-commit
claude-code --skill security-testing-agent --quick
```

### CI/CD Pipeline
```yaml
security-scan:
  runs-on: ubuntu-latest
  steps:
    - name: Security Audit
      run: claude-code --skill security-testing-agent --thorough
    - name: Fail on Critical
      run: |
        if grep -q '"severity": "CRITICAL"' docs/security/*.json; then
          exit 1
        fi
```

### Scheduled Scans
```
Daily:   --quick (critical issues)
Weekly:  --thorough (full scan)
Monthly: --compliance (audit report)
```

## Sample Vulnerability Report Entry

```json
{
  "id": "VULN-2026-001",
  "title": "Missing Rate Limiting on Authentication Endpoint",
  "severity": "HIGH",
  "cvss": 7.5,
  "cwe": "CWE-307",
  "owasp": "A07:2021 - Identification and Authentication Failures",
  "location": {
    "file": "app/api/auth/login/route.ts",
    "line": 12,
    "function": "POST"
  },
  "description": "The login endpoint does not implement rate limiting, allowing unlimited authentication attempts.",
  "impact": "Attackers can perform brute-force attacks to guess user credentials.",
  "evidence": "No rate limiting middleware or attempt counting found in authentication flow.",
  "remediation": {
    "description": "Implement rate limiting using a middleware or dedicated service.",
    "code": "// Add rate-limiter-flexible or similar\nimport { RateLimiterMemory } from 'rate-limiter-flexible';\n\nconst rateLimiter = new RateLimiterMemory({\n  points: 5,\n  duration: 900 // 15 minutes\n});",
    "effort": "LOW",
    "priority": "P1"
  },
  "references": [
    "https://owasp.org/Top10/A07_2021/",
    "https://cwe.mitre.org/data/definitions/307.html"
  ]
}
```
