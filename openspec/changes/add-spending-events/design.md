# Design

## Context

The app stores balances in an IndexedDB database named `personal-finances`, version 1, with one object store, `balances`. Sync settings are in `localStorage`. Balances are parsed from a Tiller CSV or from the Google Sheet's `Balance History` tab by shared row parsing, merged by a stable key, and shown by screens that call plain calculation functions. See proposal.md for why.

Transactions are a new kind of data. Unlike balances they are one row per purchase, they are more sensitive, and the owner adds information to them (tags) that the spreadsheet does not know about.

## Goals / Non-Goals

**Goals:**
- Reuse the import pattern: parse, validate everything first, merge by key, report added, updated and unchanged.
- Keep tags where a re-import cannot overwrite them.
- Keep event totals in plain functions, away from the screens, like net worth.

**Non-Goals:**
- A general transactions browser or spending reports. The only transaction list is the picker inside an event.
- Any change to net worth calculations.

## Decisions

**Storage: IndexedDB version 2 with new stores, `balances` untouched, and one shared opener.** The upgrade step creates `transactions` (key: Transaction ID), `events` (key: event id), `eventTags` (key: Transaction ID, value: event id) and `manualEntries` (key: entry id, value includes its event id). The upgrade only adds stores, so saved balances cannot be lost. `balanceStore` and the new stores all open the database through one `openDatabase()` helper at version 2, which creates each store only if it does not exist yet. Any code that still opened version 1 would fail with a version error once the database is at 2, so no other opener may exist. Alternative: keep events in `localStorage`, as for sync settings. Rejected: hand-logged entries and tags can grow past comfortable `localStorage` size, and tags should be saved together with transactions in one database transaction.

**Tags live in their own store, keyed by Transaction ID.** A re-import replaces rows in `transactions` and never touches `eventTags`, so tags survive corrections, and a tag can exist before its transaction is imported (after a restore). Alternative: a tag field on the transaction. Rejected: merging would have to carry it over and a mistake would silently drop tags. A key of Transaction ID in `eventTags` also enforces one event per transaction without extra code.

**Amounts keep Tiller's sign, and the screen flips it.** Tiller writes spending as negative and income and refunds as positive (confirmed against the owner's real export). A hand-logged spending entry is stored as a negative amount and a refund as a positive one, the same convention. The event total is minus the combined sum of the tagged amounts and the hand-logged amounts: -(-$1,000 + -$75) is $1,075, and -(-$1,000 + $100) is $900. All of it is whole cents, like balances. Screens show whole dollars, as everywhere else in the app, so a list of items can differ from the total by a dollar of rounding. The transaction picker and the event's list both show spending as positive and refunds as negative, so a number does not change sign when it is tagged.

**Totals are a plain function.** `eventTotal(event, transactions, tags, manualEntries)` returns the total in cents, the count of tagged transactions that are not imported, and the amount left or over the budget. It lives in its own folder, `src/events/`, and imports nothing from React or from `src/netWorth/`, so net worth cannot change because of events.

**Import reuses the balance import's shape.** `parseTransactionFile` mirrors `parseBalanceFile`, with its own required columns and error messages. `mergeTransactions` mirrors `mergeBalances`: key by Transaction ID, count a changed date, description, category, amount or account as updated, and never delete. Transaction dates have no time, so no time zone conversion applies. The real export writes dates with a four-digit year (12/21/2026), where balances use two digits, so the date parser accepts both. Category is blank on every row of the real export, so it is read when present and never required to have a value. Money parsing is shared with the balance import, with the minus sign before the dollar sign and parentheses accepted for negatives.

**The Import screen shows two labeled results.** After an import or a sync, a Balances row and a Transactions row each show added, updated and unchanged. A message about the Transactions tab appears next to the balance counts and never replaces them.

**Sync reads two tabs, in a fixed order.** After the balances are fetched and saved, the sync fetches `Transactions`. If that tab is missing or invalid, balances stay saved and the result carries a message about transactions. The sign-in permission (`spreadsheets.readonly`) already covers both tabs, so no new permission is requested. A balances failure still stops the whole sync as today. The last-synced time is recorded when balances succeed. Alternative: all or nothing. Rejected: a sheet without a Transactions tab is normal for someone who only wants net worth, and it must not break the feature that already works.

**The Events tab is one tab with two views.** The list of events, and one event's page, which holds the total, the budget, the list of its items, the log form and the picker. This keeps to a single new tab in the tab bar, as agreed, and needs no router.

**Backup file is JSON with a version number.** `{ "version": 1, "events": [...], "tags": [{ "transactionId", "eventId" }], "manualEntries": [...] }`. It holds no transaction details. Restoring validates the whole file before saving, then replaces the three stores in one database transaction, so a bad file or a failure leaves the old data in place.

**Over budget is shown with an outline and words.** It follows the app's rule for warnings (an outlined box, not a color, and yellow stays for the selected tab). The total uses the same large figure style as the net worth figure, a size smaller.

## Risks / Trade-offs

- [Other Tiller users' Transactions exports may differ from the owner's: column order, date format, sign of spending] → The columns the app needs are found by name, and unusable files are rejected with an error that names the problem, as for balances.
- [Real transactions are sensitive and the repository is public] → All fixtures, tests and screenshots use made-up transactions. Real exports stay in the git-ignored `data/` folder. No transaction data is logged or sent anywhere, and a Playwright test checks that using events makes no outside requests.
- [Events and tags exist only in this browser, so clearing site data loses them] → The backup file is part of this change, and the Events tab reminds the owner it exists.
- [The IndexedDB upgrade could fail on a browser with a blocked or open older tab] → The upgrade only adds stores. A test opens a version 1 database with saved balances and checks they are intact after the upgrade.
- [Tagging a card bill payment as well as the purchase would count the spend twice] → The picker reminds the owner to tag the original purchase. Automatic detection is out of scope.
- [A very long transaction list slows the picker] → Newest first with a search box. If it proves slow with the owner's real volume, paging is a follow-up and does not change the specs.
- [One event per transaction means a shared purchase cannot be split] → Accepted for now and listed as not included.

## Migration Plan

Opening the app after the update upgrades the database from version 1 to 2 in the browser, with no action by the owner. Rolling the code back is not enough: browsers refuse to open a version 2 database with code that asks for version 1, so the older app would fail until the site's data is cleared, which also deletes saved balances. Balances can be restored by importing the file or syncing again, and events from the backup file, so a rollback plan is to revert the code and restore from those.

## Open Questions

- Where exactly the "Save events to a file" and "Restore from a file" buttons sit on the Events tab can be decided while building, after seeing the screen.
