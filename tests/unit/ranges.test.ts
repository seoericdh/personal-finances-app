import { expect, test } from "vitest";
import { addDays, monthsBefore } from "../../src/balances/days";
import type { DayFigures } from "../../src/netWorth/history";
import { changeOverRange, visibleDays } from "../../src/netWorth/ranges";

function series(
  firstDay: string,
  lastDay: string,
  netWorthOn: (day: string) => number,
): DayFigures[] {
  const days: DayFigures[] = [];
  for (let day = firstDay; day <= lastDay; day = addDays(day, 1)) {
    const netWorthCents = netWorthOn(day);
    days.push({
      day,
      assetsCents: netWorthCents,
      liabilitiesCents: 0,
      netWorthCents,
    });
  }
  return days;
}

const fifteenMonths = series("2024-12-20", "2026-03-20", (day) => {
  if (day >= "2026-03-20") return 2350000;
  if (day >= "2026-02-20") return 2270000;
  if (day >= "2025-03-20") return 1700000;
  return 1000000;
});

test.each([
  ["2026-03-20", 1, "2026-02-20"],
  ["2026-03-20", 12, "2025-03-20"],
  ["2026-03-31", 1, "2026-02-28"],
  ["2028-03-31", 1, "2028-02-29"],
  ["2026-01-15", 3, "2025-10-15"],
])("%s minus %i months is %s", (day, months, expected) => {
  expect(monthsBefore(day, months)).toBe(expected);
});

test("a day can be moved forward", () => {
  expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  expect(addDays("2025-12-31", 1)).toBe("2026-01-01");
});

test("the default 12 months starts one year before today", () => {
  const days = visibleDays(fifteenMonths, "12 months");
  expect(days[0]?.day).toBe("2025-03-20");
  expect(days.at(-1)?.day).toBe("2026-03-20");
});

test("1 month shows each day from February 20 through March 20", () => {
  const days = visibleDays(fifteenMonths, "1 month");
  expect(days[0]?.day).toBe("2026-02-20");
  expect(days.at(-1)?.day).toBe("2026-03-20");
  expect(days).toHaveLength(29);
});

test("3 months starts three months before today", () => {
  expect(visibleDays(fifteenMonths, "3 months")[0]?.day).toBe("2025-12-20");
});

test("all time shows every day", () => {
  const days = visibleDays(fifteenMonths, "All time");
  expect(days[0]?.day).toBe("2024-12-20");
  expect(days).toHaveLength(fifteenMonths.length);
});

test("a history shorter than the range starts on its first day", () => {
  const short = series("2026-03-10", "2026-03-20", () => 100000);
  expect(visibleDays(short, "12 months")).toHaveLength(11);
  expect(visibleDays(short, "1 month")[0]?.day).toBe("2026-03-10");
});

test("the change over 12 months is measured from a year ago", () => {
  expect(changeOverRange(fifteenMonths, "12 months")).toEqual({
    change: { cents: 650000, direction: "up" },
    since: null,
  });
});

test("the change over 1 month is measured from a month ago", () => {
  expect(changeOverRange(fifteenMonths, "1 month")).toEqual({
    change: { cents: 80000, direction: "up" },
    since: null,
  });
});

test("a fall over the range is reported as down", () => {
  const falling = series("2025-12-01", "2026-03-20", (day) =>
    day < "2026-03-01" ? 500000 : 400000,
  );
  expect(changeOverRange(falling, "1 month")?.change).toEqual({
    cents: -100000,
    direction: "down",
  });
});

test("when the history is shorter than the range, the change is measured from its first day", () => {
  const fromOctober = series("2025-10-05", "2026-03-20", (day) =>
    day < "2026-03-01" ? 500000 : 600000,
  );
  expect(changeOverRange(fromOctober, "12 months")).toEqual({
    change: { cents: 100000, direction: "up" },
    since: "2025-10-05",
  });
});

test("all time is measured from the first day and names it", () => {
  expect(changeOverRange(fifteenMonths, "All time")).toEqual({
    change: { cents: 1350000, direction: "up" },
    since: "2024-12-20",
  });
});

test("there is no change to show for a single day of history", () => {
  const oneDay = series("2026-03-20", "2026-03-20", () => 100000);
  expect(changeOverRange(oneDay, "12 months")).toBeNull();
});

test("there is no change to show without history", () => {
  expect(changeOverRange([], "12 months")).toBeNull();
  expect(visibleDays([], "12 months")).toEqual([]);
});
