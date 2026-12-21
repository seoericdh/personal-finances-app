import { monthsBefore } from "../balances/days";
import { changeOf, type Change } from "./netWorth";
import type { DayFigures } from "./history";

export const RANGE_NAMES = [
  "1 month",
  "3 months",
  "12 months",
  "All time",
] as const;

export type RangeName = (typeof RANGE_NAMES)[number];

export const DEFAULT_RANGE: RangeName = "12 months";

const MONTHS_IN_RANGE: Record<RangeName, number | null> = {
  "1 month": 1,
  "3 months": 3,
  "12 months": 12,
  "All time": null,
};

export type RangeChange = {
  change: Change;
  since: string | null;
};

function rangeStartDay(
  history: { day: string }[],
  range: RangeName,
): string | null {
  const months = MONTHS_IN_RANGE[range];
  const last = history.at(-1);
  if (months === null || !last) {
    return null;
  }
  return monthsBefore(last.day, months);
}

export function visibleDays<Day extends { day: string }>(
  history: Day[],
  range: RangeName,
): Day[] {
  const start = rangeStartDay(history, range);
  return start === null ? history : history.filter(({ day }) => day >= start);
}

export function changeOverRange(
  history: DayFigures[],
  range: RangeName,
): RangeChange | null {
  const visible = visibleDays(history, range);
  const first = visible[0];
  const last = visible.at(-1);
  if (!first || !last || first === last) {
    return null;
  }
  const start = rangeStartDay(history, range);
  const startsAtRangeStart = start !== null && first.day === start;
  return {
    change: changeOf(last.netWorthCents - first.netWorthCents),
    since: startsAtRangeStart ? null : first.day,
  };
}
