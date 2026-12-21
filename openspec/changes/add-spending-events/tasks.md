# Tasks

Every group starts with tests that fail for the expected reason. It ends with Playwright checks and a reviewed screenshot, which must pass before the next group starts. All data in tests, fixtures and screenshots is made up.

## 1. Transaction import

- [x] 1.1 Confirm the Transactions column names, date format and the sign of spending and refunds with the owner, using a real export that stays out of the repository. Update the specs if they differ.
- [x] 1.2 Create made-up Transactions CSV files for valid, overlapping, corrected, shorter, extra-column and unusable imports. Verify: no file contains real data.
- [x] 1.3 Write failing tests for all `transaction-import` scenarios, except the outside-requests one
- [x] 1.4 Write a failing test that a version 1 database with saved balances and a saved sheet link is intact after the upgrade
- [x] 1.5 Upgrade the browser database to version 2 with the new stores, and build the transactions import, saved transactions and the transactions upload on the Import tab
- [x] 1.6 Verify the scenarios in Playwright, including that importing makes no outside requests, and review screenshots of the Import tab before and after an import, and of the Accounts tab after the upgrade
- [x] 1.7 Owner reviews the screenshots

## 2. Events and their totals

- [x] 2.1 Write failing unit tests for the event total: tagged transactions, two accounts, refunds, returned deposits, a negative total, hand-logged entries, budget left and over, and missing tagged transactions
- [x] 2.2 Write failing tests for the Events tab scenarios: the fourth tab (the existing test in `tabs.spec.ts` that expects exactly three tabs must change to expect four, which the new spec requires, so the owner approves that edit), no events, creating, renaming, deleting and cancelling, name rules, budget set, changed, removed and invalid, and saved after reload
- [x] 2.3 Build the event total calculations in their own folder, separate from the screens and from net worth
- [x] 2.4 Build the Events tab: list of events, creating, renaming, deleting, and each event's total and budget
- [x] 2.5 Verify the scenarios in Playwright and review screenshots of the empty tab, a list, an event under budget, exactly at budget, over budget, and at phone size
- [x] 2.6 Owner reviews the screenshots

## 3. Tagging and logging spending

- [ ] 3.1 Write failing tests for tagging: choosing several, searching, one event per transaction, the card payment reminder, nothing imported yet, removing a tag, a re-import and a correction keeping the tag, a shorter file keeping tags, and tags saved after reload
- [ ] 3.2 Write failing tests for the list inside an event and for logging by hand: spending, refund, edit, delete, incomplete entries and saved after reload
- [ ] 3.3 Write a failing test that creating events, tagging and logging leave net worth and the Accounts tab unchanged
- [ ] 3.4 Build the picker for adding transactions, and removing a transaction from an event
- [ ] 3.5 Build the list of an event's items and the form for logging, editing and deleting entries by hand
- [ ] 3.6 Verify the scenarios in Playwright and review screenshots of the picker with a search, an event with tagged and hand-logged items, the log form with an error, and Overview unchanged
- [ ] 3.7 Owner reviews the screenshots

## 4. Sync the Transactions tab

- [ ] 4.1 Extend the mock of Google so a Sync can answer a second request for the Transactions tab, without changing what the existing balance sync tests assert. Write failing tests for the new `google-sheets-sync` scenarios, using it: both tabs synced, an unchanged sheet, a missing Transactions tab, and an invalid Transactions row
- [ ] 4.2 Build the second tab in the sync and its result message
- [ ] 4.3 Verify the scenarios in Playwright with the mock, including that nothing contacts Google until Sync is clicked, and review screenshots of the Import tab after a sync with and without a Transactions tab
- [ ] 4.4 Owner reviews the screenshots

## 5. Back up and restore

- [ ] 5.1 Write failing tests for saving to a file, restoring, replacing, cancelling, an invalid file, missing tagged transactions and their message, and that using events makes no outside requests
- [ ] 5.2 Build saving events to a file and restoring from it, and the message about tagged transactions that are not imported
- [ ] 5.3 Verify the scenarios in Playwright and review screenshots of the restore confirmation, an invalid file error, and an event with the missing transactions message
- [ ] 5.4 Owner reviews the screenshots

## 6. Final check

- [ ] 6.1 Run the format check, linter, type check, build, unit tests and all browser tests at desktop and phone size, and make sure the secret scan finds nothing
- [ ] 6.2 Update the README with the Transactions tab, events and the backup file, and add the decisions to `docs/context.md`
- [ ] 6.3 Owner does a smoke test with the real Tiller sheet. Real data stays out of the repository.
