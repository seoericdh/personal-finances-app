# AGENTS.md: Personal Finances App

Also follow the shared context in `../AGENTS.md`, if it exists.

## Before writing code

1. Read `docs/context.md` and the change you are working on in `openspec/changes/`.
2. Only build a change after the owner has approved its proposal, specs, design and tasks.
3. Write tests from the spec scenarios first, and confirm they fail for the expected reason.
4. Then write the code that makes them pass.

## Code development rules

- **Verify with Playwright before moving on.** After each change, run the app in a browser with Playwright, check every requirement the change affects, and take a screenshot. Look at the screenshot and confirm it shows the expected result. Do not start the next task until this passes. If a change has no screen of its own, verify it through a screen that uses it. If that isn't possible yet, stop and say so.
- **Show the evidence.** Report which requirements were checked and where the screenshots are. Use made-up data in them.
- **No code comments.** Use clear names and small functions instead. Put explanations in the docs or in chat. Lines a tool needs in order to run, such as `#!/bin/sh`, and tool directives such as `@ts-expect-error` are allowed.

## Rules

- Never weaken, skip or delete a test to make it pass. If a test looks wrong, stop and ask.
- If a requirement is unclear, ask. Don't guess.
- Keep net worth calculations separate from the screens, so a later mobile app can reuse them.
- This repository and its website are public. Never commit real financial data, bank exports, keys, or personal details. Use made-up data.

## Code review mailbox

- When asked to request a code review from the other agent, follow `mailbox/PROTOCOL.md`.
- Claude drops requests in `mailbox/to-agy/`; Antigravity drops requests in `mailbox/to-claude/`. Each Stop hook triggers the other agent automatically (capped at 2 rounds per turn).
