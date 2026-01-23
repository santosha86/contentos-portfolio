# pr

Create a GitHub pull request with proper description.

## Description
Analyzes commits on current branch, generates PR title and description, and creates the PR using GitHub CLI.

## Instructions

1. **Check prerequisites**:
   ```bash
   gh auth status  # Verify GitHub CLI is authenticated
   git status      # Check for uncommitted changes
   ```

2. **Get branch info**:
   ```bash
   git branch --show-current
   git log main..HEAD --oneline  # Commits to include
   git diff main..HEAD --stat    # Files changed
   ```

3. **Push branch if needed**:
   ```bash
   git push -u origin <branch-name>
   ```

4. **Generate PR content**:
   - Title: Summarize the main change
   - Body: Include summary, changes list, test plan

5. **Create PR**:
   ```bash
   gh pr create --title "<title>" --body "$(cat <<'EOF'
   ## Summary
   <bullet points of main changes>

   ## Changes
   <list of modified files/features>

   ## Test Plan
   - [ ] <testing steps>

   ## Screenshots (if UI changes)
   <if applicable>

   ---
   🤖 Generated with [Claude Code](https://claude.com/claude-code)
   EOF
   )"
   ```

6. **Return PR URL** for user to review

## Parameters
- `--draft`: Create as draft PR
- `--base <branch>`: Target branch (default: main)
- `--reviewer <user>`: Request review

## Examples
```
/pr                      # Create PR to main
/pr --draft              # Create draft PR
/pr --base develop       # PR to develop branch
/pr --reviewer @team     # Request team review
```

## Customization Points
```
- BASE_BRANCH: main
- PR_TEMPLATE: (customize body format)
```

## Scope
**GENERIC TEMPLATE** - Works with any GitHub repository
