# build

Build ContentOS for production.

## Description
Runs TypeScript check and Next.js production build.

## Instructions

1. **Navigate to project**:
   ```bash
   cd /Users/santosh_work/Development/sm_automation/web
   ```

2. **Type check**:
   ```bash
   npx tsc --noEmit
   ```

3. **Build**:
   ```bash
   npm run build
   ```

4. **Report**:
   - Build success/failure
   - Page sizes
   - Any warnings

## Parameters
- `--no-typecheck`: Skip TypeScript check
- `--analyze`: Show bundle analysis (if configured)

## Examples
```
/build                   # Full build with type check
/build --no-typecheck    # Quick build
```

## ContentOS Details
- **Framework**: Next.js 14 (App Router)
- **Output**: `.next/`
- **Expected**: ~40 routes, ~100KB shared JS
