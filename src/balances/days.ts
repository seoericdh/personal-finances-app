import type { BalanceMoment } from "./types";

export type LocalMoment = {
  day: string;
  minuteOfDay: number;
};

const MILLISECONDS_PER_DAY = 86_400_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

export function localMomentOf(date: Date, timeZone: string): LocalMoment {
  const parts = Object.fromEntries(
    formatterFor(timeZone)
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    minuteOfDay: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function localDay(date: Date, timeZone: string): string {
  return localMomentOf(date, timeZone).day;
}

export function localMoment(
  moment: BalanceMoment,
  timeZone: string,
): LocalMoment {
  if (moment.kind === "date") {
    return { day: moment.date, minuteOfDay: 0 };
  }
  return localMomentOf(new Date(moment.utc), timeZone);
}

export function daysBetween(earlierDay: string, laterDay: string): number {
  const earlier = Date.parse(`${earlierDay}T00:00:00Z`);
  const later = Date.parse(`${laterDay}T00:00:00Z`);
  return Math.round((later - earlier) / MILLISECONDS_PER_DAY);
}

export function endOfPreviousMonth(day: string): string {
  const [year, month] = day.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year as number, (month as number) - 1, 0));
  return lastDay.toISOString().slice(0, 10);
}
