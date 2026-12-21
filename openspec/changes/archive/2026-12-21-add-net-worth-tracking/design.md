# Design

## Context

This is a new app with no existing code. It runs on one Mac, for one person, and reads a CSV file exported from Tiller. See [proposal.md](proposal.md) for the motivation and `specs/` for the required behavior.

```
Tiller CSV -> Import -> Saved balances -> Calculations -> Screens
```

## Goals / Non-Goals

**Goals:**

- Keep the calculations independent of the screens and storage, so they are easy to test and a mobile app can reuse them.
- Keep financial data on the Mac.
- Make every step of the build visible in a browser, so Playwright can verify it.

**Non-Goals:**

- A server, accounts or syncing between devices.
- Choosing the mobile technology.

## Decisions

### TypeScript, React and Vite

They are widely used and well documented, which suits a learning project. TypeScript catches many mistakes before the app runs. *Alternative:* plain JavaScript with no framework has less to learn at first, but three tabs of linked data become hard to manage.

### Balances are stored in the browser (IndexedDB)

There is no server to run, and the app never sends balances anywhere. Losing the data is recoverable, because Tiller keeps the original. *Alternative:* a database file on the Mac is sturdier but needs a small server.

### The calculations are plain functions

They receive balances, today's date and the user's time zone, and return figures. They never read the clock, the time zone, storage or the screen. Tests can therefore fix today's date and time zone, and "7 days old" always gives the same result.

### Money is stored as whole cents

Decimal numbers cause small rounding errors when added. *Alternative:* a decimal library adds a dependency for a problem whole numbers already solve. Screens show whole dollars, rounded, to keep them simple. The cents stay in storage, so totals are added exactly and rounded only for display.

### A balance is identified by account ID, date and time

This is how an import tells a new balance from a corrected one. *Alternative:* Tiller's Balance ID is meant to be unique, but a user has reported reusing one ID across manually entered rows, which would overwrite real history here.

- The sheet's Date and Time are in UTC. A real export confirmed it: balances recorded one evening in a US time zone were stamped in the early hours of the next day. The day of a balance is the day that moment falls on in the user's own time zone, so the evening balance counts as that evening.
- A blank time, as on a balance entered by hand, counts as the start of the listed date, as written, with no time zone conversion.
- Rows with the same account, date and time are one balance, even when their Balance IDs differ. The real export has such rows, each repeated with the same amount. If their amounts differ, the largest is kept. Tiller users have reported such conflicts.
- The real export writes dates as month/day/two-digit year (12/21/26), times with AM or PM (3:00 AM), and amounts with a dollar sign and commas ($1,234.56). It has extra columns the app ignores, including one with no name.

### Class and Type decide how an account counts

The sheet's Class column (Asset or Liability) decides which side of net worth an account is on. A blank Class leaves the account out and flags it. The Type column identifies credit cards (the real export writes `credit card`, in lowercase), and only cards get the sign rule: a positive balance is money owed and a negative one is a credit. This is how the real export writes card debt, and it matches Tiller's advice to enter debts as positive numbers. Every other balance counts as shown, so a negative balance on an asset lowers assets. Liabilities that are not credit cards are outside the first version. *Alternative:* guessing from the account name breaks when a name changes. The column names and values were checked against a real export.

### An import is all or nothing

The whole file is checked before anything is saved, so a bad file cannot leave partial data.

### Recharts for charts, Papa Parse for CSV

Recharts is made for React and includes hover. Papa Parse handles CSV details such as commas inside quoted names. *Alternative:* writing these by hand adds risk without helping the product.

### Vitest and Playwright for tests

Vitest checks the calculations and import rules quickly. Playwright checks each scenario in the running app and takes the screenshots required by `AGENTS.md`. All test data is made up.

### Code checks run automatically

Prettier formats the code, ESLint checks it (including a rule that forbids code comments), and gitleaks blocks any commit that contains a secret. Claude Code hooks run the formatter and linter after every edit, and run the Vitest tests before Claude finishes. A git hook runs the secret scan on every commit. Playwright is not automatic, because it needs the running app, so each slice is verified as `AGENTS.md` describes. *Alternative:* written rules alone are suggestions that can be forgotten.

### Visual design

`mockups/net-worth.html` is the visual reference. It is a throwaway design, so its code is not reused.

- **Priority:** current net worth is by far the largest element, and always shows today. The chart is large. Changes, assets, debt and warnings are small.
- **Color:** white page, deep indigo `#1c1440` text, `#7d70cf` chart line over a `#f0eefa` lavender fill.
- **Highlights:** light green `#c9f2d3` for up, light red `#ffd4d6` for down, yellow `#ffe584` for the selected tab or range, and a plain outline for warnings. Arrows and words carry the same meaning, so nothing depends on color alone.
- **Type:** Archivo, with wide, heavy figures. The font is bundled with the app, so it makes no outside requests.
- **Motion:** the net worth figure counts up once on opening. This is skipped when the device asks for reduced motion.
- **Light only** for the first version.

### Build in slices that can each be seen

1. Three tabs and the first-use message
2. Import and the Accounts list
3. Net worth, monthly change and warnings
4. Net worth chart
5. Individual account charts

## Risks / Trade-offs

- Clearing browser data erases the app's copy → Import the CSV again.
- The browser keeps data separately for each web address, including the port number, so opening the app at a different address shows no data → Always open it at the same address, which the README states.
- Tiller's Date and Time are UTC, so the same moment can fall on different days in different time zones → The app converts to the user's own time zone. Changing time zone later can move a balance to a neighboring day, which is accepted.
- Tiller does not document what a hand-entered row looks like, and all of the owner's accounts are bank-fed, so a manual balance may not have a blank time → Check a real manual row before relying on the no-conversion rule.
- A row deleted from the spreadsheet stays in the app → Accepted for the first version. Clearing the browser data and importing again fixes it.
- A card's sign flips in Tiller, as one user reported for a mortgage, so debt reads as a credit or the reverse → The Accounts tab labels each card "owed" or "credit", which makes it noticeable.
- Tiller may add or rename columns later → The import names any missing required column and ignores extra ones.
