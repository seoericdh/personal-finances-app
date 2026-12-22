import { expect, test } from "vitest";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";
import { parseTransactionFile } from "../../src/transactions/parseTransactionFile";

const TRANSACTIONS =
  "Date,Description,Category,Amount,Account,Transaction ID\n";
const BALANCES =
  "Date,Time,Account,Institution,Account ID,Balance,Type,Class\n";
const GOOD_BALANCE = "3/1/26,,Checking,Sample Bank,a,$5,checking,Asset";

test.each([
  [
    "a quote that is never closed",
    '3/1/2026,Sample Venue,,-$5,Card,t1\n3/2/2026,Sample Diner,,-$6,Card,"t2\n3/3/2026,Sample Cafe,,-$7,Card,t3\n',
  ],
  [
    "a stray quote before a quoted value",
    '3/1/2026,"Sample Cafe,Dining,-$10.00,Card,t1\n3/2/2026,"Sample Diner",Dining,-$20.00,Card,t2\n',
  ],
])("a transactions file with %s is rejected", (_problem, rows) => {
  const result = parseTransactionFile(TRANSACTIONS + rows);
  expect(result).toMatchObject({ ok: false });
  expect(result.ok ? "" : result.error).toMatch(/quotation mark/);
});

test("a balances file with a quote that is never closed is rejected", () => {
  const result = parseBalanceFile(
    `${BALANCES}${GOOD_BALANCE}\n3/2/26,,"Checking,Sample Bank,a,$6,checking,Asset\n`,
  );
  expect(result.ok ? "" : result.error).toMatch(/quotation mark/);
});

test("a row with more values than there are columns is named", () => {
  const result = parseBalanceFile(
    `${BALANCES},,,,,,,,stray note\n${GOOD_BALANCE}\n`,
  );
  expect(result.ok ? "" : result.error).toMatch(/Row 2: .*more values/);
});

test("empty extra commas and blank lines are still accepted", () => {
  const result = parseBalanceFile(
    `${BALANCES}${GOOD_BALANCE},,\n,,,,,,,,,,\n\n`,
  );
  expect(result).toMatchObject({ ok: true });
});
