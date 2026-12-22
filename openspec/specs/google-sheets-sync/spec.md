# google-sheets-sync Specification

## Purpose

Syncs account balances directly from the owner's private Tiller Google Sheet using browser-only Google Sign-In, so balances stay fresh with one click and without manual CSV downloads, backend servers, or secret key files.

## Requirements

### Requirement: Connect a Google Sheet by URL or ID
The system SHALL let the user link a Google Sheet by pasting either its full Google Sheets URL or its spreadsheet ID, save that link locally in the browser, and disconnect it at any time without deleting previously imported balances.

#### Scenario: Pasting a full Google Sheets URL
- **GIVEN** no Google Sheet is connected
- **WHEN** the user pastes `https://docs.google.com/spreadsheets/d/1TestSheetIdExample0001/edit#gid=0` and saves it
- **THEN** the app extracts and stores the spreadsheet ID `1TestSheetIdExample0001`
- **AND** shows the sheet as connected

#### Scenario: Pasting a spreadsheet ID directly
- **GIVEN** no Google Sheet is connected
- **WHEN** the user enters `1TestSheetIdExample0001` and saves it
- **THEN** the app stores the spreadsheet ID `1TestSheetIdExample0001`
- **AND** shows the sheet as connected

#### Scenario: Invalid URL or blank input
- **GIVEN** the user is connecting a Google Sheet
- **WHEN** the user submits a blank value or a URL that is not a Google Sheets link
- **THEN** an error explains that a Google Sheets URL or spreadsheet ID is needed
- **AND** nothing is saved

#### Scenario: Saved connection persists across reloads
- **GIVEN** a Google Sheet has been connected
- **WHEN** the user reloads the page
- **THEN** the sheet is still shown as connected

#### Scenario: Disconnecting keeps saved balances
- **GIVEN** a Google Sheet is connected and 3 accounts have already been synced
- **WHEN** the user disconnects the Google Sheet
- **THEN** the saved sheet link and last-synced time are cleared
- **AND** the 3 previously imported accounts and their balances remain intact

### Requirement: Sign in with Google using read-only access
The system SHALL authenticate directly from the browser with Google OAuth requesting only read-only spreadsheet access (`spreadsheets.readonly`), keep the access token only in memory for the current session, and never store long-lived credentials on disk.

#### Scenario: First sync prompts for read-only Google sign-in
- **GIVEN** a Google Sheet is connected and the user has not signed in during this browser session
- **WHEN** the user clicks Sync
- **THEN** the app requests read-only Google Sheets permission (`spreadsheets.readonly`)
- **AND** fetches balances once the user approves

#### Scenario: Reusing a valid token in the same session
- **GIVEN** the user already signed in and their access token is still valid in memory
- **WHEN** the user clicks Sync again without reloading
- **THEN** the app fetches balances without prompting for sign-in again

#### Scenario: Re-authenticating after reload or token expiry
- **GIVEN** the page was reloaded or the in-memory access token has expired
- **WHEN** the user clicks Sync
- **THEN** the app prompts for Google sign-in again
- **AND** previously saved balances remain intact before and during sign-in

#### Scenario: Google rejects the token
- **GIVEN** the user signed in earlier in this session and previously imported data exists
- **WHEN** the user clicks Sync and Google answers that the token is no longer valid (401)
- **THEN** the app forgets the token and an error asks the user to click Sync and sign in again
- **AND** previously imported data is unchanged
- **AND** the next click on Sync prompts for Google sign-in

#### Scenario: Missing Google Client ID setup
- **GIVEN** no Google Client ID is configured in the local environment
- **WHEN** the user opens the Import tab
- **THEN** the Google Sheets sync section explains how to configure the local Client ID
- **AND** manual CSV import still works normally

### Requirement: Sync balances from the Balance History tab
The system SHALL read the `Balance History` tab from the connected Google Sheet as formatted values, validate and merge the rows using the same rules as CSV import (including the rule in `balance-import` that a changed amount, account name, institution, type or Class counts as updated), and report how many balances were added, updated, and unchanged.

#### Scenario: Successful first sync
- **GIVEN** a connected Google Sheet whose `Balance History` tab contains 3 valid accounts (including extra and unnamed columns)
- **WHEN** the user clicks Sync and signs in
- **THEN** the result shows `3 added`, `0 updated`, and `0 unchanged`
- **AND** all 3 accounts appear in Accounts and count toward Overview net worth

#### Scenario: Syncing an unchanged sheet adds nothing
- **GIVEN** the `Balance History` tab was already synced
- **WHEN** the user clicks Sync again with no changes in the sheet
- **THEN** the result shows `0 added`, `0 updated`, and all existing rows as unchanged
- **AND** net worth and account balances are unchanged

#### Scenario: Updated balance or fixed Class in the sheet
- **GIVEN** an account was previously synced with a blank `Class` or an earlier balance amount
- **WHEN** the owner updates that row in Google Sheets and clicks Sync
- **THEN** the app updates the stored record, reports `1 updated`, and reflects the change in Accounts and Overview

#### Scenario: Sync with no Google Sheet connected
- **GIVEN** no Google Sheet is connected
- **WHEN** the user opens the Import tab
- **THEN** the Sync control is disabled
- **AND** a message says to connect a Google Sheet first
- **AND** no sign-in is requested

#### Scenario: Sync in progress prevents duplicate requests
- **GIVEN** a sync request is currently running
- **WHEN** the user views the Sync control
- **THEN** it shows a syncing status and is disabled until the sync finishes

