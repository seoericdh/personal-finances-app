# spending-events Specification

## Purpose

Lets the owner group spending under named events, such as a wedding, and see a running total for each against an optional budget, separate from net worth.

## Requirements

### Requirement: Show the Events tab
The system SHALL show a fourth tab named Events, after Overview, Accounts and Import. It SHALL list every event with its name and total. When there are no events, it SHALL explain what an event is and offer to create the first one.

#### Scenario: Four tabs
- **WHEN** the user opens the app
- **THEN** the tabs are Overview, Accounts, Import and Events, in that order

#### Scenario: No events yet
- **GIVEN** no events exist
- **WHEN** the user opens the Events tab
- **THEN** a message explains that an event groups spending, such as a wedding
- **AND** a button offers to create an event

#### Scenario: Events listed with totals
- **GIVEN** the events "Wedding" with $3,000 spent and "Honeymoon" with $0 spent
- **WHEN** the user opens the Events tab
- **THEN** both events are listed with their totals, $3,000 and $0

### Requirement: Create, rename and delete events
The system SHALL let the user create an event with a name, rename it, and delete it. An event name SHALL NOT be blank and SHALL NOT match another event's name, ignoring capitals. Deleting an event SHALL ask for confirmation, remove the spending the user logged by hand in it, and leave its tagged transactions untagged and still imported.

#### Scenario: Create an event
- **WHEN** the user creates an event named "Wedding"
- **THEN** "Wedding" appears in the list with a total of $0
- **AND** it is still there after reloading the page

#### Scenario: Blank or repeated name
- **GIVEN** an event named "Wedding"
- **WHEN** the user tries to create an event named "  " or "wedding"
- **THEN** an error explains that the name is blank or already used
- **AND** no event is created

#### Scenario: Rename an event
- **GIVEN** an event named "Wedding" with 2 tagged transactions
- **WHEN** the user renames it "Our wedding"
- **THEN** the event is listed as "Our wedding" with the same transactions and total

#### Scenario: Delete an event
- **GIVEN** an event "Wedding" with 2 tagged transactions and 1 entry logged by hand
- **WHEN** the user deletes it and confirms
- **THEN** the event is gone
- **AND** its 2 transactions are still imported and can be tagged to another event
- **AND** its hand-logged entry is gone

#### Scenario: Delete cancelled
- **GIVEN** an event "Wedding"
- **WHEN** the user starts to delete it and then cancels
- **THEN** the event and everything in it is unchanged

### Requirement: Show the total spent for an event
The system SHALL show every amount on the Events tab in whole dollars, rounded as in the rest of the app, while keeping cents in what is stored and in the sum. It SHALL show each event's total as one large figure: the sum of everything spent on its tagged transactions and hand-logged entries, minus refunds. The total SHALL count every tagged transaction, whichever account it is in, so the owner's and their partner's spending are added together.

#### Scenario: Total of tagged transactions
- **GIVEN** the event "Wedding" with tagged transactions of -$1,200.00, -$300.50 and -$99.50
- **WHEN** the user opens "Wedding"
- **THEN** the total shows $1,600

#### Scenario: Two people's spending
- **GIVEN** a transaction of -$400 from the owner's card and one of -$600 from a partner's account, both tagged to "Wedding"
- **WHEN** the user opens "Wedding"
- **THEN** the total shows $1,000

#### Scenario: Refund reduces the total
- **GIVEN** "Wedding" has a tagged transaction of -$1,000 and a tagged transaction of +$200 for a refund
- **WHEN** the user opens "Wedding"
- **THEN** the total shows $800

#### Scenario: Returned deposit reduces the total
- **GIVEN** "Wedding" has a tagged deposit of -$500 and the returned deposit of +$500, both tagged
- **WHEN** the user opens "Wedding"
- **THEN** the total shows $0

#### Scenario: Refunds exceed spending
- **GIVEN** "Wedding" has only a tagged refund of +$50
- **WHEN** the user opens "Wedding"
- **THEN** the total shows -$50

### Requirement: Set an optional budget for an event
The system SHALL let the user set, change and remove a maximum budget for each event, as a whole-dollar amount greater than zero. When an event has a budget, the system SHALL show it next to the total, with how much is left, or how much the total is over it.

#### Scenario: Under budget
- **GIVEN** "Wedding" has a total of $18,000
- **WHEN** the user sets its budget to $25,000
- **THEN** the event shows the budget $25,000 and $7,000 left
- **AND** the budget is still there after reloading the page

#### Scenario: Over budget
- **GIVEN** "Wedding" has a budget of $25,000 and a total of $26,500
- **WHEN** the user opens "Wedding"
- **THEN** the event shows $1,500 over budget
- **AND** the over-budget message is marked with an outline and not by color alone

#### Scenario: Exactly at the budget
- **GIVEN** "Wedding" has a budget of $25,000 and a total of $25,000
- **WHEN** the user opens "Wedding"
- **THEN** the event shows $0 left

