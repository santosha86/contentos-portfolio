# lint

Run code linting and auto-fix issues.

## Description
Detects linting setup and runs appropriate linter with auto-fix when possible.

## Instructions

1. **Detect linter**:
   - Check for `.eslintrc*` (ESLint)
   - Check for `biome.json` (Biome)
   - Check for `.prettierrc*` (Prettier)
   - Check for `pylint` or `ruff` (Python)

2. **Run linter**:
   ```bash
   # ESLint
   npx eslint . --fix

   # Prettier
   npx prettier --write .

   # Biome
   npx biome check --apply .

   # Python
   ruff check --fix .
   ```

3. **Report results**:
   - Files modified
   - Remaining issues (can't auto-fix)
   - Suggestions for manual fixes

## Parameters
- `--check`: Check only, don't fix
- `path`: Specific path to lint

## Examples
```
/lint                    # Lint and fix everything
/lint --check            # Check without fixing
/lint src/               # Lint specific directory
```

## Customization Points
```
- PROJECT_DIR: /path/to/project
- LINT_COMMAND: npx eslint . --fix
- FORMAT_COMMAND: npx prettier --write .
- LINT_PATHS: src/, lib/, app/
```

## Scope
**GENERIC TEMPLATE** - Works with any project with linting configured
