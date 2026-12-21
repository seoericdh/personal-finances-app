# account-balances Specification

## Purpose

Shows the accounts behind the net worth total, how current each balance is, and how each account has changed, so that the total can be trusted.

## Requirements

### Requirement: List accounts
The system SHALL list every imported account with its name, institution, latest balance and the date of that balance.

#### Scenario: Viewing accounts
- **GIVEN** checking, brokerage and credit card accounts have been imported
- **WHEN** the user opens Accounts
- **THEN** each account shows its name, institution, latest balance and balance date

### Requirement: Label credit card balances
The system SHALL show each credit card balance as an amount owed or a credit, without a minus sign.

#### Scenario: Money is owed
- **GIVEN** an imported credit card balance of $1,500
- **WHEN** the user opens Accounts
- **THEN** the card shows "$1,500 owed"

#### Scenario: Card is overpaid
- **GIVEN** an imported credit card balance of -$50
- **WHEN** the user opens Accounts
- **THEN** the card shows "$50 credit"

#### Scenario: Nothing is owed
- **GIVEN** an imported credit card balance of $0
- **WHEN** the user opens Accounts
- **THEN** the card shows "No balance"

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

### Requirement: Show account history by day
The system SHALL show a chart of an account's own balance, with one figure per day, when the user selects that account.

#### Scenario: Opening an account
- **GIVEN** a checking account with 6 months of balances
- **WHEN** the user selects it in Accounts
- **THEN** a chart shows only that account's daily balance over those 6 months

#### Scenario: Several balances on one day
- **GIVEN** a checking account with $900 at 9:00 and $400 at 17:00 on March 10
- **WHEN** the user views its chart
- **THEN** March 10 shows $400

#### Scenario: Day without a new balance
- **GIVEN** a checking account with $1,000 on March 20 and $1,200 on March 23
- **WHEN** the user views its chart
- **THEN** March 21 and March 22 each show $1,000

#### Scenario: Hovering over a day
- **GIVEN** a checking account's chart is open and its balance on March 10 is $400
- **WHEN** the user hovers over March 10
- **THEN** they see March 10 and $400

### Requirement: Choose the account chart range
The system SHALL chart the 12 months up to today by default, and offer "1 month", "3 months", "12 months" and "All time" ranges.

#### Scenario: Default range
- **GIVEN** an account with 15 months of balances
- **WHEN** the user opens its chart
- **THEN** the chart shows the 12 months up to today

#### Scenario: Shorter range
- **GIVEN** an account with 15 months of balances and today is March 20
- **WHEN** the user chooses "1 month"
- **THEN** the chart shows each day from February 20 through March 20

#### Scenario: All time
- **GIVEN** an account with 15 months of balances
- **WHEN** the user chooses "All time"
- **THEN** the chart shows all 15 months
