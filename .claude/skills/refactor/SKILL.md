# Refactor Skill

Safely refactor code with proper testing and validation.

## Usage

```
/refactor <target> [--type=extract|rename|move|simplify]
```

## Arguments

- `target`: File path, function name, or component to refactor
- `--type`: Type of refactoring
  - `extract`: Extract function/component
  - `rename`: Rename with all references
  - `move`: Move to different location
  - `simplify`: Reduce complexity

## When to Use

- Reduce code duplication
- Improve code organization
- Rename for clarity
- Extract reusable logic

## Instructions for Claude

When `/refactor` is invoked:

### Step 1: Analyze Target

1. Read the target file/function
2. Identify dependencies and usages
3. Find all references using grep

```bash
# Find all references
grep -r "functionName" --include="*.ts" --include="*.tsx" .
```

### Step 2: Plan Refactoring

Create a refactoring plan:
- What will change
- Files affected
- Potential risks
- Test coverage needed

### Step 3: Execute Safely

1. **Before changes**: Run tests to establish baseline
```bash
npm test -- --findRelatedTests <file>
```

2. **Make changes**: Apply refactoring incrementally

3. **After changes**: Run tests again
```bash
npm test
npm run build
```

### Step 4: Validate

- Type check passes
- Tests pass
- Build succeeds
- No runtime errors

## Refactoring Patterns

### Extract Function
```typescript
// Before
function process() {
  // 50 lines of code
  const result = data.map(x => x * 2).filter(x => x > 10)
  // more code
}

// After
function transformData(data: number[]) {
  return data.map(x => x * 2).filter(x => x > 10)
}

function process() {
  const result = transformData(data)
}
```

### Extract Component
```typescript
// Before: Large component with repeated JSX

// After: Extracted reusable component
function ItemCard({ item }: { item: Item }) {
  return <Card>...</Card>
}
```

### Rename Symbol
1. Find all usages
2. Update import statements
3. Update references
4. Update tests

### Move File
1. Update import paths
2. Update relative imports in moved file
3. Update barrel exports (index.ts)

## Safety Checklist

- [ ] Tests pass before refactoring
- [ ] All references found and updated
- [ ] Type check passes
- [ ] Build succeeds
- [ ] Tests pass after refactoring
- [ ] No console errors in browser

## Output

```
Refactoring Complete
====================

Target: processUserData function
Type: Extract

Changes Made:
- Extracted transformData() to lib/utils.ts
- Updated 5 files with new import
- Added unit test for extracted function

Validation:
✅ TypeScript: No errors
✅ Tests: 42 passed
✅ Build: Successful
```
