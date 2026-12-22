# Mailbox Protocol

This project uses a two-way file-based mailbox so **Claude CLI** and **Antigravity CLI** can trigger each other for read-only reviews on the same machine.

## Folders

- `mailbox/to-agy/` — pending review requests from **Claude** for **Antigravity** (triggers `.claude/hooks/on-stop.sh`).
- `mailbox/to-claude/` — pending review requests from **Antigravity** for **Claude** (triggers `.agents/hooks.json`).
- `mailbox/reviews/` — completed reviews from either tool (`<num>-agy-review-round-<n>.md` or `<num>-claude-review-round-<n>.md`).
- `mailbox/archive/` — handled requests moved here automatically by the hook.
- `mailbox/.state/` — per-session round counters and error logs managed automatically by the hooks.

## Requesting a Review

1. Finish your changes and run relevant tests.
2. Create a numbered Markdown file in the other tool's inbox using the next 3-digit prefix (for example `006-review-events.md`):
   - **If you are Claude:** write to `mailbox/to-agy/`.
   - **If you are Antigravity:** write to `mailbox/to-claude/`.

```markdown
# 006 — Short task title

- **From:** claude (or agy)
- **To:** agy (or claude)

## Summary of changes
- What changed and why.

## Files changed
- `src/...`
- `tests/...`

## Checks run
- Unit tests and Playwright verification results.
```

3. Finish your turn. Your Stop hook automatically calls the other CLI in read-only mode (with safe git and test commands allowed) and saves the review in `mailbox/reviews/`.

## Review Output Format

Every review must start with a single verdict line:

- `VERDICT: APPROVED` — changes meet the requirements and project rules.
- `VERDICT: CHANGES_REQUESTED` — specific fixes are required before finishing.

Follow the verdict with concise, actionable findings referencing exact file paths and requirements. Do not edit files and do not drop files into either inbox while acting as a reviewer.

## After a Review

The hook hands every saved review back to the Builder automatically, so the owner does not need to type anything.

- **`APPROVED`:** Builder summarizes the review, including optional suggestions, and stops. No edits, no new work and no new request without the owner's approval.
- **`CHANGES_REQUESTED`:** follow the two-round cap below.

## Two-Round Cap & Recursion Guard

- Each turn allows at most **2 review rounds** in either direction (hard-enforced by the hook scripts).
- **Round 1 (`CHANGES_REQUESTED`):** Builder reads the review in `mailbox/reviews/`, fixes the issues, drops a new numbered request in the reviewer's inbox, and finishes the turn for Round 2.
- **Round 2 (`CHANGES_REQUESTED`):** The cap is reached. Builder must **stop editing**, must **not** write another request, and must summarize the remaining findings for the owner.
- Headless review runs set `MAILBOX_REVIEW_ACTIVE=1` so the reviewer's own Stop hook exits immediately and can never trigger a recursive loop.
