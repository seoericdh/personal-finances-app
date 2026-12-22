# transaction-import Specification

## Purpose

Loads transactions from a Tiller Transactions export, so that spending never has to be typed in by hand and re-importing never creates duplicates.

## Requirements

### Requirement: Import transactions from a file
The system SHALL import transactions from a CSV export of the Tiller Transactions sheet. The file SHALL have the columns Date, Description, Category, Amount, Account and Transaction ID. The Category column SHALL be present, but its values MAY be blank. The Import tab SHALL offer this as its own upload, separate from the balances upload.

#### Scenario: Valid file
- **GIVEN** a valid transactions file containing 5 transactions
- **WHEN** the user imports it
- **THEN** the result shows 5 added, 0 updated and 0 unchanged

#### Scenario: Missing required column
- **GIVEN** a transactions file with no Transaction ID column
- **WHEN** the user imports it
- **THEN** an error names the missing column
- **AND** nothing is saved

#### Scenario: Balances file chosen as transactions
- **GIVEN** a Balance History file
- **WHEN** the user imports it as transactions
- **THEN** an error names the missing columns
- **AND** nothing is saved

### Requirement: Read the transactions file's formats
The system SHALL read dates such as 12/21/2026 or 12/21/26 (month, day and a four-digit or two-digit year) and amounts with a dollar sign, commas and a minus sign or parentheses for negative amounts, such as -$1,234.56. It SHALL ignore columns it does not need, including a column with no name. A transaction's date is the date listed, with no time zone conversion.

#### Scenario: Date and amount formats
- **GIVEN** a row with the date 12/21/2026 and the amount -$1,234.56
- **WHEN** the user imports it
- **THEN** the transaction is on December 21, 2026
- **AND** its amount is -$1,234.56

#### Scenario: Two-digit year
- **GIVEN** a row with the date 12/21/26
- **WHEN** the user imports it
- **THEN** the transaction is on December 21, 2026

#### Scenario: Blank category
- **GIVEN** a file where the Category column is empty on every row
- **WHEN** the user imports it
- **THEN** the transactions are imported
- **AND** no error is shown about the blank categories

#### Scenario: Extra columns
- **GIVEN** a file with the required columns plus Account #, Institution, Month, Week, Full Description, Date Added, Source and one column with no name
- **WHEN** the user imports it
- **THEN** the transactions are imported
- **AND** no error is shown about the extra columns

#### Scenario: Blank Transaction ID
- **GIVEN** a file where one row has no Transaction ID
- **WHEN** the user imports it
- **THEN** an error names the row
- **AND** no rows from the file are saved

#### Scenario: Unreadable row
- **GIVEN** a file where one row has an amount that is not a number
- **WHEN** the user imports it
- **THEN** an error names the bad row
- **AND** no rows from the file are saved

### Requirement: Avoid duplicate transactions
The system SHALL store each transaction only once, identified by its Transaction ID, however many times it is imported, and SHALL treat rows in one file with the same Transaction ID as one transaction, keeping the later row and counting the extra rows as unchanged, and SHALL leave a transaction's event tag in place when the transaction is imported again.

#### Scenario: Same file imported twice
- **GIVEN** a file that has already been imported
- **WHEN** the user imports it again
- **THEN** the result shows 0 added, 0 updated and all rows unchanged

#### Scenario: Same ID twice in one file
- **GIVEN** a file where two rows share one Transaction ID and have different amounts
- **WHEN** the user imports it for the first time
- **THEN** one transaction is stored, with the amount from the later row
- **AND** the result shows 1 added, 0 updated and 1 unchanged

#### Scenario: Overlapping files
- **GIVEN** a file of 5 transactions that has been imported
- **AND** a second file that repeats 3 of them and adds 2 new ones
- **WHEN** the user imports the second file
- **THEN** the result shows 2 added, 0 updated and 3 unchanged

#### Scenario: Tagged transaction imported again
- **GIVEN** a transaction tagged to the event "Wedding"
- **WHEN** the user imports a file that contains it again
- **THEN** it is still tagged to "Wedding"

### Requirement: Update corrected transactions
The system SHALL replace a stored transaction when an imported row with the same Transaction ID has a different date, description, category, amount or account, count it as updated, and keep its event tag.

#### Scenario: Amount corrected in the spreadsheet
- **GIVEN** a transaction of -$500 tagged to "Wedding"
- **WHEN** the user imports a file where that transaction is -$450
- **THEN** the result shows 1 updated
- **AND** the "Wedding" total reflects -$450

### Requirement: Keep transactions that disappear from the file
The system SHALL keep stored transactions that are missing from a later import, so a shorter export never removes saved spending or tags.

#### Scenario: Shorter file imported
- **GIVEN** 5 transactions have been imported, 2 of them tagged to "Wedding"
- **WHEN** the user imports a file with only 3 of them
- **THEN** all 5 transactions are still saved
- **AND** the "Wedding" total is unchanged

### Requirement: Keep transactions on this computer
The system SHALL keep imported transactions only in the browser's own storage on this computer. Importing a file SHALL NOT send transactions anywhere.

#### Scenario: Importing makes no outside requests
- **GIVEN** the app is open
- **WHEN** the user imports a transactions file
- **THEN** the browser makes no requests to any address other than the app's own
