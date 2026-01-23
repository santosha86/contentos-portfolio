# explore

Explore and understand a codebase structure.

## Description
Uses the Explore subagent to thoroughly search and understand code patterns, architecture, and implementations. Much more thorough than manual Grep/Read.

## Instructions

1. **Use the Task tool with Explore agent**:
   ```
   Task({
     subagent_type: "Explore",
     prompt: "<user's question or search>",
     description: "Explore codebase"
   })
   ```

2. **For common explorations**:

   **"How does X work?"**
   - Find entry points
   - Trace data flow
   - Identify key files

   **"Where is X implemented?"**
   - Search for class/function definitions
   - Check imports and exports
   - Find usage patterns

   **"What's the project structure?"**
   - List directories
   - Identify patterns (MVC, feature-based, etc.)
   - Map dependencies

3. **Report findings**:
   - Key files with line numbers
   - Architecture diagram (ASCII)
   - Recommendations

## Parameters
- `query`: What to explore (required)
- `--thorough`: Very detailed exploration
- `--quick`: Fast overview only

## Examples
```
/explore "How does authentication work?"
/explore "Where are API routes defined?"
/explore "What's the database schema?"
/explore --thorough "How does content generation work?"
```

## When to Use
- Understanding new codebase
- Finding implementations
- Tracing data flow
- Before making architectural changes

## Customization Points
```
- KEY_DIRECTORIES: src/, lib/, app/
- IMPORTANT_FILES: README.md, package.json
```

## Scope
**GENERIC TEMPLATE** - Works with any codebase
