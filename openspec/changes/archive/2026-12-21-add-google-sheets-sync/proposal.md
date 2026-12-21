# Proposal

## Why

Downloading a CSV from Google Sheets and uploading it every time balances update adds manual friction, which makes it easy to put off checking net worth. Connecting the app directly to Tiller's Google Sheet using browser-only Google Sign-In lets the owner refresh balances in one click while keeping the sheet private, with no backend server or private key files stored on the Mac.

## What Changes

- Connect a private Tiller Google Sheet by pasting its URL (or spreadsheet ID) once on the Import tab; the app saves the connection settings locally in the browser.
- Sign in with Google directly from the browser using read-only Google Sheets access (`spreadsheets.readonly`), with no backend server and no secret key files on disk.
- Fetch the `Balance History` tab from Google Sheets and pass its rows through the existing balance validation, time-zone conversion, deduplication, and merge pipeline.
- Show the same `added / updated / unchanged` import summary plus a "Last synced" timestamp, and allow disconnecting or changing the linked spreadsheet at any time.
- Keep manual CSV import working alongside Google Sheets sync as an offline backup and testing path.

Not included:

- Writing to or modifying the Tiller Google Sheet (read-only only).
- A backend server, service account key files, or silent background sync when the browser is closed.
- Syncing the `Transactions` tab (planned for Phase 2 spending clarity, though the Google Sheets client will be structured so another tab can be added later).
- Publishing the Google Sheet publicly or sharing data with a second person.
- Storing long-lived OAuth refresh tokens in the browser.

## Capabilities

### New Capabilities

- `google-sheets-sync`: connecting a private Tiller Google Sheet via browser-only Google Sign-In, fetching `Balance History` rows read-only, reporting sync results and errors cleanly, and remembering the linked sheet locally.

### Modified Capabilities

None. Manual CSV import (`balance-import`) continues working unchanged alongside Google Sheets sync.

## Impact

- Reuses and refactors [parseBalanceFile.ts](../../../src/balances/parseBalanceFile.ts) so CSV import and Google Sheets sync share the same row-validation function, while keeping calculations separate from screens.
- Updates [ImportScreen.tsx](../../../src/screens/ImportScreen.tsx), [App.tsx](../../../src/App.tsx), and a new settings module (`src/storage/syncSettingsStore.ts`, using `localStorage`) to manage the linked sheet and sync state. The balances database ([balanceStore.ts](../../../src/storage/balanceStore.ts)) is not changed.
- Introduces outbound network requests exclusively to Google Identity Services and the Google Sheets API when the user initiates a sync (never during automated tests, which mock Google responses with made-up data).
- Requires a one-time Google Cloud Console setup (free tier, Testing mode with the owner's Gmail as a test user) and a local gitignored `.env.local` variable (`VITE_GOOGLE_CLIENT_ID`).
