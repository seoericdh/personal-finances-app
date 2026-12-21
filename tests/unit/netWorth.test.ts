import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";
import type { Balance } from "../../src/balances/types";
import { netWorthOn, summarizeNetWorth } from "../../src/netWorth/netWorth";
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

function summary(name: string) {
  return summarizeNetWorth(fromFixture(name), options);
}

function balance(
  accountId: string,
  utc: string,
  amountCents: number,
  accountClass = "Asset",
  type = "checking",
): Balance {
  return {
    key: `${accountId}|${utc}`,
    accountId,
    accountName: accountId,
    institution: "Sample Bank",
    type,
    accountClass,
    moment: { kind: "instant", utc },
    amountCents,
  };
}

test("net worth is assets minus liabilities, from the latest balance of each account", () => {
  expect(summary("valid-three-accounts.csv")).toMatchObject({
    assetsCents: 2500000,
    liabilitiesCents: 150000,
    netWorthCents: 2350000,
  });
});

test("an account with several past balances counts only its latest", () => {
  expect(summary("several-past-balances.csv").netWorthCents).toBe(500000);
});

test("net worth is negative when liabilities are larger than assets", () => {
  expect(summary("liabilities-exceed-assets.csv").netWorthCents).toBe(-50000);
});

test("a positive credit card balance is money owed", () => {
  expect(summary("card-owed.csv")).toMatchObject({
    liabilitiesCents: 150000,
    netWorthCents: 350000,
  });
});

test("an overpaid card reduces total liabilities", () => {
  expect(summary("card-overpaid.csv")).toMatchObject({
    liabilitiesCents: 145000,
    netWorthCents: 355000,
  });
});

test("a negative balance on an asset lowers assets", () => {
  const balances = [
    balance("acct-a", "2026-03-18T17:00:00.000Z", -20000),
    balance("acct-b", "2026-03-18T17:00:00.000Z", 100000),
  ];
  expect(summarizeNetWorth(balances, options).assetsCents).toBe(80000);
});

test("the latest balance of a day is used, even when it is not the highest", () => {
  const net = netWorthOn(
    fromFixture("latest-balance-of-day.csv"),
    "2026-02-28",
    FIXED_TIME_ZONE,
  );
  expect(net.netWorthCents).toBe(40000);
});

test("a card paid off during the day is counted at its latest balance", () => {
  const balances = [
    balance("checking", "2026-03-10T09:00:00.000Z", 500000),
    balance("checking", "2026-03-10T17:00:00.000Z", 350000),
    balance(
      "card",
      "2026-03-10T09:00:00.000Z",
      150000,
      "Liability",
      "credit card",
    ),
    balance("card", "2026-03-10T17:00:00.000Z", 0, "Liability", "credit card"),
  ];
  expect(
    netWorthOn(balances, "2026-03-10", FIXED_TIME_ZONE).netWorthCents,
  ).toBe(350000);
});

test("balances dated after the day are not counted", () => {
  const balances = [
    balance("acct-a", "2026-03-18T17:00:00.000Z", 100000),
    balance("acct-a", "2026-03-25T17:00:00.000Z", 900000),
  ];
  expect(summarizeNetWorth(balances, options).netWorthCents).toBe(100000);
});

test("an account that is neither an asset nor a liability is left out", () => {
  expect(summary("unclassified-with-checking.csv")).toMatchObject({
    netWorthCents: 500000,
    leftOutCount: 1,
  });
});

test("an out-of-date balance still counts toward net worth, and is counted as out of date", () => {
  expect(summary("out-of-date-balance.csv")).toMatchObject({
    netWorthCents: 700000,
    outOfDateCount: 1,
  });
});

test("a fresh set of balances has no warnings", () => {
  expect(summary("valid-three-accounts.csv")).toMatchObject({
    outOfDateCount: 0,
    leftOutCount: 0,
  });
});

test("an account that is left out is not also counted as out of date", () => {
  const balances = [
    balance("checking", "2026-03-18T17:00:00.000Z", 500000),
    balance("stale", "2026-03-01T17:00:00.000Z", 80000, ""),
  ];
  expect(summarizeNetWorth(balances, options)).toMatchObject({
    outOfDateCount: 0,
    leftOutCount: 1,
  });
});

test("there is nothing to total before anything is imported", () => {
  expect(summarizeNetWorth([], options)).toMatchObject({
    netWorthCents: 0,
    change: null,
  });
});

test("net worth that grew since the end of last month is reported as up", () => {
  expect(summary("up-month.csv").change).toEqual({
    cents: 60000,
    direction: "up",
  });
});

test("net worth that fell since the end of last month is reported as down", () => {
  expect(summary("down-month.csv").change).toEqual({
    cents: -80000,
    direction: "down",
  });
});

test("net worth that is the same as at the end of last month is reported as flat", () => {
  expect(summary("unchanged-month.csv").change).toEqual({
    cents: 0,
    direction: "flat",
  });
});

test("a change that rounds to nothing in whole dollars is reported as flat", () => {
  const balances = [
    balance("acct-a", "2026-02-27T17:00:00.000Z", 100000),
    balance("acct-a", "2026-03-18T17:00:00.000Z", 100030),
  ];
  expect(summarizeNetWorth(balances, options).change?.direction).toBe("flat");
});

test("there is no comparison when nothing was recorded before this month", () => {
  expect(summary("valid-three-accounts.csv").change).toBeNull();
  expect(summary("several-past-balances.csv").change).toBeNull();
});

test("the comparison uses the latest balance on the last day of last month", () => {
  expect(summary("latest-balance-of-day.csv").change).toEqual({
    cents: 60000,
    direction: "up",
  });
});

test("the comparison names the end of last month", () => {
  expect(summary("up-month.csv").previousMonthEnd).toBe("2026-02-28");
});