#### Scenario: No budget
- **GIVEN** an event with no budget
- **WHEN** the user opens it
- **THEN** only the total is shown, with no budget and no amount left

#### Scenario: Remove a budget
- **GIVEN** "Wedding" has a budget of $25,000
- **WHEN** the user removes the budget
- **THEN** the event shows only its total

#### Scenario: Invalid budget
- **WHEN** the user enters a budget of 0, a negative amount, an amount with cents, or text that is not a number
- **THEN** an error explains that the budget must be a whole-dollar amount above zero
- **AND** the budget is unchanged

### Requirement: Tag transactions to an event
The system SHALL let the user choose imported transactions and add them to an event, several at a time. Only transactions that are not in an event yet SHALL be available to choose, so each transaction is in at most one event.

#### Scenario: Tag several transactions
- **GIVEN** 5 imported transactions that are not in an event
- **WHEN** the user opens "Wedding", chooses 3 of them and adds them
- **THEN** the 3 transactions appear in "Wedding"
- **AND** the total reflects their amounts
- **AND** the 2 others are still available to tag

#### Scenario: One event per transaction
- **GIVEN** a transaction tagged to "Wedding"
- **WHEN** the user opens the list of transactions to add to "Honeymoon"
- **THEN** that transaction is not in the list

#### Scenario: Tags persist
- **GIVEN** 3 transactions tagged to "Wedding"
- **WHEN** the user reloads the page
- **THEN** the 3 transactions are still in "Wedding"

### Requirement: Choose transactions from a list
The system SHALL show the transactions available to tag as a table, newest first, with a column each for the date, description, account and amount, and the category when a transaction has one. The user SHALL be able to narrow the table by words in the description. The table SHALL show spending as a positive amount and a refund as a negative one, as in an event's list, and SHALL remind the user to tag the original purchase and not a card payment or transfer.

#### Scenario: Find transactions by description
- **GIVEN** imported transactions described "Sample Florist", "Sample Venue" and "Sample Grocery"
- **WHEN** the user types "sample f" into the search box
- **THEN** only "Sample Florist" is listed

#### Scenario: Same signs before and after tagging
- **GIVEN** an imported purchase of -$1,000 and a refund of +$200
- **WHEN** the user opens the list of transactions to add to "Wedding"
- **THEN** the purchase shows as $1,000 and the refund as -$200
- **AND** they show the same way after they are added

#### Scenario: Reminder about card payments
- **WHEN** the user opens the list of transactions to add to an event
- **THEN** a note says to tag the original purchase, not the payment of the card bill or a transfer between accounts

#### Scenario: Nothing imported yet
- **GIVEN** no transactions have been imported
- **WHEN** the user opens the list of transactions to add to an event
- **THEN** a message says to import transactions first
- **AND** the message links to the Import tab

### Requirement: Keep the table of transactions reachable
The system SHALL show the table of transactions to add inside a fixed height that scrolls on its own, with its column headings staying in view, and SHALL keep the buttons that add the selected transactions or cancel on screen however many transactions there are.

#### Scenario: Long list stays reachable
- **GIVEN** 40 imported transactions that are not in an event
- **WHEN** the user opens the table of transactions to add to "Wedding"
- **THEN** the table scrolls on its own and the column headings stay in view while it scrolls
- **AND** the user can select a transaction and add it without scrolling the page

### Requirement: Remove a transaction from an event
The system SHALL let the user remove a tagged transaction from its event. The transaction SHALL stay imported and become available to tag again.

#### Scenario: Remove a tagged transaction
- **GIVEN** "Wedding" has tagged transactions of -$1,000 and -$200
- **WHEN** the user removes the -$200 transaction from "Wedding"
- **THEN** the total shows $1,000
- **AND** the -$200 transaction can be added to any event again

### Requirement: Show what is in an event
The system SHALL list, inside each event, its tagged transactions and its hand-logged entries together, newest first, each with its date, description and amount. Spending SHALL appear as a positive amount and refunds as a negative one, so the list adds up to the total, apart from a dollar of rounding.

#### Scenario: Mixed list
- **GIVEN** "Wedding" has a tagged transaction of -$1,000 on March 1, a tagged refund of +$200 on March 5, and a hand-logged $50 on March 3
- **WHEN** the user opens "Wedding"
- **THEN** the list shows the refund (March 5), the hand-logged entry (March 3) and the transaction (March 1), in that order
- **AND** their amounts show as -$200, $50 and $1,000
- **AND** the total shows $850

### Requirement: Log spending by hand
The system SHALL let the user add an entry to an event by hand, with a date, a description, an amount in dollars and cents and whether it is spending or a refund. The user SHALL be able to edit and delete these entries. Hand-logged entries SHALL count toward the event's total in the same way as tagged transactions.

