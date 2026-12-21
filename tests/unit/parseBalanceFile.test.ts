import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";

const HEADER = "Date,Time,Account,Institution,Account ID,Balance,Type,Class";

function file(...rows: string[]) {
  return [HEADER, ...rows].join("\n");
}

function row(date: string, time: string, balance = "$100.00", id = "acct-a") {
  return `${date},${time},Test Account,Sample Bank,${id},"${balance}",checking,Asset`;
}

function fixture(name: string) {
  return readFileSync(
    path.join(import.meta.dirname, "..", "fixtures", name),
    "utf-8",
  );
}

function parsed(text: string) {
  const result = parseBalanceFile(text);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.balances;
}

function failure(text: string) {
  const result = parseBalanceFile(text);
  if (result.ok) {
    throw new Error("The file was accepted");
  }
  return result.error;
}

test("reads an account, an amount and a moment from a row", () => {
  const [balance] = parsed(
    file(
      '3/19/26,3:00 AM,Test Checking,Sample Bank,acct-checking,"$5,000.00",checking,Asset',
    ),
  );
  expect(balance).toMatchObject({
    accountId: "acct-checking",
    accountName: "Test Checking",
    institution: "Sample Bank",
    type: "checking",
    accountClass: "Asset",
    amountCents: 500000,
    moment: { kind: "instant", utc: "2026-03-19T03:00:00.000Z" },
  });
});

test("reads a file in Tiller's layout, ignoring extra and unnamed columns", () => {
  expect(parsed(fixture("valid-three-accounts.csv"))).toHaveLength(3);
});

test("reads the 12-hour clock, including noon and midnight", () => {
  const moments = parsed(
    file(
      row("3/19/26", "12:00 AM"),
      row("3/19/26", "12:30 PM"),
      row("3/19/26", "1:05 PM"),
    ),
  ).map((balance) => balance.moment);
  expect(moments).toEqual([
    { kind: "instant", utc: "2026-03-19T00:00:00.000Z" },
    { kind: "instant", utc: "2026-03-19T12:30:00.000Z" },
    { kind: "instant", utc: "2026-03-19T13:05:00.000Z" },
  ]);
});

test("a row with no time keeps its listed date", () => {
  const [balance] = parsed(file(row("3/19/26", "")));
  expect(balance?.moment).toEqual({ kind: "date", date: "2026-03-19" });
});

test("rows for the same account, date and time share a key, whatever their amounts", () => {
  const [first, second, otherTime] = parsed(
    file(
      row("3/19/26", "3:00 PM", "$900.00"),
      row("3/19/26", "3:00 PM", "$1,000.00"),
      row("3/19/26", "4:00 PM", "$900.00"),
    ),
  );
  expect(first?.key).toBe(second?.key);
  expect(first?.key).not.toBe(otherTime?.key);
});

test("rows for different accounts never share a key", () => {
  const [first, second] = parsed(
    file(
      row("3/19/26", "3:00 PM", "$1.00", "acct-a"),
      row("3/19/26", "3:00 PM", "$1.00", "acct-b"),
    ),
  );
  expect(first?.key).not.toBe(second?.key);
});

test("a blank Class is kept blank", () => {
  const [balance] = parsed(fixture("blank-class.csv"));
  expect(balance?.accountClass).toBe("");
});

test("blank lines are skipped", () => {
  expect(
    parsed(file(row("3/19/26", "3:00 PM"), "", row("3/20/26", "3:00 PM"))),
  ).toHaveLength(2);
});

test("a missing Balance column is named", () => {
  expect(failure(fixture("missing-balance-column.csv"))).toContain("Balance");
});

test("every missing column is named", () => {
  const error = failure("Date,Time,Account\n3/19/26,3:00 PM,Test");
  for (const column of [
    "Institution",
    "Account ID",
    "Balance",
    "Type",
    "Class",
  ]) {
    expect(error).toContain(column);
  }
});

test("a row with an invalid balance is named by its spreadsheet row", () => {
  const error = failure(fixture("invalid-balance-row.csv"));
  expect(error).toMatch(/row 3/i);
  expect(error).toContain("Balance");
});

test("a row with an invalid date is named", () => {
  const error = failure(file(row("13/45/26", "3:00 PM")));
  expect(error).toMatch(/row 2/i);
  expect(error).toContain("Date");
});

test("a row with an invalid time is named", () => {
  const error = failure(file(row("3/19/26", "25:00 PM")));
  expect(error).toMatch(/row 2/i);
  expect(error).toContain("Time");
});

test("a row with no Account ID is named", () => {
  const error = failure(file(row("3/19/26", "3:00 PM", "$1.00", "")));
  expect(error).toMatch(/row 2/i);
  expect(error).toContain("Account ID");
});

test("a file with no rows is rejected", () => {
  expect(failure(HEADER)).toMatch(/no balances/i);
});
