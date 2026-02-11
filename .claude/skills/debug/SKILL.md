# Debug Skill

Systematic debugging assistance for frontend and backend issues.

## Usage

```
/debug <issue> [--type=runtime|build|type|api|ui]
```

## Arguments

- `issue`: Description of the problem or error message
- `--type`: Category of issue
  - `runtime`: JavaScript/React runtime errors
  - `build`: Build/compilation errors
  - `type`: TypeScript type errors
  - `api`: API/backend issues
  - `ui`: UI/rendering issues

## When to Use

- Encountering error messages
- Unexpected behavior
- Build failures
- API not working
- UI not rendering correctly

## Instructions for Claude

When `/debug` is invoked:

### Step 1: Gather Information

1. Get the full error message/stack trace
2. Identify the file and line number
3. Check recent changes (git diff)
4. Review related code

### Step 2: Categorize Issue

| Type | Indicators |
|------|------------|
| Runtime | `TypeError`, `ReferenceError`, console errors |
| Build | `Module not found`, webpack/next errors |
| Type | `TS2xxx` errors, type mismatch |
| API | `500 errors`, network failures, wrong data |
| UI | Blank screen, wrong layout, missing elements |

### Step 3: Debug by Type

#### Runtime Errors
```typescript
// Add logging
console.log('Debug:', variable)

// Check for null/undefined
if (!data) {
  console.error('Data is undefined')
  return
}
```

#### Build Errors
```bash
# Clear cache
rm -rf .next node_modules/.cache
npm run build
```

#### Type Errors
```bash
# Run type check with verbose output
npx tsc --noEmit --pretty
```

#### API Errors
```typescript
// Add error handling
try {
  const res = await fetch('/api/endpoint')
  if (!res.ok) {
    console.error('API Error:', res.status, await res.text())
  }
} catch (e) {
  console.error('Network Error:', e)
}
```

#### UI Issues
```typescript
// Add boundary logging
console.log('Component rendered with props:', props)

// Check state
useEffect(() => {
  console.log('State changed:', state)
}, [state])
```

### Step 4: Common Fixes

| Error | Common Cause | Fix |
|-------|--------------|-----|
| `Cannot read property of undefined` | Missing null check | Add optional chaining `?.` |
| `Module not found` | Wrong import path | Check file exists, fix path |
| `Hydration mismatch` | Server/client difference | Use `useEffect` for client-only |
| `CORS error` | API not configured | Add CORS headers |
| `401 Unauthorized` | Auth not sent | Check session/token |

### Step 5: Verify Fix

1. Clear any added debug logs
2. Run tests
3. Test in browser
4. Check for regressions

## Debug Tools

### Browser
- React DevTools
- Network tab
- Console

### Code
```typescript
// Temporary debug helper
const debug = (...args: any[]) => {
  if (process.env.NODE_ENV === 'development') {
    console.log('[DEBUG]', ...args)
  }
}
```

### API Testing
```bash
# Test API endpoint
curl -X GET http://localhost:3000/api/endpoint \
  -H "Cookie: session=xxx" \
  -v
```

## Output

```
Debug Analysis
==============

Issue: TypeError: Cannot read property 'map' of undefined
Location: components/ContentList.tsx:42

Root Cause:
- `content` prop is undefined on initial render
- API data hasn't loaded yet

Fix Applied:
- Added loading state check
- Added null safety with optional chaining

Verification:
✅ Error no longer occurs
✅ Component renders correctly
✅ Tests pass
```
