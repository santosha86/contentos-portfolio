# Save Session Skill

Save the current session context for future reference.

## Usage

```
/save-session [description]
```

## Arguments

- `description`: Optional brief description of what was accomplished

## When to Use

- At the end of a work session
- Before taking a break
- When switching to different work
- Before restarting Claude Code

## Instructions for Claude

When `/save-session` is invoked:

### Step 1: Gather Session Info

Collect:
- Date and time
- Tasks completed
- Files changed
- Pending items
- Git commits made

### Step 2: Create Session Log

Save to `.claude/sessions/YYYY-MM-DD_session.md`:

```markdown
# Session Log: YYYY-MM-DD

## Summary
[Brief description of work done]

## Completed Tasks
- Task 1
- Task 2

## Files Changed
- file1.ts
- file2.tsx

## Git Commits
- commit message 1
- commit message 2

## Pending Tasks
- Pending item 1
- Pending item 2

## Notes
[Any important context for next session]
```

### Step 3: Update Index

Append to `.claude/sessions/INDEX.md`:
```markdown
| Date | Description | File |
|------|-------------|------|
| YYYY-MM-DD | [description] | [link] |
```

### Step 4: Confirm

```
Session saved to: .claude/sessions/YYYY-MM-DD_session.md

To resume later:
1. Run: claude --resume
2. Or read: .claude/sessions/YYYY-MM-DD_session.md
```

## Session Directory Structure

```
.claude/sessions/
├── INDEX.md              # List of all sessions
├── 2026-02-11_session.md # Today's session
├── 2026-02-12_session.md # Tomorrow's session
└── ...
```

## Output

- Session log file created
- Index updated
- Confirmation message with resume instructions
