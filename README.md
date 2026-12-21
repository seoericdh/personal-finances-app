# Personal Finances App

A net worth tracker, planned with [OpenSpec](https://github.com/Fission-AI/OpenSpec): agree on what to build before writing code.

**Status:** reviewing the first change. There is no app code yet. All figures are made up.

## Review in this order

1. [Business context](docs/context.md): the problem, the user and the decisions so far
2. [Proposal](openspec/changes/add-net-worth-tracking/proposal.md): is this the right problem and scope?
3. Specs: does each one define "done" correctly, and what is missing?
   - [Net worth](openspec/changes/add-net-worth-tracking/specs/net-worth/spec.md)
   - [Account balances](openspec/changes/add-net-worth-tracking/specs/account-balances/spec.md)
   - [Balance import](openspec/changes/add-net-worth-tracking/specs/balance-import/spec.md)

The design and task list come after these are approved.

## How OpenSpec is organized

- `openspec/changes/`: proposed changes, one folder each
- `openspec/specs/`: what the app does today. It is empty until the first change is built and archived.

## Run the app

1. `npm install`
2. `npx playwright install chromium` (once, downloads the test browser)
3. `npm run dev`, then open http://localhost:5173

Always open the app at this exact address. The browser keeps the saved balances separately for each address, so a different address or port shows no data. The dev server refuses to start on another port for this reason.

Browser tests: `npm run test:e2e`. They run in a fixed time zone (UTC-5) with the date fixed at March 20, 2026, so results never depend on when they run.

## Code checks

- `npm run format`: formats the code with Prettier
- `npm run lint`: checks the code with ESLint, including a rule that forbids code comments
- `npm test`: runs the Vitest unit tests
- `npm run test:e2e`: runs the Playwright browser tests
- `npm run typecheck`: checks the TypeScript types
- A Claude Code hook (`.claude/hooks/check-file.sh`) runs both on every file Claude edits, and sends any errors back to Claude to fix
- A second hook (`.claude/hooks/run-tests.sh`) runs the unit tests and the browser tests when Claude tries to finish, and blocks it if any test fails
- A git pre-commit hook (`.githooks/pre-commit`) scans staged changes with [gitleaks](https://github.com/gitleaks/gitleaks) and blocks the commit if it finds a secret. Install it once with `brew install gitleaks`.
- `npm run scan-secrets`: scans the whole git history for secrets

Run `npm install` first. It also switches git to use the hooks in `.githooks/`.
