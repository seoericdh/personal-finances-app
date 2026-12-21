import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { mergeBalances } from "../../src/balances/mergeBalances";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";
import type { Balance } from "../../src/balances/types";
import { dailyHistory } from "../../src/netWorth/history";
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

function netWorthByDay(balances: Balance[]) {
  return Object.fromEntries(
    dailyHistory(balances, options).map((figures) => [
      figures.day,
      figures.netWorthCents,
    ]),
  );
}

test("there is no history before anything is imported", () => {
  expect(dailyHistory([], options)).toEqual([]);
});

test("days without a new balance keep the last known balance", () => {
  const history = netWorthByDay([
    balance("checking", "2026-03-10T17:00:00.000Z", 100000),
    balance("checking", "2026-03-13T17:00:00.000Z", 120000),
  ]);
  expect(history["2026-03-10"]).toBe(100000);
  expect(history["2026-03-11"]).toBe(100000);
  expect(history["2026-03-12"]).toBe(100000);
  expect(history["2026-03-13"]).toBe(120000);
  expect(history["2026-03-20"]).toBe(120000);
});

test("the history runs from the first day with a balance through today", () => {
  const days = dailyHistory(
    [balance("checking", "2026-03-10T17:00:00.000Z", 100000)],
    options,
  ).map((figures) => figures.day);
  expect(days[0]).toBe("2026-03-10");
  expect(days.at(-1)).toBe("2026-03-20");
  expect(days).toHaveLength(11);
});

test("days before the first balance are not shown as zero", () => {
  const days = dailyHistory(
    [balance("checking", "2026-03-10T17:00:00.000Z", 100000)],
    options,
  ).map((figures) => figures.day);
  expect(days).not.toContain("2026-03-09");
});

test("balances dated after today are not charted", () => {
  const history = dailyHistory(
    [
      balance("checking", "2026-03-10T17:00:00.000Z", 100000),
      balance("checking", "2026-03-25T17:00:00.000Z", 900000),
    ],
    options,
  );
  expect(history.at(-1)).toMatchObject({
    day: "2026-03-20",
    netWorthCents: 100000,
  });
});

test("each day has assets, liabilities and net worth", () => {
  const history = dailyHistory(
    [
      balance("checking", "2026-03-12T17:00:00.000Z", 2300000),
      balance(
        "card",
        "2026-03-12T17:00:00.000Z",
        150000,
        "Liability",
        "credit card",
      ),
    ],
    options,
  );
  expect(history[0]).toEqual({
    day: "2026-03-12",
    assetsCents: 2300000,
    liabilitiesCents: 150000,
    netWorthCents: 2150000,
  });
});

test("an account that starts later joins the totals from its first day", () => {
  const history = netWorthByDay([
    balance("checking", "2026-03-10T17:00:00.000Z", 100000),
    balance("savings", "2026-03-14T17:00:00.000Z", 50000, "Asset", "savings"),
  ]);
  expect(history["2026-03-13"]).toBe(100000);
  expect(history["2026-03-14"]).toBe(150000);
});

test("the latest balance of the day is used, even when it is not the highest", () => {
  const history = netWorthByDay([
    balance("checking", "2026-03-10T14:00:00.000Z", 90000),
    balance("checking", "2026-03-10T22:00:00.000Z", 40000),
  ]);
  expect(history["2026-03-10"]).toBe(40000);
});

test("a card paid off during the day counts at its latest balance", () => {
  const history = netWorthByDay([
    balance("checking", "2026-03-10T14:00:00.000Z", 500000),
    balance("checking", "2026-03-10T22:00:00.000Z", 350000),
    balance(
      "card",
      "2026-03-10T14:00:00.000Z",
      150000,
      "Liability",
      "credit card",
    ),
    balance("card", "2026-03-10T22:00:00.000Z", 0, "Liability", "credit card"),
  ]);
  expect(history["2026-03-10"]).toBe(350000);
});

test("an account that is neither an asset nor a liability is left out of every day", () => {
  const history = netWorthByDay([
    balance("checking", "2026-03-10T17:00:00.000Z", 100000),
    balance("mystery", "2026-03-10T17:00:00.000Z", 999900, ""),
  ]);
  expect(history["2026-03-10"]).toBe(100000);
});

test("a corrected past balance changes every day that depends on it", () => {
  const stored = fromFixture("corrected-before.csv");
  const merged = mergeBalances(stored, fromFixture("corrected-after.csv"));
  const history = netWorthByDay(merged.balances);
  expect(history["2026-03-10"]).toBe(90000);
  expect(history["2026-03-11"]).toBe(90000);
  expect(history["2026-03-12"]).toBe(120000);
});
