import { expect, test } from "vitest";
import { endOfPreviousMonth } from "../../src/balances/days";

test.each([
  ["2026-03-20", "2026-02-28"],
  ["2026-03-01", "2026-02-28"],
  ["2026-01-15", "2025-12-31"],
  ["2028-03-05", "2028-02-29"],
  ["2026-05-31", "2026-04-30"],
])("the end of the month before %s is %s", (day, expected) => {
  expect(endOfPreviousMonth(day)).toBe(expected);
});
