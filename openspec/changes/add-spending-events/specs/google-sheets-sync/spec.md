# Spec Delta

## ADDED Requirements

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
