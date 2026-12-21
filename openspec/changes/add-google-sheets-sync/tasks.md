# Tasks

Every group starts with failing tests written from `specs/google-sheets-sync/spec.md` and confirms they fail for the expected reason before writing implementation code. Each UI group ends with Playwright verification and reviewed desktop and phone screenshots.

## 1. Shared row parser and Google Sheets data mapping

- [ ] 1.1 Write failing unit tests in `tests/unit/googleSheets.test.ts` covering: extracting a spreadsheet ID from full Google Sheets URLs (with `/edit`, `#gid=...`, query params), accepting a bare spreadsheet ID, rejecting blank or non-Sheets URLs, converting 2D `values` arrays into records (including extra/unnamed columns, blank lines, and short rows with missing trailing cells), mapping HTTP 401/403/404, a 403 saying the Sheets API is disabled, missing `Balance History` tab, and network errors to plain-language messages, and building the exact request address with the quoted and URL-encoded `Balance History` tab name. Confirm the tests fail as expected with `npm test`.
- [ ] 1.2 Extract shared `parseBalanceRows` from `src/balances/parseBalanceFile.ts` so CSV parsing and Google Sheets sync share identical validation, row-number reporting, and UTC moment parsing, and verify existing unit tests in `tests/unit/parseBalanceFile.test.ts` still pass.
- [ ] 1.3 Build pure helper functions in `src/sync/` (`extractSpreadsheetId`, `sheetValuesToRecords`, `classifySyncError`) and verify all unit tests in `tests/unit/googleSheets.test.ts` pass with `npm test` and `npm run typecheck`.

## 2. Connect, persist, and disconnect a Google Sheet

- [ ] 2.1 Write failing Playwright tests in `tests/e2e/google-sheets-sync.spec.ts` for connecting by full URL, connecting by bare ID, rejecting invalid/blank input, persisting the connection across page reloads, disconnecting without deleting saved balances, and showing the setup message when `VITE_GOOGLE_CLIENT_ID` is not configured while keeping CSV import working. Include the Sync control being disabled with no sheet connected. Run the missing-Client-ID test in the second Playwright project (port `5174`, empty Client ID) and every other test with a fake Client ID set by the test server, so results never depend on the owner's `.env.local`. Confirm they fail for the expected reason.
- [ ] 2.2 Add `.env.example` documenting `VITE_GOOGLE_CLIENT_ID`, add the exception `!.env.example` to `.gitignore` (and confirm with `git check-ignore` that `.env.example` is no longer ignored and `.env.local` still is) and add local settings storage in `localStorage` (`src/storage/syncSettingsStore.ts`, leaving the IndexedDB balances database untouched) to persist `spreadsheetId` and `lastSyncedAt`. Verify `npm run typecheck` and `npm run lint` pass.
- [ ] 2.3 Build the Google Sheets connection UI on `src/screens/ImportScreen.tsx` (paste URL/ID form, connected state, disconnect button, and missing-Client-ID guidance) alongside the existing CSV upload control. Verify the Group 2 Playwright scenarios pass and review desktop and phone screenshots.

## 3. Browser-only Google Sign-In and Balance History sync

- [ ] 3.1 Create made-up Sheets API JSON fixtures (`tests/fixtures/sheets/`) matching valid 3-account data, unchanged re-sync, corrected balance/fixed blank `Class`, missing required column, and invalid balance row, plus a Playwright test helper that intercepts the Google Identity Services script address and serves a fake token client (with no test hook in the app) and intercepts `https://sheets.googleapis.com/v4/spreadsheets/*` via `page.route()`. Verify no real Google network calls occur.
- [ ] 3.2 Write failing unit tests (`tests/unit/googleAuth.test.ts`) for in-memory token reuse before expiry, prompting again after expiry or reset, and requesting only `spreadsheets.readonly`, plus failing Playwright tests in `tests/e2e/google-sheets-sync.spec.ts` for first sync, unchanged re-sync, updated balance/fixed `Class`, syncing-in-progress disabled state, the sign-in prompt on the first Sync, and a Google 401 clearing the token, last-synced timestamp persistence, and zero Google requests on app load before clicking Sync. Confirm they fail for the expected reason.
- [ ] 3.3 Build lazy-loaded Google Identity Services token client (`src/sync/googleAuth.ts`) and read-only Sheets API fetcher (`src/sync/googleSheets.ts`) requesting `Balance History` with `valueRenderOption=FORMATTED_VALUE`, and wire Sync into `src/App.tsx` and `src/screens/ImportScreen.tsx`. Verify all Group 3 unit and Playwright tests pass.
- [ ] 3.4 Verify the connected, syncing, and post-sync states (including Accounts and Overview updates) in Playwright and review desktop and phone screenshots.

## 4. Error handling and data safety

- [ ] 4.1 Write failing Playwright tests in `tests/e2e/google-sheets-sync.spec.ts` for every failure scenario: cancelled Google sign-in, a blocked sign-in window, HTTP 403 permission error, a 403 for the Sheets API not being enabled, HTTP 404 not-found error, missing `Balance History` tab, offline/network failure, and invalid row/missing required column — confirming each shows a plain-language alert, keeps previously saved balances intact, and preserves the previous last-synced time. Confirm they fail for the expected reason.
- [ ] 4.2 Complete error handling in `src/sync/googleAuth.ts`, `src/sync/googleSheets.ts`, and `src/App.tsx` (including clearing cached in-memory tokens on HTTP 401) so every failure is all-or-nothing. Verify all Group 4 Playwright tests pass and review desktop and phone screenshots of the error state.

## 5. Final check and live setup docs

- [ ] 5.1 Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run scan-secrets`, and verify every scenario in `specs/google-sheets-sync/spec.md` maps to a passing automated test. Confirm `tests/e2e/no-outside-requests.spec.ts` still passes unchanged: it never clicks Sync, so it must keep seeing no outside requests.
- [ ] 5.2 Change the README sentence "makes no outside requests" to say the app contacts Google only when the owner clicks Sync, and update `README.md` with step-by-step Google Cloud Console setup instructions (Testing mode, `spreadsheets.readonly`, `http://localhost:5173`, `.env.local`) and confirm no personal IDs or secrets are committed.
- [ ] 5.3 Owner only: manual smoke test with the owner's real `.env.local` Client ID and real private Tiller Google Sheet (outside git) to confirm live sign-in and Balance History sync succeed in Chrome. The assistant does not open `.env.local` or the real sheet, and the owner reports the result.

## Workflow follow-up

- Archive `add-google-sheets-sync` once all tasks and review checks are complete.
