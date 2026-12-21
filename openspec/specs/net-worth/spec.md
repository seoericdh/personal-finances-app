# net-worth Specification

## Purpose

Shows the owner's total net worth and how it changes over time, so that they know where they stand and whether it is improving.

## Requirements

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
The system SHALL treat a positive credit card balance as money owed and a negative one as a credit in the owner's favor, because that is how the Tiller export writes card debt.

#### Scenario: Money is owed
- **GIVEN** an imported checking balance of $5,000 and an imported credit card balance of $1,500
- **WHEN** the user opens Overview
- **THEN** liabilities are $1,500
- **AND** net worth is $3,500

#### Scenario: One card is overpaid
- **GIVEN** imported balances of $5,000 for checking, $1,500 for card A and -$50 for card B
- **WHEN** the user opens Overview
- **THEN** liabilities are $1,450
- **AND** net worth is $3,550

### Requirement: Compare with last month
The system SHALL show the change in net worth since the end of the previous calendar month.

#### Scenario: Net worth has grown
- **GIVEN** net worth was $22,900 at the end of last month and is $23,500 now
- **WHEN** the user opens Overview
- **THEN** the change shown is up $600

#### Scenario: No earlier history
- **GIVEN** no balances from before the current month
- **WHEN** the user opens Overview
- **THEN** no comparison is shown

### Requirement: Show change over the selected range
The system SHALL show the change in net worth from the first day of the selected chart range to today.

#### Scenario: Changing the range
- **GIVEN** net worth is $23,500 today, was $22,700 one month ago and was $17,000 twelve months ago
- **WHEN** the user switches from "12 months" to "1 month"
- **THEN** the change shown goes from $6,500 in the last 12 months to $800 in the last month

#### Scenario: History is shorter than the range
- **GIVEN** the first balance is from October 5 and "12 months" is selected
- **WHEN** the user opens Overview
- **THEN** the change is measured from October 5 and labeled with that date

### Requirement: Highlight the direction of changes
The system SHALL show each net worth change with an up arrow and light green highlight when it rose, and a down arrow and light red highlight when it fell.

#### Scenario: Net worth rose
- **GIVEN** net worth has risen by $600 since the end of last month
- **WHEN** the user opens Overview
- **THEN** the change shows an up arrow and $600 with a light green highlight

#### Scenario: Net worth fell
- **GIVEN** net worth has fallen by $800 since the end of last month
- **WHEN** the user opens Overview
- **THEN** the change shows a down arrow and $800 with a light red highlight

#### Scenario: Net worth is unchanged
- **GIVEN** net worth is the same as at the end of last month
- **WHEN** the user opens Overview
- **THEN** the change shows $0 with no arrow and no green or red

### Requirement: Use one balance per account per day
The system SHALL use the latest balance of the day, by time, when an account has more than one balance on the same date.

#### Scenario: Card is paid off during the day
- **GIVEN** checking was $5,000 at 9:00 and $3,500 at 17:00 on March 10
- **AND** the credit card balance was $1,500 at 9:00 and $0 at 17:00 on March 10
- **WHEN** net worth for March 10 is calculated
- **THEN** it is $3,500

#### Scenario: Latest balance is not the highest
- **GIVEN** the only account is checking, with $900 at 9:00 and $400 at 17:00 on March 10
- **WHEN** net worth for March 10 is calculated
- **THEN** it is $400

### Requirement: Chart net worth by day
The system SHALL chart one net worth figure per day, from the first day with a balance through today, using each account's last known balance on days without a new one.

#### Scenario: Day without a new balance
- **GIVEN** the only account is checking, with $1,000 on March 20 and $1,200 on March 23
- **WHEN** the user views the chart
- **THEN** March 21 and March 22 each show $1,000
- **AND** March 23 shows $1,200

#### Scenario: Short history
- **GIVEN** the first balance is from 10 days ago
- **WHEN** the user opens Overview
- **THEN** the chart starts on that day
- **AND** earlier days are not shown as $0

### Requirement: Choose the chart range
The system SHALL chart the 12 months up to today by default, and offer "1 month", "3 months", "12 months" and "All time" ranges.

#### Scenario: Default range
- **GIVEN** 15 months of balances
- **WHEN** the user opens Overview
- **THEN** the chart shows the 12 months up to today

#### Scenario: Shorter range
- **GIVEN** 15 months of balances and today is March 20
- **WHEN** the user chooses "1 month"
- **THEN** the chart shows each day from February 20 through March 20

#### Scenario: All time
- **GIVEN** 15 months of balances
- **WHEN** the user chooses "All time"
- **THEN** the chart shows all 15 months

### Requirement: Show amounts on hover
The system SHALL show the exact date, net worth, total assets and total liabilities for the day the user hovers over.

#### Scenario: Hovering over a day
- **GIVEN** February 12 has assets of $23,000 and liabilities of $1,500
- **WHEN** the user hovers over February 12
- **THEN** they see February 12, net worth of $21,500, assets of $23,000 and liabilities of $1,500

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
