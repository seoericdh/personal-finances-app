# Business context

Status: draft for review. Lines marked (proposed) are suggestions the owner has not confirmed.

What the app must do is in the [first OpenSpec change](../openspec/changes/add-net-worth-tracking/proposal.md).

## Problem

The owner's money is spread across several accounts, with no single place to see the total. Mint used to do this, but it was discontinued. The owner wants to build a replacement they control, and to learn by building it. Existing tools, including Tiller's own net worth templates, are not a reason to skip building something.

## Users

- **Now:** the owner.
- **Possible later:** the owner and a second person together. Not being built now, but avoid choices that would make it hard to add.

## What success looks like

- (proposed) The owner can see their current net worth, and how it has changed, without adding up accounts by hand.
- (proposed) The owner trusts the number, because they can see which accounts and balance dates it came from.

## Phases

1. **Net worth:** the total across accounts, and how it changes over time.
2. **Spending clarity:** where the money went.

Later, not scheduled: a mobile app for the owner's own use. To keep that option open, keep the calculations separate from the screens so they can be reused.

## Out of scope for phase 1

- Connecting to banks directly. Tiller does that.
- A mobile app.
- Individual investments inside a brokerage account.
- Accounts without a bank feed, such as a home or car.
- (proposed) Spending, budgets and goals.
- (proposed) Logins or sharing with a second person.
- (proposed) Editing balances in the app. Corrections happen in the Tiller spreadsheet.

## Data source

Banks -> Tiller -> spreadsheet -> this app. The app only reads; it never changes the spreadsheet.

Tiller's **Balance History** sheet is a running log with one row per account per balance update. Documented columns: Date, Time, Account, Account #, Institution, Balance, Month, Week, Account ID, Balance ID, Type, Class. Column sets can vary. The owner's real export also has Account Status, Date Added and Source, and a first column with no name. Its dates are month/day/two-digit year, its times have AM or PM and are in UTC, and its Type values are lowercase, such as `credit card`.
Source: https://help.tiller.com/en/articles/821562-understanding-the-balance-history-sheet

Known risks:
- A Tiller user reported a mortgage balance switching from positive to negative partway through its history, while its Class stayed "Liability". Source: https://community.tillerhq.com/t/mortgage-balance-incorrectly-reported-as-a-negative-number/12248
- The owner's real export writes card debt as a positive number, which matches Tiller's advice to enter debts as positive numbers. The app reads a positive card balance as owed. If a source flips a card's sign, its debt would be read as a credit, so the Accounts tab labels each card "owed" or "credit".
- Accounts may not all update on the same day.
- Past balances are probably not supplied for newly linked accounts (users report this; no official statement found). History would then start on the day each account is connected, unless older balances are added to the sheet. Source: https://community.tiller.com/t/tips-on-backfilling-balance-history-for-newly-added-accounts/5333
- If older balances are added for only some accounts, past net worth will be wrong for those months.

## Glossary

- **Account:** one place that holds money or debt. Identified by Tiller's Account ID, because names can change.
- **Asset:** an account that adds to net worth, such as savings.
- **Liability:** an account that reduces net worth, such as a credit card.
- **Net worth:** total assets minus total liabilities.
- **Latest balance:** an account's most recent balance on or before a given date.

## Decisions

- **2026-12-20, accounts:** phase 1 covers checking, credit card and brokerage accounts. A brokerage account counts as one total balance.
- **2026-12-20, new accounts:** no special handling for the jump when an account is added. It happens too rarely to matter.
- **2026-12-20, spreadsheet:** probably Google Sheets.
- **2026-12-20, tabs:** Overview, Accounts and Import. Spending can be added in phase 2.
- **2026-12-20, charts:** daily figures, with 1-month, 3-month, 12-month and all-time ranges. 12 months is the default. Exact amounts on hover, and a comparison with the end of last month. Each account has its own chart.
- **2026-12-20, credit card sign:** in the owner's real export, a positive card balance means money is owed. A negative one is a credit, such as an overpaid card, and reduces total liabilities. This reverses the first version of this decision, which assumed the opposite before a real export was checked.
- **2026-12-20, amounts on screen:** whole dollars only, rounded, with no cents. A credit card with exactly nothing owed shows "No balance".
- **2026-12-20, time zone:** Tiller's Date and Time are UTC. Each balance is placed on the day it falls on in the owner's own time zone, so an evening balance is not dated the next day. Balances entered by hand, which have no time, are not converted.
- **2026-12-20, repeated rows:** rows with the same account, date and time are one balance, even with different Balance IDs. The real export has such rows. If their amounts differ, the largest is kept.
- **2026-12-20, out-of-date balances:** a balance is out of date once it is more than 7 days old.
- **2026-12-20, import:** the first version reads a CSV file exported from the spreadsheet.
- **2026-12-20, daily balances:** when an account has several balances in a day, use the latest by time, not the highest amount. The highest would count money twice when it moves between accounts. Days without a new balance use the last known one.
- **2026-12-20, corrections:** when a past balance is corrected in the spreadsheet and imported again, the app updates its history to match.

- **2026-12-21, spending events:** phase 2 is manual tagging of transactions to events on a fourth Events tab. An event has a running total, shown as spent so far, and an optional budget in whole dollars.
- **2026-12-21, whose spending:** the total is every imported transaction tagged, from the owner and their partner together.
- **2026-12-21, refunds:** refunds and returned deposits reduce an event's total. Tiller writes spending as negative, so the total is minus the sum of tagged amounts and hand-logged entries.
- **2026-12-21, one event per transaction, original purchase:** a transaction can be in one event at most. Tag the original purchase, not the card payment or transfer that settles it. The app only reminds, it does not detect this.
- **2026-12-21, events and net worth:** events are separate from net worth and never change it.
- **2026-12-21, hand-logged spending:** spending that did not go through an account can be logged by hand in an event.
- **2026-12-21, items in whole dollars:** event items and totals are shown in whole dollars, like the rest of the app, so a list can differ from the total by a dollar of rounding.
- **2026-12-21, transactions import:** transactions come from the Tiller Transactions tab by CSV or Sync, kept once by Transaction ID. A problem with the Transactions tab never stops balances from saving.
- **2026-12-21, where events live:** events, tags and hand-logged entries stay in the browser only. A backup file holds them without transaction details, and restoring replaces what is there after confirmation.
- **2026-12-24, installable app:** the app is published on GitHub Pages and installed from Chrome as a PWA. Data still stays in the browser. A native desktop app was rejected because Google blocks sign-in inside embedded windows.

## Open questions

None right now.
