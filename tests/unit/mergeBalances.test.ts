import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import type { Balance } from "../../src/balances/types";
import { mergeBalances } from "../../src/balances/mergeBalances";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";

function balance(
  key: string,
  amountCents: number,
  overrides: Partial<Balance> = {},
): Balance {
  return {
    key,
    accountId: "acct-a",
    accountName: "Test Account",
    institution: "Sample Bank",
    type: "checking",
    accountClass: "Asset",
    moment: { kind: "date", date: "2026-03-18" },
    amountCents,
    ...overrides,
  };
}

function fromFixture(name: string) {
  const text = readFileSync(
    path.join(import.meta.dirname, "..", "fixtures", name),
    "utf-8",
  );
  const result = parseBalanceFile(text);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.balances;
}

test("everything in the first import is added", () => {
  const { balances, counts } = mergeBalances(
    [],
    [balance("a", 100), balance("b", 200)],
  );
  expect(balances).toHaveLength(2);
  expect(counts).toEqual({ added: 2, updated: 0, unchanged: 0 });
});

test("importing the same balances again adds nothing", () => {
  const stored = [balance("a", 100), balance("b", 200)];
  const { balances, counts } = mergeBalances(stored, stored);
  expect(balances).toHaveLength(2);
  expect(counts).toEqual({ added: 0, updated: 0, unchanged: 2 });
});

test("a row repeated within one import is stored once and counted as unchanged", () => {
  const { balances, counts } = mergeBalances(
    [],
    [balance("a", 100), balance("a", 100)],
  );
  expect(balances).toHaveLength(1);
  expect(counts).toEqual({ added: 1, updated: 0, unchanged: 1 });
});

test("repeated rows with different amounts keep the largest", () => {
  const { balances, counts } = mergeBalances(
    [],
    [balance("a", 90000), balance("a", 100000)],
  );
  expect(balances).toEqual([balance("a", 100000)]);
  expect(counts).toEqual({ added: 1, updated: 0, unchanged: 1 });
});

test("the largest amount wins whatever the order of the rows", () => {
  const { balances } = mergeBalances(
    [],
    [balance("a", 100000), balance("a", 90000)],
  );
  expect(balances).toEqual([balance("a", 100000)]);
});

test("a corrected amount replaces the stored one and is counted as updated", () => {
  const stored = [balance("a", 100000), balance("b", 120000)];
  const { balances, counts } = mergeBalances(stored, [
    balance("a", 90000),
    balance("b", 120000),
  ]);
  expect(balances).toEqual([balance("a", 90000), balance("b", 120000)]);
  expect(counts).toEqual({ added: 0, updated: 1, unchanged: 1 });
});

test("repeated rows are reduced to the largest before comparing with the stored amount", () => {
  const { balances, counts } = mergeBalances(
    [balance("a", 90000)],
    [balance("a", 80000), balance("a", 100000)],
  );
  expect(balances).toEqual([balance("a", 100000)]);
  expect(counts).toEqual({ added: 0, updated: 1, unchanged: 1 });
});

test("balances missing from a later import are kept", () => {
  const { balances } = mergeBalances(
    [balance("a", 100), balance("b", 200)],
    [balance("a", 100)],
  );
  expect(balances).toHaveLength(2);
});

test("the repeated-rows file stores 9 balances and counts 5 as unchanged", () => {
  const { balances, counts } = mergeBalances(
    [],
    fromFixture("repeated-rows.csv"),
  );
  expect(balances).toHaveLength(9);
  expect(counts).toEqual({ added: 9, updated: 0, unchanged: 5 });
});

test("a file of new, corrected and existing balances is counted separately", () => {
  const first = mergeBalances([], fromFixture("mixed-result-existing.csv"));
  expect(first.counts).toEqual({ added: 40, updated: 0, unchanged: 0 });
  const second = mergeBalances(
    first.balances,
    fromFixture("mixed-result-update.csv"),
  );
  expect(second.counts).toEqual({ added: 12, updated: 1, unchanged: 39 });
});

test("fixing a blank Class on an existing balance updates it even when the amount is unchanged", () => {
  const stored = [balance("a", 80000, { accountClass: "" })];
  const fixed = [balance("a", 80000, { accountClass: "Asset" })];
  const { balances, counts } = mergeBalances(stored, fixed);
  expect(balances).toEqual(fixed);
  expect(counts).toEqual({ added: 0, updated: 1, unchanged: 0 });
});

test.each([
  { accountName: "Renamed Checking" },
  { institution: "New Bank" },
  { type: "credit card" },
])(
  "updating %j on an existing balance replaces the stored row and counts as updated",
  (change) => {
    const stored = [balance("a", 50000)];
    const incoming = [balance("a", 50000, change)];
    const { balances, counts } = mergeBalances(stored, incoming);
    expect(balances).toEqual(incoming);
    expect(counts).toEqual({ added: 0, updated: 1, unchanged: 0 });
  },
);
