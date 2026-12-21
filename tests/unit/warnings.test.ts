import { expect, test } from "vitest";
import { describeWarnings } from "../../src/netWorth/warnings";

test("there is nothing to warn about when everything is current and classified", () => {
  expect(describeWarnings({ outOfDateCount: 0, leftOutCount: 0 })).toEqual([]);
});

test("one out-of-date balance is named in the singular", () => {
  expect(describeWarnings({ outOfDateCount: 1, leftOutCount: 0 })).toEqual([
    "1 balance is out of date",
  ]);
});

test("several out-of-date balances are named in the plural", () => {
  expect(describeWarnings({ outOfDateCount: 2, leftOutCount: 0 })).toEqual([
    "2 balances are out of date",
  ]);
});

test("a left-out account says the total is incomplete", () => {
  const [warning, ...others] = describeWarnings({
    outOfDateCount: 0,
    leftOutCount: 1,
  });
  expect(others).toEqual([]);
  expect(warning).toMatch(/^1 account is left out/);
  expect(warning).toMatch(/total is incomplete/);
});

test("several left-out accounts are named in the plural", () => {
  const [warning] = describeWarnings({ outOfDateCount: 0, leftOutCount: 3 });
  expect(warning).toMatch(/^3 accounts are left out/);
});

test("both warnings are shown, with the incomplete total first", () => {
  const warnings = describeWarnings({ outOfDateCount: 1, leftOutCount: 1 });
  expect(warnings).toHaveLength(2);
  expect(warnings[0]).toMatch(/incomplete/);
  expect(warnings[1]).toBe("1 balance is out of date");
});
