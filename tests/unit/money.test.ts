import { expect, test } from "vitest";
import { formatMoney, parseAmount } from "../../src/balances/money";

test.each([
  ["$1,234.56", 123456],
  ["-$50.00", -5000],
  ["($50.00)", -5000],
  ["$0.00", 0],
  ["$9.99", 999],
  ["  $5,000.00 ", 500000],
  ["1234.5", 123450],
])("reads %j as %i cents", (text, cents) => {
  expect(parseAmount(text)).toBe(cents);
});

test.each(["", "abc", "$", "1.2.3", "$1,23.00", "not a number"])(
  "rejects %j",
  (text) => {
    expect(parseAmount(text)).toBeNull();
  },
);

test.each([
  [123456, "$1,235"],
  [123449, "$1,234"],
  [-5000, "-$50"],
  [0, "$0"],
  [500000, "$5,000"],
  [50, "$1"],
  [49, "$0"],
  [-40, "$0"],
])("shows %i cents as whole dollars, %s", (cents, text) => {
  expect(formatMoney(cents)).toBe(text);
});

test.each(["(-$50.00)", "(-75)"])(
  "rejects %j, which is marked negative twice",
  (text) => {
    expect(parseAmount(text)).toBeNull();
  },
);
