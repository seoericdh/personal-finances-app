# Tasks

Every group starts with tests that fail for the expected reason. It ends with Playwright checks and a reviewed screenshot, which must pass before the next group starts.

## 1. App shell and first use

- [x] 1.1 Set up the app and Playwright, with a fixed "today" and time zone for tests. Vitest, the formatter, the linter with its no-comments rule, and the secret scan are already in place.
- [x] 1.2 Write failing tests for the "Guide first use" scenarios
- [x] 1.3 Build the three tabs, the visual foundations and the first-use message
- [x] 1.4 Verify the scenarios in Playwright and review screenshots at desktop and phone sizes

## 2. Import and account list

- [ ] 2.1 Confirm the column names, date format and card signs with the owner, using a real export that stays out of the repository
- [x] 2.2 Create made-up CSV files for valid, repeated, corrected and unusable imports, including repeated rows within one file and balances near midnight UTC
- [x] 2.3 Write failing tests for all `balance-import` scenarios, except the chart results in "Past balance is corrected"
- [x] 2.4 Write failing tests for listing accounts, card labels, unclassified accounts and out-of-date balances
- [ ] 2.5 Build the import, the saved balances and the Import tab
- [ ] 2.6 Build the Accounts list with its labels and flags
- [ ] 2.7 Verify the scenarios in Playwright and review screenshots of both tabs

## 3. Net worth, changes and warnings

- [ ] 3.1 Write failing tests for current net worth, card signs, one balance per day, change since last month, highlights and warnings
- [ ] 3.2 Build the net worth calculations, separate from the screens
- [ ] 3.3 Build the net worth figure, change since last month and warnings on Overview
- [ ] 3.4 Verify the scenarios in Playwright and review screenshots of an up month, a down month and each warning

## 4. Net worth chart

- [ ] 4.1 Write failing tests for the daily chart, ranges, change over the selected range and hover
- [ ] 4.2 Build the daily history calculation and the chart
- [ ] 4.3 Build the range buttons, the matching change and the hover details
- [ ] 4.4 Verify the scenarios in Playwright, including a corrected past balance, and review screenshots of each range and a hovered day

## 5. Account charts

- [ ] 5.1 Write failing tests for account history, ranges and hover
- [ ] 5.2 Build the chart that opens for each account
- [ ] 5.3 Verify the scenarios in Playwright, including a corrected past balance, and review screenshots

## 6. Final check

- [ ] 6.1 Run every test and match each spec scenario to the test that covers it
- [ ] 6.2 Confirm the app makes no outside network requests
- [ ] 6.3 Update the README with how to run the app and import a file
