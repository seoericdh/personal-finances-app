import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { parseTransactionFile } from "../../src/transactions/parseTransactionFile";

const HEADER = "Date,Description,Category,Amount,Account,Transaction ID";

function file(...rows: string[]) {
  return [HEADER, ...rows].join("\n");
}

function row(date: string, amount: string, id = "txn-a", category = "") {
  return `${date},Sample Venue,${category},"${amount}",Test Checking,${id}`;
}

function fixture(name: string) {
  return readFileSync(
    path.join(import.meta.dirname, "..", "fixtures", name),
    "utf-8",
  );
}

function parsed(text: string) {
  const result = parseTransactionFile(text);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.transactions;
}

function failure(text: string) {
  const result = parseTransactionFile(text);
  if (result.ok) {
    throw new Error("The file was accepted");
  }
  return result.error;
}

test("reads a transaction from a row", () => {
  const [transaction] = parsed(file(row("3/1/2026", "-$500.00", "txn-1")));

  expect(transaction).toEqual({
    id: "txn-1",
    date: "2026-03-01",
    description: "Sample Venue",
    category: "",
    amountCents: -50000,
    account: "Test Checking",
  });
});

test("reads a valid file with five transactions", () => {
  const transactions = parsed(fixture("transactions-valid.csv"));

  expect(transactions).toHaveLength(5);
  expect(transactions.map((transaction) => transaction.id)).toEqual([
    "txn-0001",
    "txn-0002",
    "txn-0003",
    "txn-0004",
    "txn-0005",
  ]);
});

test("reads a date with a four-digit year", () => {
  const [transaction] = parsed(file(row("12/21/2026", "-$1,234.56")));

  expect(transaction?.date).toBe("2026-12-21");
  expect(transaction?.amountCents).toBe(-123456);
});

test("reads a date with a two-digit year", () => {
  const [transaction] = parsed(fixture("transactions-two-digit-year.csv"));

  expect(transaction?.date).toBe("2026-12-21");
});

test("reads spending with a minus sign and with brackets, and income without a sign", () => {
  const [minus, brackets] = parsed(
    fixture("transactions-negative-formats.csv"),
  );
  const [income] = parsed(file(row("3/5/2026", "$2,000.00")));

  expect(minus?.amountCents).toBe(-123456);
  expect(brackets?.amountCents).toBe(-5000);
  expect(income?.amountCents).toBe(200000);
});

test("ignores extra columns, including one with no name", () => {
  const transactions = parsed(fixture("transactions-extra-columns.csv"));

  expect(transactions).toHaveLength(2);
});

test("accepts a Category column that is blank on every row", () => {
  const transactions = parsed(fixture("transactions-valid.csv"));

  expect(transactions.every((transaction) => transaction.category === "")).toBe(
    true,
  );
});

test("keeps a category when there is one", () => {
  const [transaction] = parsed(
    file(row("3/1/2026", "-$10.00", "txn-1", "Groceries")),
  );

  expect(transaction?.category).toBe("Groceries");
});

test("names a missing Transaction ID column", () => {
  const error = failure(fixture("transactions-missing-id-column.csv"));

  expect(error).toContain("Transaction ID");
  expect(error).toMatch(/missing/i);
});

test("names the missing columns when a balances file is chosen", () => {
  const error = failure(fixture("valid-three-accounts.csv"));

  expect(error).toContain("Description");
  expect(error).toContain("Amount");
  expect(error).toContain("Transaction ID");
});

test("names the row with an amount that is not a number", () => {
  const error = failure(fixture("transactions-bad-amount.csv"));

  expect(error).toContain("Row 3");
  expect(error).toContain("twelve dollars");
});

test("names the row with a blank Transaction ID", () => {
  const error = failure(fixture("transactions-blank-id.csv"));

  expect(error).toContain("Row 3");
  expect(error).toContain("Transaction ID");
});

test("names the row with a date that is not a date", () => {
  const error = failure(file(row("13/45/2026", "-$10.00")));

  expect(error).toContain("Row 2");
  expect(error).toContain("13/45/2026");
});

test("rejects a file with no transactions in it", () => {
  expect(failure(fixture("transactions-empty.csv"))).toMatch(
    /no transactions/i,
  );
});

test("saves nothing from a file with one bad row", () => {
  const result = parseTransactionFile(fixture("transactions-bad-amount.csv"));

  expect(result.ok).toBe(false);
  expect("transactions" in result).toBe(false);
});
