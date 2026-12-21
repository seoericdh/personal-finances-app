import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { accountHistory } from "../../src/balances/accountHistory";
import { mergeBalances } from "../../src/balances/mergeBalances";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";
import type { Balance } from "../../src/balances/types";
import { FIXED_NOW, FIXED_TIME_ZONE } from "../support/fixed-time";

const options = { today: FIXED_NOW, timeZone: FIXED_TIME_ZONE };

function fromFixture(name: string): Balance[] {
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

function balance(
  accountId: string,
  utc: string,
  amountCents: number,
  accountClass = "Asset",
): Balance {
  return {
    key: `${accountId}|${utc}`,
    accountId,
    accountName: accountId,
    institution: "Sample Bank",
    type: "checking",
    accountClass,
    moment: { kind: "instant", utc },
    amountCents,
  };
}

function balanceByDay(balances: Balance[], accountId: string) {
  return Object.fromEntries(
    accountHistory(balances, accountId, options).map(
      ({ day, balanceCents }) => [day, balanceCents],
    ),
  );
}

test("an account that is not in the data has no history", () => {
  expect(accountHistory([], "acct-checking", options)).toEqual([]);
  expect(
    accountHistory(
      [balance("other", "2026-03-10T17:00:00.000Z", 100000)],
      "acct-checking",
      options,
    ),
  ).toEqual([]);
});

test("the history holds only the chosen account's own balance", () => {
  const balances = fromFixture("six-months-two-accounts.csv");
  const history = accountHistory(balances, "acct-checking", options);
  expect(history[0]).toEqual({ day: "2025-09-20", balanceCents: 300000 });
  expect(history.at(-1)).toEqual({ day: "2026-03-20", balanceCents: 500000 });
  expect(history.every(({ balanceCents }) => balanceCents <= 500000)).toBe(
    true,
  );
});

test("the history starts on the account's own first day, not the first day of all accounts", () => {
  const balances = fromFixture("six-months-two-accounts.csv");
  const brokerage = accountHistory(balances, "acct-brokerage", options);
  expect(brokerage[0]?.day).toBe("2025-11-01");
  expect(brokerage).toHaveLength(140);
});

test("the history has one figure for every day through today", () => {
  const balances = fromFixture("six-months-two-accounts.csv");
  expect(accountHistory(balances, "acct-checking", options)).toHaveLength(182);
});

test("the latest balance of the day is used, even when it is not the highest", () => {
  const history = balanceByDay(
    fromFixture("latest-balance-of-day.csv"),
    "acct-checking",
  );
  expect(history["2026-02-28"]).toBe(40000);
});

test("days without a new balance keep the last known balance", () => {
  const history = balanceByDay(fromFixture("gap-days.csv"), "acct-checking");
  expect(history["2026-03-10"]).toBe(100000);
  expect(history["2026-03-11"]).toBe(100000);
  expect(history["2026-03-12"]).toBe(100000);
  expect(history["2026-03-13"]).toBe(120000);
  expect(history["2026-03-20"]).toBe(120000);
});

test("balances dated after today are not charted", () => {
  const history = accountHistory(
    [
      balance("acct-a", "2026-03-10T17:00:00.000Z", 100000),
      balance("acct-a", "2026-03-25T17:00:00.000Z", 900000),
    ],
    "acct-a",
    options,
  );
  expect(history.at(-1)).toEqual({ day: "2026-03-20", balanceCents: 100000 });
});

test("a credit card keeps the sign it is written with, so owed money is positive", () => {
  const history = balanceByDay(fromFixture("card-history.csv"), "acct-card");
  expect(history["2026-03-10"]).toBe(150000);
  expect(history["2026-03-16"]).toBe(0);
});

test("an account that is neither an asset nor a liability still has a history", () => {
  const history = accountHistory(
    [balance("acct-a", "2026-03-10T17:00:00.000Z", 80000, "")],
    "acct-a",
    options,
  );
  expect(history[0]).toEqual({ day: "2026-03-10", balanceCents: 80000 });
});

test("a corrected past balance changes every day that depends on it", () => {
  const merged = mergeBalances(
    fromFixture("corrected-before.csv"),
    fromFixture("corrected-after.csv"),
  );
  const history = balanceByDay(merged.balances, "acct-checking");
  expect(history["2026-03-10"]).toBe(90000);
  expect(history["2026-03-11"]).toBe(90000);
  expect(history["2026-03-12"]).toBe(120000);
});
