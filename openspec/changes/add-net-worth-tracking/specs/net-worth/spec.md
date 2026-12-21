# Spec Delta

## Purpose

Shows the owner's total net worth and how it changes over time, so that they know where they stand and whether it is improving.

## ADDED Requirements

### Requirement: Show current net worth
The system SHALL show net worth as total assets minus total liabilities, using the latest balance of each account.

#### Scenario: Assets and a liability
- **GIVEN** checking of $5,000, brokerage of $20,000 and a credit card liability of $1,500
- **WHEN** the user opens Overview
- **THEN** net worth is $23,500
- **AND** assets are $25,000 and liabilities are $1,500

#### Scenario: Account with several past balances
- **GIVEN** the only account is checking, with $4,000 on March 1 and $5,000 on March 15
- **WHEN** the user opens Overview on March 16
- **THEN** net worth is $5,000

#### Scenario: Liabilities are larger than assets
- **GIVEN** checking of $1,000 and a credit card liability of $1,500
- **WHEN** the user opens Overview
- **THEN** net worth is -$500

### Requirement: Read credit card balances by sign
The system SHALL treat a negative credit card balance as money owed and a positive one as a credit in the owner's favor.

#### Scenario: Money is owed
- **GIVEN** an imported checking balance of $5,000 and an imported credit card balance of -$1,500
- **WHEN** the user opens Overview
- **THEN** liabilities are $1,500
- **AND** net worth is $3,500

#### Scenario: One card is overpaid
- **GIVEN** imported balances of $5,000 for checking, -$1,500 for card A and $50 for card B
- **WHEN** the user opens Overview
- **THEN** liabilities are $1,450
- **AND** net worth is $3,550

### Requirement: Compare with last month
The system SHALL show the change in net worth since the end of the previous calendar month.

#### Scenario: Net worth has grown
- **GIVEN** net worth was $22,900 at the end of last month and is $23,500 now
- **WHEN** the user opens Overview
- **THEN** the change shown is +$600

#### Scenario: No earlier history
- **GIVEN** no balances from before the current month
- **WHEN** the user opens Overview
- **THEN** no comparison is shown

### Requirement: Chart net worth by month
The system SHALL chart net worth at the end of each month, with the current month showing net worth to date.

#### Scenario: Account has no balance on the last day of the month
- **GIVEN** the only account is checking, with $1,000 on March 20 and no later March balance
- **WHEN** net worth for the end of March is calculated
- **THEN** it is $1,000

#### Scenario: Short history
- **GIVEN** balances in only the 2 most recent months
- **WHEN** the user opens Overview
- **THEN** the chart shows those 2 months
- **AND** earlier months are not shown as $0

### Requirement: Choose the chart range
The system SHALL chart the latest 12 months by default, including the current month, and offer an "All time" range.

#### Scenario: Default range
- **GIVEN** 15 months of balances
- **WHEN** the user opens Overview
- **THEN** the chart shows the latest 12 months

#### Scenario: All time
- **GIVEN** 15 months of balances
- **WHEN** the user chooses "All time"
- **THEN** the chart shows all 15 months

### Requirement: Show amounts on hover
The system SHALL show the date, net worth, total assets and total liabilities for the chart point the user hovers over.

#### Scenario: Hovering over a month
- **GIVEN** February ended with assets of $23,000 and liabilities of $1,500
- **WHEN** the user hovers over February
- **THEN** they see the date, net worth of $21,500, assets of $23,000 and liabilities of $1,500

### Requirement: Warn when the total may be misleading
The system SHALL show a warning beside net worth when an included balance is out of date or an account has been left out.

#### Scenario: One balance is out of date
- **GIVEN** one account's balance is out of date
- **WHEN** the user opens Overview
- **THEN** that balance still counts toward net worth
- **AND** a warning says 1 balance is out of date

#### Scenario: Account cannot be classified
- **GIVEN** one account is marked as neither an asset nor a liability
- **WHEN** the user opens Overview
- **THEN** that account is left out of net worth
- **AND** a warning says the total is incomplete

### Requirement: Guide first use
The system SHALL show a short message and an import button, instead of a net worth figure, when nothing has been imported.

#### Scenario: First visit
- **GIVEN** nothing has been imported
- **WHEN** the user opens Overview
- **THEN** they see the message and the import button
- **AND** no $0 net worth or empty chart is shown

#### Scenario: Starting an import
- **GIVEN** the first-use message is showing
- **WHEN** the user clicks the import button
- **THEN** the Import tab opens
