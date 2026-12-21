# Spec Delta

## Purpose

Loads account balances from a Tiller Balance History export, so that balances never have to be typed in by hand.

## ADDED Requirements

### Requirement: Import balances from a file
The system SHALL import account balances from a CSV export of the Tiller Balance History sheet.

#### Scenario: Valid file
- **GIVEN** a valid file containing 3 accounts
- **WHEN** the user imports it
- **THEN** all 3 accounts appear with their latest balances

### Requirement: Avoid duplicate balances
The system SHALL store each balance record only once, however many times it is imported.

#### Scenario: Same file imported twice
- **GIVEN** a file that has already been imported
- **WHEN** the user imports it again
- **THEN** no balances are added
- **AND** net worth is unchanged

### Requirement: Reject unusable files
The system SHALL reject a file that is missing a required column, name the missing column, and keep existing data unchanged.

#### Scenario: Balance column is missing
- **GIVEN** previously imported data and a new file with no Balance column
- **WHEN** the user imports the new file
- **THEN** an error names the Balance column
- **AND** the previously imported data is unchanged

### Requirement: Report the import result
The system SHALL show how many balances were added and how many had already been imported.

#### Scenario: File with new and existing balances
- **GIVEN** 40 balances have already been imported
- **WHEN** the user imports a file with those 40 balances and 12 new ones
- **THEN** the result shows 12 added and 40 already imported
