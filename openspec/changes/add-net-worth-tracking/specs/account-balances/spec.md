# Spec Delta

## Purpose

Shows the accounts behind the net worth total, how current each balance is, and how each account has changed, so that the total can be trusted.

## ADDED Requirements

### Requirement: List accounts
The system SHALL list every imported account with its name, institution, latest balance and the date of that balance.

#### Scenario: Viewing accounts
- **GIVEN** checking, brokerage and credit card accounts have been imported
- **WHEN** the user opens Accounts
- **THEN** each account shows its name, institution, latest balance and balance date

### Requirement: Label credit card balances
The system SHALL show each credit card balance as an amount owed or a credit, without a minus sign.

#### Scenario: Money is owed
- **GIVEN** an imported credit card balance of -$1,500
- **WHEN** the user opens Accounts
- **THEN** the card shows "$1,500 owed"

#### Scenario: Card is overpaid
- **GIVEN** an imported credit card balance of $50
- **WHEN** the user opens Accounts
- **THEN** the card shows "$50 credit"

### Requirement: Flag unclassified accounts
The system SHALL flag any account that is marked as neither an asset nor a liability.

#### Scenario: Class is blank
- **GIVEN** an account whose Class is blank
- **WHEN** the user opens Accounts
- **THEN** that account is flagged as needing attention

### Requirement: Flag out-of-date balances
The system SHALL flag an account when its latest balance is more than 7 days old.

#### Scenario: Balance is 8 days old
- **GIVEN** an account's latest balance is 8 days old
- **WHEN** the user opens Accounts
- **THEN** the account is flagged as out of date

#### Scenario: Balance is exactly 7 days old
- **GIVEN** an account's latest balance is 7 days old
- **WHEN** the user opens Accounts
- **THEN** the account is not flagged

### Requirement: Show account history
The system SHALL show a chart of an account's own balance when the user selects that account.

#### Scenario: Opening an account
- **GIVEN** a checking account with 6 months of balances
- **WHEN** the user selects it in Accounts
- **THEN** a chart shows only that account's balance over those 6 months

#### Scenario: Hovering over the account chart
- **GIVEN** an account's chart is open
- **WHEN** the user hovers over a point
- **THEN** they see its date and balance

### Requirement: Choose the account chart range
The system SHALL chart the latest 12 months of an account by default, including the current month, and offer an "All time" range.

#### Scenario: Default range
- **GIVEN** an account with 15 months of balances
- **WHEN** the user opens its chart
- **THEN** the chart shows the latest 12 months

#### Scenario: All time
- **GIVEN** an account with 15 months of balances
- **WHEN** the user chooses "All time"
- **THEN** the chart shows all 15 months
