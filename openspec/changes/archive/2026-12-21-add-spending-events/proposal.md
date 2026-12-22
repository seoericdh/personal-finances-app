# Proposal

## Why

Net worth shows where the money is, not where it went for a specific goal. The owner wants a running tally of what a household project, such as the wedding, has cost so far, and whether that is within a budget. This is the first piece of phase 2, spending clarity.

## What Changes

- Import transactions from the Tiller Transactions sheet, by CSV file and by Google Sheets sync, without duplicates.
- **Events tab (the fourth tab):** create events such as "Wedding". Each event shows a big total of what has been spent, and an optional maximum budget with what is left or how far over it is.
- Tag transactions to an event by hand, one event per transaction. The total adds up everything imported, so the owner's and their partner's spending both count.
- Log spending by hand for costs that are not in the spreadsheet, such as cash.
- Refunds and returned deposits reduce the total.
- Save events, tags and hand-logged spending to a file and restore them from it, because they exist only in this browser.
- Events never change net worth.

Not included:

- Rules that tag transactions automatically.
- Charts, or a breakdown by category or vendor, for an event.
- Splitting one transaction between events, or recording only a share of a transaction.
- Telling apart the owner's and their partner's spending.
- Editing or deleting imported transactions. Corrections happen in the Tiller spreadsheet.
- Recurring or planned spending, and budgets that are not tied to an event.
- Detecting card payments and transfers automatically. The screen reminds the owner to tag the original purchase.

## Capabilities

### New Capabilities

- `transaction-import`: loading transactions from a Tiller export, or from the connected sheet, without duplicates or data loss.
- `spending-events`: creating events, tagging and logging spending, and the total and budget for each event.

### Modified Capabilities

- `google-sheets-sync`: one sync also reads the Transactions tab, and a problem with that tab does not stop balances from syncing.

## Impact

- New storage for transactions, tags, events and hand-logged spending. This is the first change to the browser database since version 1, so the upgrade must keep every saved balance.
- New Events tab and a Transactions upload on the Import tab.
- The Google sync reads a second tab. The sign-in permission stays read-only, and nothing contacts Google until the user clicks Sync.
- No new libraries are expected.
- Real transactions are more sensitive than balances. The repository and site are public, so all tests, fixtures and screenshots use made-up transactions, and real exports stay in the git-ignored `data/` folder.
