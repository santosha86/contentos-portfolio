# TypeCheck Skill

Run TypeScript type checking across the codebase.

## Usage

```
/typecheck [--watch] [--strict] [--file=path]
```

## Arguments

- `--watch`: Run in watch mode for continuous checking
- `--strict`: Enable strict mode checks
- `--file=path`: Check specific file only

## When to Use

- Before committing code changes
- After refactoring
- When debugging type errors
- During code review

## Instructions for Claude

When `/typecheck` is invoked:

### Step 1: Run Type Check

```bash
cd /Users/santosh_work/Development/sm_automation/web
npx tsc --noEmit --skipLibCheck
```

### Step 2: Analyze Errors

If errors found:
1. Group errors by file
2. Identify root causes
3. Suggest fixes for each error

### Step 3: Report Results

```
TypeScript Check Results
========================

✅ No errors found (or)

❌ Found X errors in Y files:

File: src/components/Example.tsx
  Line 42: Type 'string' is not assignable to type 'number'
  Fix: Change parameter type or convert value

File: src/lib/api.ts
  Line 15: Property 'foo' does not exist on type 'Bar'
  Fix: Add 'foo' to interface Bar or use optional chaining
```

## Common Type Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `Type 'X' is not assignable to type 'Y'` | Type mismatch | Cast, convert, or fix type definition |
| `Property 'X' does not exist` | Missing property | Add to interface or use optional chaining |
| `Object is possibly 'undefined'` | Nullable value | Add null check or use `!` assertion |
| `Argument of type 'X' is not assignable` | Wrong parameter type | Fix parameter or function signature |

## Output

- Summary of type errors
- Suggested fixes for each error
- Files that need attention