### Requirement: Show when balances were last synced
The system SHALL record and display the date and time of the most recent successful sync and preserve it across page reloads.

#### Scenario: Successful sync updates last-synced time
- **GIVEN** today is March 20, 2026 at 12:00 PM local time
- **WHEN** a Google Sheets sync succeeds
- **THEN** the app shows that balances were last synced on March 20, 2026 at 12:00 PM
- **AND** that timestamp is still visible after reloading the page

#### Scenario: Failed sync keeps the previous last-synced time
- **GIVEN** balances were last synced on March 19, 2026
- **WHEN** a new sync attempt fails
- **THEN** the last-synced time still shows March 19, 2026

### Requirement: Handle sync failures cleanly without losing data
The system SHALL show a plain-language error and keep all previously saved balances unchanged whenever sign-in, permissions, network access, tab lookup, or row validation fails.

#### Scenario: User cancels or denies Google sign-in
- **GIVEN** previously imported data exists
- **WHEN** the user clicks Sync and cancels the Google sign-in popup
- **THEN** an error says sign-in was cancelled
- **AND** previously imported data is unchanged

#### Scenario: No access to the spreadsheet or spreadsheet not found
- **GIVEN** previously imported data exists
- **WHEN** Google returns a permission error (403) other than the Sheets API being disabled, or a not-found error (404)
- **THEN** an error tells the user to check the spreadsheet URL and confirm they signed into the Google account that owns or can view the sheet
- **AND** previously imported data is unchanged

#### Scenario: Google Sheets API is not enabled
- **GIVEN** previously imported data exists
- **WHEN** Google returns a permission error saying the Google Sheets API is not enabled for the project
- **THEN** an error tells the user to enable the Google Sheets API in their Google Cloud project
- **AND** previously imported data is unchanged

#### Scenario: Sign-in window is blocked
- **GIVEN** previously imported data exists
- **WHEN** the user clicks Sync and the browser blocks the Google sign-in window
- **THEN** an error says the sign-in window was blocked and to allow pop-ups for this site and try again
- **AND** previously imported data is unchanged

#### Scenario: Balance History tab is missing
- **GIVEN** previously imported data exists
- **WHEN** the connected spreadsheet has no `Balance History` tab
- **THEN** an error names the missing `Balance History` tab
- **AND** previously imported data is unchanged

#### Scenario: Network error or offline browser
- **GIVEN** previously imported data exists and the request to Google fails due to a network error
- **WHEN** the user clicks Sync
- **THEN** an error explains that Google Sheets could not be reached
- **AND** previously imported data is unchanged

#### Scenario: Invalid row or missing required column in the sheet
- **GIVEN** previously imported data exists
- **WHEN** the `Balance History` tab is missing a required column or contains a row with an invalid balance or date
- **THEN** an error names the missing column or bad row
- **AND** no rows from that sync are saved
- **AND** previously imported data is unchanged

### Requirement: Keep manual CSV import available alongside sync
The system SHALL keep manual CSV file import working on the Import tab alongside Google Sheets sync, storing balances in the same local history.

#### Scenario: Importing a CSV file when Google Sheets is connected
- **GIVEN** a Google Sheet is connected
- **WHEN** the user chooses a CSV file on the Import tab
- **THEN** the CSV file imports and merges into the same saved balances as before

### Requirement: Make no Google network requests until the user asks to sync
The system SHALL load saved balances locally without contacting Google on startup, and SHALL only contact Google when the user clicks Sync.

#### Scenario: Opening the app with saved data
- **GIVEN** balances were previously synced and saved locally
- **WHEN** the user opens Overview, Accounts, or Import without clicking Sync
- **THEN** no network requests are made to Google
- **AND** saved balances, net worth, and charts display normally

### Requirement: Sync transactions from the Transactions tab
The system SHALL, in the same sync that reads balances, read the `Transactions` tab from the connected Google Sheet after the balances are saved, merge its rows using the rules in `transaction-import`, and report how many transactions were added, updated, and unchanged. A problem with the `Transactions` tab SHALL NOT stop balances from syncing.

#### Scenario: Successful first sync of both tabs
- **GIVEN** a connected Google Sheet whose `Balance History` tab contains 3 valid accounts and whose `Transactions` tab contains 4 valid transactions
- **WHEN** the user clicks Sync and signs in
- **THEN** the result shows `3 added`, `0 updated`, and `0 unchanged` for balances
- **AND** it shows `4 added`, `0 updated`, and `0 unchanged` for transactions
- **AND** the 4 transactions can be tagged to events

#### Scenario: Syncing an unchanged sheet adds nothing
- **GIVEN** both tabs were already synced and 2 transactions are tagged to "Wedding"
- **WHEN** the user clicks Sync again with no changes in the sheet
- **THEN** the result shows `0 added`, `0 updated`, and all existing rows as unchanged, for balances and for transactions
- **AND** the event totals are unchanged

#### Scenario: Transactions tab is missing
- **GIVEN** a connected Google Sheet with a valid `Balance History` tab and no `Transactions` tab
- **WHEN** the user clicks Sync
- **THEN** the balances are synced and saved
- **AND** a message names the missing `Transactions` tab and says transactions were not synced
- **AND** previously imported transactions are unchanged

#### Scenario: Transactions tab has an invalid row
- **GIVEN** previously imported transactions exist
- **WHEN** the `Transactions` tab is missing a required column or has a row with an invalid amount or date
- **THEN** a message names the missing column or bad row
- **AND** no transactions from that sync are saved
- **AND** previously imported transactions are unchanged
- **AND** the balances from that sync are still saved
