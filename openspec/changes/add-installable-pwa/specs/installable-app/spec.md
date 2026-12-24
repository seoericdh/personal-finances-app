# Spec Delta

## Purpose

Lets the owner open the app from their computer like any other app, without starting it from a terminal, while their data stays in the browser.

## ADDED Requirements

### Requirement: Publish the app at a public web address
The system SHALL publish the app at a public web address when changes reach the main branch, and the published files SHALL contain no financial data.

#### Scenario: Opening the published address for the first time
- **WHEN** a browser with no saved data opens the published address
- **THEN** the app loads and shows its first-use screen
- **AND** its tabs, styles, fonts and icons load with none missing

### Requirement: Publish only versions that pass the tests
The system SHALL publish a new version only after the unit tests and browser tests pass for it.

#### Scenario: A test fails
- **GIVEN** a version of the app is published
- **WHEN** a change with a failing test reaches the main branch
- **THEN** nothing new is published
- **AND** the published address still serves the previous version

### Requirement: Install as an app
The system SHALL be installable from a supporting browser, with the name "Personal Finances", its own icon, and its own window.

#### Scenario: Browser checks whether the app can be installed
- **WHEN** Chrome opens the published app
- **THEN** the app provides the name "Personal Finances", icons, a start address and a standalone window setting
- **AND** Chrome reports no problem that prevents installing it

### Requirement: Open without a connection
The system SHALL open and show saved data without a network connection, once it has been opened online.

#### Scenario: Opening offline with saved data
- **GIVEN** the app was opened online and balances were imported
- **WHEN** the network is disconnected and the app is opened again
- **THEN** Overview, Accounts, Import and Events show the saved data

#### Scenario: Syncing while offline
- **GIVEN** the app is open offline with a Google Sheet connected
- **WHEN** the user clicks Sync
- **THEN** an error says Google Sheets could not be reached
- **AND** saved data is unchanged

### Requirement: Keep only the app's own files for offline use
The system SHALL keep only its own program files for offline use, never a response from Google or any other address.

#### Scenario: Checking the offline copy after a sync
- **GIVEN** the user has synced from Google Sheets
- **WHEN** the files kept for offline use are listed
- **THEN** every one is served from the app's own address

### Requirement: Take new versions without interrupting
The system SHALL download a new version in the background and start using it the next time the app is opened, keeping saved data.

#### Scenario: A new version is published while the app is open
- **GIVEN** the app is open with saved data
- **WHEN** a new version is published and downloaded
- **THEN** the open window does not reload

#### Scenario: Opening the app after closing it
- **GIVEN** a new version was downloaded
- **WHEN** the user closes every window of the app and opens it again
- **THEN** the new version runs
- **AND** saved data is still there

### Requirement: Sync from Google Sheets in the published app
The system SHALL offer Google Sheets sync in the published app without the user setting up anything on their computer beyond connecting the sheet.

#### Scenario: Opening the Import tab on the published app
- **WHEN** the user opens the Import tab
- **THEN** the sheet connection controls are shown
- **AND** the message about a missing Google Client ID is not shown
