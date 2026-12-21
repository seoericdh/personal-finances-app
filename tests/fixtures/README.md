# Test fixtures

Every file here is made-up data in the same layout as a Tiller Balance History export. Account names, IDs and amounts are invented.

Never put a real export here. This folder is the one place where git allows CSV files, so a real file would be committed and published.

## Transactions files

The files starting with `transactions-` are made-up files in the layout of a Tiller Transactions export: the same columns in the same order, dates with four-digit years such as 3/1/2026, amounts such as `-$500.00` for spending, and an empty Category column. Descriptions, accounts and amounts are invented.

## Events backup files

The files starting with `events-backup-` are made-up saved events files. They hold event names, budgets, transaction IDs such as `txn-0001` that match the `transactions-` files, and invented hand-logged entries. Some are invalid on purpose, to test that restoring rejects them.
