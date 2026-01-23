# lint

Run linting on ContentOS code.

## Description
Runs ESLint and Prettier to check and fix code style issues.

## Instructions

1. **Navigate to project**:
   ```bash
   cd /Users/santosh_work/Development/sm_automation/web
   ```

2. **Run linters**:
   ```bash
   # ESLint (check + fix)
   npx eslint . --fix

   # Prettier (format)
   npx prettier --write "**/*.{ts,tsx,js,json,md}"
   ```

3. **Report**: Fixed files, remaining issues

## Parameters
- `--check`: Check only, don't fix
- `path`: Specific path to lint

## Examples
```
/lint                    # Fix everything
/lint --check            # Check only
/lint app/api/           # Lint API routes only
```

## ContentOS Config
- **ESLint**: `next/core-web-vitals`
- **Prettier**: Default config
- **Ignore**: `node_modules/`, `.next/`, `coverage/`
