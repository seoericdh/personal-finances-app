# Personal Finances App

A net worth tracker that runs in your browser and installs as an app. Import your balances from [Tiller](https://www.tillerhq.com/), and see your net worth today, how it changed since last month, and a daily chart of it over time. Open any account to see its own daily balance.

Your financial data never leaves your device. The app has no server of its own (GitHub Pages only hands out its files), contacts Google only when you click Sync on the Import tab, and keeps imported balances in your browser's own storage.

This repository and its website are public. All figures in the tests, fixtures and screenshots are made up. Never commit a real export.

## What it shows

- **Overview:** net worth (assets minus what you owe), the change since the end of last month, and a daily chart with 1 month, 3 months, 12 months and All time ranges. Hover or use the arrow keys to see a day's net worth, assets and liabilities.
- **Accounts:** every account with its latest balance and the date of that balance. Select one to see its own chart. Credit cards read "owed", "credit" or "No balance". Accounts that are neither an asset nor a liability, and balances more than 7 days old, are flagged.
- **Import:** syncs balances and transactions from your Tiller Google Sheet, or loads CSV exports, and reports how many were added, updated or already there.
- **Events:** keeps a running tally of spending for something specific, such as a wedding. Tag imported transactions to an event, log spending by hand, and set an optional budget. Refunds reduce the total. Events are separate from net worth.
- Amounts are shown in whole dollars.

## Install the app

The app is published at https://seoericdh.github.io/personal-finances-app/.

1. Open that address in Chrome.
2. Click the install icon at the right of the address bar.

It then opens in its own window from the Dock or Launchpad, and works without a connection. Only Sync needs one. A new version downloads in the background and starts the next time you open the app after closing all its windows.

### Move your data from the local address

The browser keeps data separately for each address, so the published app starts empty.

1. In the local app, open **Events** and choose **Save events to a file**.
2. In the published app, open **Events**, choose **Restore from a file** and pick that file.
3. Open **Import**, paste your sheet URL, click **Connect sheet**, then **Sync from Google Sheets**. If you import CSV files instead, choose your balance and transaction files again.

### Publishing

Each push to `main` runs the tests, then builds and publishes the app. If a test fails, the published version stays as it was. It needs these settings once:

- In the GitHub repository, **Settings → Pages → Source**: **GitHub Actions**.
- **Settings → Secrets and variables → Actions → Variables**: `VITE_GOOGLE_CLIENT_ID`, your OAuth Client ID.
- In Google Cloud Console, add `https://seoericdh.github.io` under **Authorized JavaScript origins**.

Every site under `seoericdh.github.io` shares browser storage, so publish only code you trust there.

## Run it locally for development

1. `npm install`
2. `npx playwright install chromium` (once, downloads the test browser)
3. `npm run dev`, then open http://localhost:5173

Always open the local app at this exact address. The browser keeps the saved balances separately for each address, so a different address or port shows no data. The dev server refuses to start on another port for this reason.

## Import your balances

You can sync balances directly from your private Tiller Google Sheet or upload a CSV export.

### Option A: Sync from Google Sheets (one-time setup)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a free project (for example, `Personal Finances Local`).
2. Enable the **Google Sheets API**.
3. Open **Google Auth Platform → Audience** (OAuth consent screen): choose **External**, keep the publishing status in **Testing**, and add only your own Gmail address under **Test users**.
4. Under **Data Access** (Scopes), add `https://www.googleapis.com/auth/spreadsheets.readonly`.
5. Under **Clients**, create an **OAuth Client ID** of type **Web application**, add `http://localhost:5173` under **Authorized JavaScript origins**, and copy the Client ID.
6. Copy `.env.example` to `.env.local` (which git ignores) and set:
   ```
   VITE_GOOGLE_CLIENT_ID=your-real-client-id.apps.googleusercontent.com
   ```
7. Restart `npm run dev`, open the **Import** tab, paste your Tiller Google Sheet URL (or spreadsheet ID), click **Connect sheet**, and click **Sync from Google Sheets**.

Google sign-in runs directly in your browser with read-only access (`spreadsheets.readonly`). The access token stays in memory only and expires after about an hour, so syncing on a new day may prompt a quick account-picker click. No private key files or Google IDs are stored in git.

### Option B: Upload a CSV file

1. In your Tiller spreadsheet, open the **Balance History** sheet.
2. Choose File, then Download, then Comma Separated Values (.csv).
3. In the app, open the **Import** tab and choose the file.

The file needs the columns Date, Time, Account, Institution, Account ID, Balance, Type and Class. Extra columns are ignored. If anything in the file is unusable, the app names the problem and saves nothing from that file, so it is safe to try again.

Importing the same file again changes nothing. Importing a newer export adds the new balances, and corrects any past balance that was changed. Balances are kept in your browser until you clear its site data.

How the export is read:

- Tiller writes the Date and Time in UTC. Each balance is placed on the day it falls on in your own time zone. A balance with no time stays on its listed date.
- A positive credit card balance is money owed, and a negative one is a credit in your favor.
- If one account has two balances at the same date and time, the larger one is kept.

Keep real exports in the `data/` folder. Git ignores it, along with all `.csv` and `.xlsx` files except the made-up ones in `tests/fixtures/`.

## Import your transactions

Events need your Tiller **Transactions** tab. Sync reads it together with Balance History, using the same read-only sign-in. If the Transactions tab is missing or has a problem, balances are still saved and the Import tab says what is wrong with transactions.

You can also upload a CSV file: download the Transactions tab as a CSV file, then use **Choose transactions file** on the Import tab. The file needs the columns Date, Description, Category, Amount, Account and Transaction ID. Each transaction is kept once, by its Transaction ID, so importing again adds only new ones and corrects changed ones.

## Events

1. Open the **Events** tab and create an event, for example "Wedding".
2. Open it and choose **Add transactions** to tag imported ones, or **Log spending** for something that never went through your accounts. A transaction belongs to one event at most. Tag the original purchase, not the card payment that settles it.
3. Set a budget in whole dollars if you want to see what is left or how far over you are.

Events, tags and hand-logged entries are stored only in this browser. Use **Save events to a file** on the Events tab to keep a copy, and **Restore from a file** to bring it back. The file holds event names, budgets, the IDs of tagged transactions and your hand-logged entries, but no transaction descriptions or amounts. Restoring replaces what is in the browser, after you confirm. After a restore, import your transactions again. An event says how many of its tagged transactions are not imported yet.

## Test the app

- `npm test`: unit tests for the calculations (Vitest)
- `npm run test:e2e`: browser tests (Playwright), on a desktop and a phone-sized screen. They run in a fixed time zone (UTC-5) with the date fixed at March 20, 2026, so results never depend on when they run. One of them checks that the app makes no request to any address but its own.

## How it was planned

The app was planned with [OpenSpec](https://github.com/Fission-AI/OpenSpec): agree on what to build, write the tests from that, then build.

- [Business context](docs/context.md): the problem, the user and the decisions so far
- Current specs (`openspec/specs/`): [net worth](openspec/specs/net-worth/spec.md), [account balances](openspec/specs/account-balances/spec.md), [balance import](openspec/specs/balance-import/spec.md), [Google Sheets sync](openspec/specs/google-sheets-sync/spec.md), [transaction import](openspec/specs/transaction-import/spec.md), and [spending events](openspec/specs/spending-events/spec.md)
- Archived changes (`openspec/changes/archive/`): [net worth tracking](openspec/changes/archive/2026-12-21-add-net-worth-tracking/proposal.md), [Google Sheets sync](openspec/changes/archive/2026-12-21-add-google-sheets-sync/proposal.md) and [spending events](openspec/changes/archive/2026-12-21-add-spending-events/proposal.md)

## Code checks

- `npm run format`: formats the code with Prettier
- `npm run lint`: checks the code with ESLint, including a rule that forbids code comments
- `npm test`: runs the Vitest unit tests
- `npm run test:e2e`: runs the Playwright browser tests
- `npm run typecheck`: checks the TypeScript types
- A Claude Code hook (`.claude/hooks/check-file.sh`) formats and lints the code files Claude edits, and sends any lint errors back to Claude to fix
- A second hook (`.claude/hooks/on-stop.sh`) runs when Claude tries to finish. If the code has changed since the tests last passed, it runs the unit tests and the browser tests, and blocks Claude if any test fails. Changes to documents alone do not run them. Then it sends any pending review request to Antigravity, a second coding agent. See the [review mailbox](mailbox/PROTOCOL.md). Stop `npm run dev` first, because the browser tests need port 5173.
- A git pre-commit hook (`.githooks/pre-commit`) scans staged changes with [gitleaks](https://github.com/gitleaks/gitleaks) and blocks the commit if it finds a secret. Install it once with `brew install gitleaks`.
- `npm run scan-secrets`: scans the whole git history for secrets

Run `npm install` first. It also switches git to use the hooks in `.githooks/`.
