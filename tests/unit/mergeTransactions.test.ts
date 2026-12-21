import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { mergeTransactions } from "../../src/transactions/mergeTransactions";
import { parseTransactionFile } from "../../src/transactions/parseTransactionFile";
import type { Transaction } from "../../src/transactions/types";

function transaction(
  id: string,
  amountCents: number,
  overrides: Partial<Transaction> = {},
): Transaction {
  return {
    id,
    date: "2026-03-01",
    description: "Sample Venue",
    category: "",
    amountCents,
    account: "Test Checking",
    ...overrides,
  };
}

function fromFixture(name: string) {
  const text = readFileSync(
    path.join(import.meta.dirname, "..", "fixtures", name),
    "utf-8",
  );
  const result = parseTransactionFile(text);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.transactions;
}

test("everything in the first import is added", () => {
  const { transactions, counts } = mergeTransactions(
    [],
    fromFixture("transactions-valid.csv"),
  );

  expect(transactions).toHaveLength(5);
  expect(counts).toEqual({ added: 5, updated: 0, unchanged: 0 });
});

test("importing the same file again changes nothing", () => {
  const first = mergeTransactions([], fromFixture("transactions-valid.csv"));
  const second = mergeTransactions(
    first.transactions,
    fromFixture("transactions-valid.csv"),
  );

  expect(second.transactions).toHaveLength(5);
  expect(second.counts).toEqual({ added: 0, updated: 0, unchanged: 5 });
});

test("a file that repeats three and adds two reports two added and three unchanged", () => {
  const first = mergeTransactions([], fromFixture("transactions-valid.csv"));
  const second = mergeTransactions(
    first.transactions,
    fromFixture("transactions-overlap.csv"),
  );

  expect(second.transactions).toHaveLength(7);
  expect(second.counts).toEqual({ added: 2, updated: 0, unchanged: 3 });
});

test("a corrected amount replaces the stored transaction and counts as updated", () => {
  const first = mergeTransactions([], fromFixture("transactions-valid.csv"));
  const second = mergeTransactions(
    first.transactions,
    fromFixture("transactions-corrected.csv"),
  );

  expect(second.counts).toEqual({ added: 0, updated: 1, unchanged: 4 });
  const venue = second.transactions.find((item) => item.id === "txn-0001");
  expect(venue?.amountCents).toBe(-45000);
});

test.each([
  ["date", { date: "2026-03-02" }],
  ["description", { description: "Sample Venue Hall" }],
  ["category", { category: "Venue" }],
  ["amount", { amountCents: -1 }],
  ["account", { account: "Test Card" }],
])("a changed %s counts as updated", (_name, change) => {
  const stored = [transaction("txn-1", -5000)];
  const { counts } = mergeTransactions(stored, [
    transaction("txn-1", -5000, change),
  ]);

  expect(counts).toEqual({ added: 0, updated: 1, unchanged: 0 });
});

test("transactions missing from a later file are kept", () => {
  const first = mergeTransactions([], fromFixture("transactions-valid.csv"));
  const second = mergeTransactions(
    first.transactions,
    fromFixture("transactions-shorter.csv"),
  );

  expect(second.transactions).toHaveLength(5);
  expect(second.counts).toEqual({ added: 0, updated: 0, unchanged: 3 });
});

test("two rows with the same ID are one transaction, and the later row is kept", () => {
  const { transactions, counts } = mergeTransactions(
    [],
    fromFixture("transactions-repeated-id.csv"),
  );

  expect(transactions).toHaveLength(1);
  expect(transactions[0]?.amountCents).toBe(-45000);
  expect(counts).toEqual({ added: 1, updated: 0, unchanged: 1 });
});

test("a repeated ID in a file does not count as an update to a stored transaction", () => {
  const stored = [transaction("txn-1", -5000)];
  const { counts } = mergeTransactions(stored, [
    transaction("txn-1", -5000),
    transaction("txn-1", -5000),
  ]);

  expect(counts).toEqual({ added: 0, updated: 0, unchanged: 2 });
});
