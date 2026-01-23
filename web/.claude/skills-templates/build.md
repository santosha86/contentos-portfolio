# build

Build the project for production.

## Description
Detects build system and runs production build with proper configuration.

## Instructions

1. **Detect build system**:
   - Check `package.json` scripts for `build`
   - Check for `next.config.js` (Next.js)
   - Check for `vite.config.ts` (Vite)
   - Check for `Makefile` or `Cargo.toml`

2. **Run type check first** (if TypeScript):
   ```bash
   npx tsc --noEmit
   ```

3. **Run build**:
   - Next.js: `npm run build`
   - Vite: `npm run build`
   - Create React App: `npm run build`
   - Rust: `cargo build --release`

4. **Report results**:
   - Build success/failure
   - Output directory
   - Bundle sizes (if available)
   - Any warnings

## Parameters
- `--analyze`: Show bundle analysis
- `--no-lint`: Skip linting
- `--verbose`: Show detailed output

## Examples
```
/build                   # Standard build
/build --analyze         # Build with bundle analysis
/build --verbose         # Detailed output
```

## Customization Points
```
- PROJECT_DIR: /path/to/project
- BUILD_COMMAND: npm run build
- OUTPUT_DIR: .next/ or dist/
- TYPE_CHECK: npx tsc --noEmit
```

## Scope
**GENERIC TEMPLATE** - Works with most JavaScript/TypeScript projects