#### Scenario: Log cash spending
- **GIVEN** "Wedding" has a total of $1,000
- **WHEN** the user logs $75.00 described "Sample cash tip" dated March 8
- **THEN** the entry appears in the list
- **AND** the total shows $1,075

#### Scenario: Log a refund by hand
- **GIVEN** "Wedding" has a total of $1,000
- **WHEN** the user logs a refund of $100 described "Sample returned item"
- **THEN** the total shows $900

#### Scenario: Edit an entry
- **GIVEN** a hand-logged entry of $75
- **WHEN** the user changes its amount to $85
- **THEN** the entry shows $85 and the total goes up by $10

#### Scenario: Delete an entry
- **GIVEN** a hand-logged entry of $75 in an event with a total of $1,075
- **WHEN** the user deletes it
- **THEN** the entry is gone and the total shows $1,000

#### Scenario: Incomplete entry
- **WHEN** the user tries to log an entry with no description, no date, or an amount that is zero or not a number
- **THEN** an error names what is missing
- **AND** nothing is added

#### Scenario: Entries persist
- **GIVEN** a hand-logged entry
- **WHEN** the user reloads the page
- **THEN** the entry is still there

### Requirement: Keep events separate from net worth
The system SHALL NOT change net worth, account balances, their charts or their warnings because of events, tags or hand-logged entries. The calculations for event totals SHALL be separate from the screens.

#### Scenario: Net worth unchanged by an event
- **GIVEN** a net worth of $22,350 on Overview
- **WHEN** the user creates an event, tags transactions to it and logs spending by hand
- **THEN** Overview still shows $22,350
- **AND** the Accounts tab shows the same balances

### Requirement: Say when tagged transactions are not imported
The system SHALL count only transactions that are imported. When tags refer to transactions that are not imported, such as after restoring events from a file into a browser with no transactions, the event SHALL say how many tagged transactions are missing and that its total is incomplete until they are imported.

#### Scenario: Restored tags without transactions
- **GIVEN** a restored event "Wedding" with 4 tagged transactions of which only 3 are imported
- **WHEN** the user opens "Wedding"
- **THEN** the total counts the 3 imported transactions
- **AND** a message says 1 tagged transaction is not imported, so the total is incomplete

#### Scenario: Missing transactions are imported
- **GIVEN** the message above is showing
- **WHEN** the user imports a file containing the missing transaction
- **THEN** the message disappears
- **AND** the total includes it

### Requirement: Back up and restore events
The system SHALL let the user save all events, budgets, tags and hand-logged entries to a file, and restore them from such a file. The file SHALL NOT contain imported transactions, only the transaction IDs of the tagged ones. Restoring SHALL ask for confirmation, then replace the events, tags and hand-logged entries in the browser with the file's contents. A file that is not a valid backup SHALL be rejected without changing anything.

#### Scenario: Save to a file
- **GIVEN** "Wedding" with a budget, 2 tagged transactions and 1 hand-logged entry
- **WHEN** the user chooses to save events to a file
- **THEN** a file is downloaded
- **AND** it contains the event, its budget, the 2 transaction IDs and the hand-logged entry
- **AND** it contains no transaction descriptions or amounts from imported transactions

#### Scenario: Restore from a file
- **GIVEN** a saved file with the event "Wedding" and a browser that has no events
- **WHEN** the user restores from the file and confirms
- **THEN** "Wedding" appears with its budget, tags and hand-logged entry

#### Scenario: Restore replaces what is there
- **GIVEN** the event "Honeymoon" exists and a saved file contains only "Wedding"
- **WHEN** the user restores from the file and confirms
- **THEN** only "Wedding" is listed

#### Scenario: Restore cancelled
- **GIVEN** an event "Honeymoon" exists
- **WHEN** the user starts a restore and then cancels
- **THEN** "Honeymoon" is unchanged

#### Scenario: Invalid file
- **WHEN** the user restores from a file that is not a saved events file
- **THEN** an error says the file is not a saved events file
- **AND** the events in the browser are unchanged

### Requirement: Keep saved balances when storage is upgraded
The system SHALL keep every saved balance, and the saved Google Sheets link, when it first stores transactions and events.

#### Scenario: Upgrade with existing balances
- **GIVEN** the browser has 3 accounts of saved balances from before this change
- **WHEN** the user opens the app after the update
- **THEN** the 3 accounts and the net worth are unchanged
- **AND** the Events tab works

### Requirement: Keep events on this computer
The system SHALL keep events, tags and hand-logged entries only in the browser's own storage on this computer, and SHALL NOT send them anywhere. Opening and using the Events tab SHALL NOT contact Google or any other outside address.

#### Scenario: Using events makes no outside requests
- **GIVEN** the app is open with imported transactions
- **WHEN** the user creates an event, tags transactions, logs spending and saves events to a file
- **THEN** the browser makes no requests to any address other than the app's own
