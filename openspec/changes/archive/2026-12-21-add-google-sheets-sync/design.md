# Design

## Context

Today the app is 100% client-side (React + TypeScript + Vite + IndexedDB) and imports balances from a manually downloaded CSV file via [parseBalanceFile.ts](../../../src/balances/parseBalanceFile.ts) and [mergeBalances.ts](../../../src/balances/mergeBalances.ts). See [proposal.md](proposal.md) for motivation and [specs/google-sheets-sync/spec.md](specs/google-sheets-sync/spec.md) for required behavior.

```
+----------------------------------------------------------------------+
| Browser App (http://localhost:5173)                                  |
|                                                                      |
|  [ImportScreen / Sync Button]                                        |
|       |                                                              |
|       | (only on user click)                                         |
|       v                                                              |
|  [googleAuth.ts] --- OAuth popup (spreadsheets.readonly) ---> Google |
|       |                                                       GIS    |
|       | in-memory access token (~1 hr)                               |
|       v                                                              |
|  [googleSheets.ts] -- GET values/'Balance History' ---------> Sheets |
|       |               valueRenderOption=FORMATTED_VALUE       API v4 |
|       | 2D string grid (string[][])                                  |
|       v                                                              |
|  [sheetRowsToRecords()] -> [parseBalanceRows()] -> [mergeBalances()] |
|       ^                                                   |          |
|       | (shared validation)                               v          |
|  [parseBalanceFile()] (CSV fallback)               [IndexedDB]       |
|                                               (balances only)        |
|  [syncSettingsStore] -> localStorage (sheet ID, last synced)         |
+----------------------------------------------------------------------+
```

## Goals / Non-Goals

**Goals:**

- Stay strictly browser-only: no backend server and no private key files stored on the Mac.
- Reuse 100% of existing balance parsing, UTC time-zone conversion, deduplication, and merge logic across both CSV import and Google Sheets sync.
- Keep all real personal details (Client ID, Spreadsheet ID, financial rows) out of git.
- Make every sync scenario testable offline in Vitest and Playwright using made-up data and mocked Google responses.
- Structure the Google Sheets reader by tab name so Phase 2 (`Transactions`) can reuse it later.

**Non-Goals:**

- Writing back to Google Sheets.
- Silent background syncing when the user has not clicked Sync (not supported safely in browser-only OAuth without a backend).
- Supporting Google Drive Picker (`drive.file`) in this first sync version.

## Decisions

### Browser-only OAuth with Google Identity Services (GIS)

Use Google's official browser-side **Google Identity Services (GIS) Token Client** (`google.accounts.oauth2.initTokenClient`) with the single read-only scope `https://www.googleapis.com/auth/spreadsheets.readonly`.

- The access token stays in memory only (React/module state) and is never written to `localStorage` or IndexedDB.
- Calling `requestAccessToken` is always triggered by a user click so browser popup blockers allow it.
- The permission is wider than the one Tiller sheet: `spreadsheets.readonly` lets the token read every spreadsheet in the owner's Google account. The token lives only in memory and expires after about an hour, which limits the exposure. A narrower permission (`drive.file`) exists but needs Google's file picker, which this version does not use.
- *Alternative:* A local Node/Vite backend with a Service Account JSON key file gives zero-click sync, but introduces a long-lived private key file on disk and a server layer. Browser-only OAuth trades 1 click per session for much lower credential risk and easier future reuse on mobile/web.

### Load the GIS script on demand (lazy-loaded)

Rather than adding `<script src="https://accounts.google.com/gsi/client">` to `index.html`, load the GIS script dynamically only when the user actually clicks Sync.

- Opening Overview, Accounts, or Import makes **zero** outside network requests — preserving fast offline startup and keeping existing privacy behavior intact until the user asks to sync.
- *Alternative:* Loading the script in `index.html` is simpler, but contacts Google on every page load even when the user just wants to view saved net worth.

### Read `Balance History` via Sheets API v4 with `FORMATTED_VALUE`

Call `GET https://sheets.googleapis.com/v4/spreadsheets/{spreadsheetId}/values/'Balance History'?valueRenderOption=FORMATTED_VALUE` with `Authorization: Bearer {accessToken}`.

- The tab name has a space, so the range is wrapped in single quotes and URL-encoded in the request: `values/%27Balance%20History%27`. A unit test covers the exact request address.

- `FORMATTED_VALUE` returns the exact display strings Tiller writes (`3/18/26`, `5:00 PM`, `$5,000.00`), matching CSV downloads cell-for-cell.
- Handle short rows (Sheets API omits trailing empty cells in a row) by padding missing trailing cells to `""` when mapping headers to objects.
- *Alternative:* `UNFORMATTED_VALUE` returns Google Sheets serial date numbers (days since Dec 30, 1899), which would require a second date/time parser and risk diverging from CSV behavior.

### Refactor `parseBalanceFile.ts` to share `parseBalanceRows`

Extract `parseBalanceRows(columns: string[], rows: Record<string, string>[])` inside `src/balances/parseBalanceFile.ts` (or a sibling `src/balances/parseBalanceRows.ts`).

- `parseBalanceFile(csvText)` calls Papa Parse, then delegates to `parseBalanceRows`.
- `parseSheetValues(values: string[][])` converts the 2D array (header row + data rows, skipping blank rows while keeping spreadsheet row numbers accurate) and delegates to `parseBalanceRows`.
- All existing CSV validation, error messages ("Row N: ..."), all-or-nothing rejection, UTC handling, and `mergeBalances` behavior stay identical for both sources.

