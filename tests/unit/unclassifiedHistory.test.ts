import { expect, test } from "vitest";
import type { Balance } from "../../src/balances/types";
import { dailyHistory } from "../../src/netWorth/history";
import { summarizeNetWorth } from "../../src/netWorth/netWorth";
import { changeOverRange } from "../../src/netWorth/ranges";
import { FIXED_NOW, FIXED_TIME_ZONE } from "../support/fixed-time";

const options = { today: FIXED_NOW, timeZone: FIXED_TIME_ZONE };

function balance(
  accountId: string,
  date: string,
  amountCents: number,
  accountClass: string,
): Balance {
  return {
    key: `${accountId}|${date}`,
    accountId,
    accountName: accountId,
    institution: "Sample Bank",
    type: "checking",
    accountClass,
    moment: { kind: "date", date },
    amountCents,
  };
}

const balances = [
  balance("old", "2026-01-15", 4000000, ""),
  balance("checking", "2026-03-01", 1000000, "Asset"),
  balance("checking", "2026-03-20", 1050000, "Asset"),
];

test("an unclassified account is not earlier history to compare with", () => {
  expect(summarizeNetWorth(balances, options).change).toBeNull();
});

test("the chart starts with the first balance that counts", () => {
  const history = dailyHistory(balances, options);
  expect(history[0]).toMatchObject({
    day: "2026-03-01",
    netWorthCents: 1000000,
  });
  expect(changeOverRange(history, "1 month")?.change.cents).toBe(50000);
});

test("there is no history when no balance counts", () => {
  expect(dailyHistory([balances[0]!], options)).toEqual([]);
});
