# Proposal

## Why

The owner's money is spread across checking, credit card and brokerage accounts, with no single place to see the total since Mint was discontinued. This change shows current net worth, how it has changed, and which accounts are behind it. Building it is also a way to learn.

## What Changes

- Import account balances from a CSV file exported from the Tiller spreadsheet.
- **Overview tab:** current net worth, change since the end of last month, and a chart over time.
- **Accounts tab:** the balance and date for each account, warnings for out-of-date balances, and a chart per account.
- **Import tab:** choose a file and see what was added.

Not included:

- Spending, budgets and goals. Spending is planned as a later change.
- A live connection to the spreadsheet or to banks.
- Logins, sharing with a second person, or a mobile app.
- Individual investments inside a brokerage account.
- Editing balances in the app.
- Comparison with a year ago.
- Special handling when a newly added account makes net worth jump. It happens too rarely to matter.

Undecided, for review:

- Whether credit card balances in the real spreadsheet are positive or negative when money is owed. The specs do not cover negative liability balances until this is known.
- Whether 7 days is the right limit for an out-of-date balance.
- Whether CSV import is acceptable for the first version.

## Capabilities

### New Capabilities

- `balance-import`: loading balances from a Tiller export without duplicates or data loss.
- `net-worth`: the current total, the change since last month, and the trend over time.
- `account-balances`: the accounts behind the total, how current they are, and their individual history.

### Modified Capabilities

None. This is the first change.

## Impact

- There is no existing code to affect.
- Depends on the columns in Tiller's Balance History sheet, which can vary.
- Handles private financial data, so tests and examples use made-up figures only.
