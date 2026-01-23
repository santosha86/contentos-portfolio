# commit

Create a well-formatted conventional commit.

## Description
Analyzes staged changes, generates a conventional commit message, and creates the commit. Follows the Conventional Commits specification.

## Instructions

1. **Check git status**:
   ```bash
   git status --short
   git diff --staged --stat
   ```

2. **If no staged changes**, ask user what to stage or stage all:
   ```bash
   git add -A  # if user confirms
   ```

3. **Analyze changes** to determine:
   - Type: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
   - Scope: affected area (e.g., `auth`, `api`, `ui`)
   - Breaking changes

4. **Generate commit message** following format:
   ```
   <type>(<scope>): <description>

   <body - what and why>

   <footer - breaking changes, references>
   ```

5. **Create commit**:
   ```bash
   git commit -m "$(cat <<'EOF'
   <message>

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>
   EOF
   )"
   ```

6. **Show result**:
   ```bash
   git log --oneline -1
   ```

## Parameters
- `message` (optional): Override auto-generated message
- `--amend`: Amend previous commit (use carefully)
- `--no-verify`: Skip pre-commit hooks

## Examples
```
/commit                  # Auto-generate message from changes
/commit "fix auth bug"   # Use provided message
/commit --amend          # Amend last commit
```

## Commit Types
| Type | When to Use |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `style` | Formatting, no code change |
| `refactor` | Code change, no feature/fix |
| `test` | Adding tests |
| `chore` | Maintenance tasks |

## Customization Points
```
- PROJECT_DIR: /path/to/project
- COMMIT_FOOTER: 🤖 Generated with [Claude Code]
```

## Scope
**GENERIC TEMPLATE** - Works with any git repository
