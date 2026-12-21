import { expect, test } from "vitest";
import {
  formatAccountBalance,
  formatDay,
  formatMonthName,
} from "../../src/balances/format";

test("money owed on a credit card is shown as owed, without a minus sign", () => {
  expect(
    formatAccountBalance({ kind: "credit-card", balanceCents: 150000 }),
  ).toBe("$1,500 owed");
});

test("an overpaid credit card is shown as a credit, without a minus sign", () => {
  expect(
    formatAccountBalance({ kind: "credit-card", balanceCents: -5000 }),
  ).toBe("$50 credit");
});

test("a credit card with exactly nothing owed shows no balance", () => {
  expect(formatAccountBalance({ kind: "credit-card", balanceCents: 0 })).toBe(
    "No balance",
  );
});

test("a credit card with under a dollar owed still shows what is owed", () => {
  expect(formatAccountBalance({ kind: "credit-card", balanceCents: 40 })).toBe(
    "$0 owed",
  );
});

test("other accounts show their balance in whole dollars", () => {
  expect(formatAccountBalance({ kind: "other", balanceCents: 500000 })).toBe(
    "$5,000",
  );
  expect(formatAccountBalance({ kind: "other", balanceCents: -20000 })).toBe(
    "-$200",
  );
  expect(formatAccountBalance({ kind: "other", balanceCents: 0 })).toBe("$0");
});

test("a day is shown with its month, day and year", () => {
  expect(formatDay("2026-03-18")).toBe("Mar 18, 2026");
});

test("a month is named in full", () => {
  expect(formatMonthName("2026-02-28")).toBe("February");
  expect(formatMonthName("2025-12-31")).toBe("December");
});
