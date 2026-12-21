# AGENTS.md: Personal Finances App

Also follow the shared context in `../AGENTS.md`, if it exists.

## Before writing code

1. Read `docs/context.md` and the change you are working on in `openspec/changes/`.
2. Only build a change after the owner has approved its proposal, specs, design and tasks.
3. Write tests from the spec scenarios first, and confirm they fail for the expected reason.
4. Then write the code that makes them pass.

## Rules

- Never weaken, skip or delete a test to make it pass. If a test looks wrong, stop and ask.
- If a requirement is unclear, ask. Don't guess.
- Keep net worth calculations separate from the screens, so a later mobile app can reuse them.
- This repository and its website are public. Never commit real financial data, bank exports, keys, or personal details. Use made-up data.