### Store `spreadsheetId` and `lastSyncedAt` in `localStorage`

Keep the two settings, `{ spreadsheetId: string; lastSyncedAt: string | null }`, in the browser's `localStorage` behind a small storage module (`src/storage/syncSettingsStore.ts`). The IndexedDB database stays at version `1`, and `balanceStore.ts` is not changed.

- Upgrading IndexedDB to version `2` would run its upgrade step against the owner's real saved balances. The current step creates the `balances` store without checking whether it exists, so a bump would throw, cancel the upgrade and lock the app out. Tests always start with an empty browser, so they would never catch it. `localStorage` has no versions and no upgrades, so this risk does not exist.
- Clearing site data still clears the balances and the settings together.
- Store the values as JSON under one key. A missing or unreadable value means "not connected", and never an error.
- *Alternative:* a second IndexedDB store at version `2`. It would also need every file that opens the database to share one open function and one version number, plus a test that plants a version `1` database before loading the app.

### Configuration via gitignored `.env.local`

Read the OAuth Client ID from `import.meta.env.VITE_GOOGLE_CLIENT_ID`.

- Commit a `.env.example` file showing `VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`.
- `.gitignore` already ignores `.env` and `.env.*`, so `.env.local` stays strictly on the owner's Mac. The same `.env.*` rule would also ignore `.env.example`, so add the exception `!.env.example` to `.gitignore`.
- If `VITE_GOOGLE_CLIENT_ID` is empty, the Import screen shows clear setup instructions for Google Sheets sync while keeping CSV import fully usable.

### Testable architecture without real Google traffic

Separate pure functions from browser/network adapters:

- **Pure functions (`src/sync/`):**
  - `extractSpreadsheetId(input: string): string | null` — parses full Google Sheets URLs or bare IDs.
  - `sheetValuesToRecords(values: string[][])` — maps Google Sheets `values` arrays into `{ columns, rows }` for `parseBalanceRows`.
  - `classifySyncError(status: number, body?: unknown)` — maps HTTP 401/403/404/400 (missing tab) and network errors into plain-language messages. A 403 whose body says the Sheets API is disabled (`SERVICE_DISABLED`) gets its own message, because the usual "check the spreadsheet URL and account" advice would be wrong for it.
- **Browser adapters (`src/sync/`):**
  - `googleAuth.ts` — wraps GIS token requests and tracks the in-memory token + expiry timestamp. Playwright simulates sign-in approval, cancellation, a blocked pop-up and token expiry by intercepting the GIS script address (`https://accounts.google.com/gsi/client`) with `page.route()` and serving a fake `google.accounts.oauth2.initTokenClient`. The app contains no test-only hook or global, so no test code ships in production.
  - `googleSheets.ts` — calls `fetch` against `https://sheets.googleapis.com/v4/spreadsheets/...`, which Playwright intercepts cleanly with `page.route()` using made-up fixture data.

### Test configuration for the Client ID

The dev server reads `.env.local`, so tests must not depend on whether the owner has one.

- The default Playwright server starts with `VITE_GOOGLE_CLIENT_ID` set to a fake value (`test-client-id.apps.googleusercontent.com`). Values set in the process environment take priority over `.env.local`, so the owner's real ID is never used by tests.
- A second Playwright project runs a second dev server on port `5174` with the Client ID empty. It runs only the "Missing Google Client ID setup" scenario. The `strictPort` setting in `vite.config.ts` stays on for the default port.
- *Alternative:* a unit test of the missing-ID state. It is lighter, but it does not prove the screen renders.

### One-time Google Cloud Console setup (for the owner)

1. Go to Google Cloud Console and create a free project (e.g., `Personal Finances Local`).
2. Enable **Google Sheets API**.
3. Open **Google Auth Platform → Audience / OAuth consent screen**: choose **External**, keep publishing status in **Testing**, and add only your own Gmail address under **Test users**.
4. Under **Data Access / Scopes**, add `https://www.googleapis.com/auth/spreadsheets.readonly`.
5. Under **Clients**, create an **OAuth Client ID** of type **Web application**, add `http://localhost:5173` under **Authorized JavaScript origins**, and copy the Client ID into `.env.local` as `VITE_GOOGLE_CLIENT_ID=...`.

## Risks / Trade-offs

- **In-memory access token expires after ~1 hour** → Cached balances still display instantly from IndexedDB; clicking Sync prompts a 1-click Google account chooser to mint a fresh token.
- **Google Cloud "Testing" mode has a 7-day consent window** → Expected and fine for a 1-click Sync button; avoids Google's public app verification process while keeping the app private to the owner's Gmail.
- **Browser popup blockers** → Only call `requestAccessToken` directly inside a Sync button click handler, never inside `useEffect` on page load.
- **Owner renames the `Balance History` tab in Google Sheets** → Show a clear error naming `Balance History` so the owner knows why the fetch failed.
- **Sheets API omits trailing blank cells in rows** → Pad each row to the header length before mapping to column names, so a trailing blank `Class` or extra column still parses accurately.
- **401 Unauthorized from a revoked or stale token** → Clear the cached in-memory token and tell the user to click Sync again (or automatically retry sign-in on next click).
