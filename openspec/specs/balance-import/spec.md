# balance-import Specification

## Purpose

Loads account balances from a Tiller Balance History export, so that balances never have to be typed in by hand.

## Requirements

### Requirement: Import balances from a file
The system SHALL import account balances from a CSV export of the Tiller Balance History sheet. The file SHALL have the columns Date, Time, Account, Institution, Account ID, Balance, Type and Class.

#### Scenario: Valid file
- **GIVEN** a valid file containing 3 accounts
- **WHEN** the user imports it
- **THEN** all 3 accounts appear with their latest balances

### Requirement: Read the file's formats
The system SHALL read the file as Tiller exports it: dates such as 12/21/26 (month, day and two-digit year), times such as 3:00 AM, and amounts with a dollar sign and commas such as $1,234.56. It SHALL ignore columns it does not need, including a column with no name.

#### Scenario: Extra columns
- **GIVEN** a file with the required columns, plus Account Status, Date Added, Source and one column with no name
- **WHEN** the user imports it
- **THEN** the balances are imported
- **AND** no error is shown about the extra columns

#### Scenario: Date and amount formats
- **GIVEN** a row with the date 12/21/26, the time 3:00 AM and the balance $1,234.56
- **WHEN** the user imports it
- **THEN** the balance is $1,234.56
- **AND** its date is in the year 2026

### Requirement: Place each balance on the user's day
The system SHALL read each balance's Date and Time as UTC, and assign the balance to the day on which that moment falls in the user's own time zone. A balance with no time, such as one entered by hand, stays on its listed date without any conversion.

#### Scenario: Evening balance listed as the next day
- **GIVEN** the user's time zone is UTC-5
- **AND** a balance with the date 12/21/26 and the time 3:00 AM
- **WHEN** the user imports it
- **THEN** the balance counts as December 20

#### Scenario: Daytime balance stays on its date
- **GIVEN** the user's time zone is UTC-5
- **AND** a balance with the date 12/21/26 and the time 3:00 PM
- **WHEN** the user imports it
- **THEN** the balance counts as December 21

#### Scenario: Balance entered by hand, with no time
- **GIVEN** the user's time zone is UTC-5
- **AND** a balance with the date 12/21/26 and no time
- **WHEN** the user imports it
- **THEN** the balance counts as December 21

### Requirement: Avoid duplicate balances
The system SHALL store each balance record only once, however many times it is imported, and SHALL treat rows with the same account, date and time as one balance even when their Balance IDs differ. When such rows have different amounts, the system SHALL keep the largest amount.

#### Scenario: Same file imported twice
- **GIVEN** a file that has already been imported
- **WHEN** the user imports it again
- **THEN** no balances are added
- **AND** net worth is unchanged

#### Scenario: Repeated rows in one file
- **GIVEN** a file with 14 rows, in which 5 balances each appear twice with the same account, date, time and amount, but different Balance IDs
- **WHEN** the user imports it for the first time
- **THEN** 9 balances are stored
- **AND** the result shows 9 added, 0 updated and 5 unchanged

#### Scenario: Repeated rows with different amounts
- **GIVEN** a file where one account has two rows with the same date and time, with amounts of $900 and $1,000
- **WHEN** the user imports it
- **THEN** the balance is $1,000
- **AND** the result shows 1 added, 0 updated and 1 unchanged

### Requirement: Update corrected balances
The system SHALL replace a stored balance when an imported record for the same account, date and time has a different amount, account name, institution, type or Class, count it as updated, and SHALL update every past figure that depends on it.

#### Scenario: Past balance is corrected
- **GIVEN** the only account is checking, imported with $1,000 on March 10 at 9:00 and $1,200 on March 12 at 9:00
- **WHEN** the user imports a file where the March 10 balance at 9:00 is $900
- **THEN** the net worth chart and the account's chart show $900 for March 10 and March 11
- **AND** March 12 still shows $1,200

#### Scenario: A blank Class is fixed
- **GIVEN** an account with a blank Class and a balance of $800 was imported
- **WHEN** the user imports a file with the same account, date, time and amount, but with the Class set to Asset
- **THEN** the result shows 0 added, 1 updated and 0 unchanged
- **AND** the account is no longer flagged as needing attention
- **AND** the account counts toward net worth

### Requirement: Reject unusable files
The system SHALL reject a file that is missing a required column or has a row with an invalid date or balance, say what is wrong, and keep existing data unchanged.

#### Scenario: Balance column is missing
- **GIVEN** previously imported data and a new file with no Balance column
- **WHEN** the user imports the new file
- **THEN** an error names the Balance column
- **AND** the previously imported data is unchanged

#### Scenario: A row has an invalid balance
- **GIVEN** previously imported data and a new file where one row has a Balance that is not a number
- **WHEN** the user imports the new file
- **THEN** an error names that row and the problem
- **AND** no balances from the new file are saved
- **AND** the previously imported data is unchanged

### Requirement: Report the import result
The system SHALL show how many balances were added, how many were updated and how many were unchanged.

#### Scenario: File with new, corrected and existing balances
- **GIVEN** 40 balances have already been imported
- **WHEN** the user imports a file with those 40 balances, 1 of them corrected, and 12 new ones
- **THEN** the result shows 12 added, 1 updated and 39 unchanged
