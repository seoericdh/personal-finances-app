import Papa from "papaparse";
import { parseAmount } from "./money";
import type { Balance, BalanceMoment } from "./types";

const REQUIRED_COLUMNS = [
  "Date",
  "Time",
  "Account",
  "Institution",
  "Account ID",
  "Balance",
  "Type",
  "Class",
] as const;

export type ParseResult =
  { ok: true; balances: Balance[] } | { ok: false; error: string };

type RowResult = { ok: true; balance: Balance } | { ok: false; error: string };

const DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/;
const TIME_PATTERN = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i;

function readDate(
  text: string,
): { year: number; month: number; day: number } | null {
  const match = DATE_PATTERN.exec(text);
  if (!match) {
    return null;
  }
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year =
    match[3]!.length === 2 ? 2000 + Number(match[3]) : Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day;
  return isRealDate ? { year, month, day } : null;
}

function readTime(text: string): { hour: number; minute: number } | null {
  const match = TIME_PATTERN.exec(text);
  if (!match) {
    return null;
  }
  const hourOnClock = Number(match[1]);
  const minute = Number(match[2]);
  if (hourOnClock < 1 || hourOnClock > 12 || minute > 59) {
    return null;
  }
  const isPm = match[3]!.toUpperCase() === "PM";
  const hour = (hourOnClock % 12) + (isPm ? 12 : 0);
  return { hour, minute };
}

function pad(value: number, length = 2) {
  return String(value).padStart(length, "0");
}

function readRow(values: Record<string, string>, rowNumber: number): RowResult {
  const read = (column: string) => (values[column] ?? "").trim();
  const fail = (message: string): RowResult => ({
    ok: false,
    error: `Row ${rowNumber}: ${message}`,
  });

  const accountId = read("Account ID");
  if (!accountId) {
    return fail("the Account ID is blank.");
  }

  const dateText = read("Date");
  const date = readDate(dateText);
  if (!date) {
    return fail(`the Date "${dateText}" is not a date like 12/31/26.`);
  }

  const timeText = read("Time");
  const time = timeText ? readTime(timeText) : null;
  if (timeText && !time) {
    return fail(`the Time "${timeText}" is not a time like 3:00 PM.`);
  }

  const balanceText = read("Balance");
  const amountCents = parseAmount(balanceText);
  if (amountCents === null) {
    return fail(
      `the Balance "${balanceText}" is not an amount like $1,234.56.`,
    );
  }

  const dateIso = `${pad(date.year, 4)}-${pad(date.month)}-${pad(date.day)}`;
  const moment: BalanceMoment = time
    ? {
        kind: "instant",
        utc: new Date(
          Date.UTC(date.year, date.month - 1, date.day, time.hour, time.minute),
        ).toISOString(),
      }
    : { kind: "date", date: dateIso };
  const momentKey =
    moment.kind === "instant" ? moment.utc : `date:${moment.date}`;

  return {
    ok: true,
    balance: {
      key: `${accountId}|${momentKey}`,
      accountId,
      accountName: read("Account"),
      institution: read("Institution"),
      type: read("Type"),
      accountClass: read("Class"),
      moment,
      amountCents,
    },
  };
}

export function parseBalanceRows(
  columns: string[],
  rows: Record<string, string>[],
): ParseResult {
  const missing = REQUIRED_COLUMNS.filter(
    (column) => !columns.includes(column),
  );
  if (missing.length > 0) {
    const noun = missing.length === 1 ? "column" : "columns";
    return {
      ok: false,
      error: `The file is missing the ${missing.join(", ")} ${noun}.`,
    };
  }

  const balances: Balance[] = [];
  for (const [index, values] of rows.entries()) {
    const isBlankLine = Object.values(values).every(
      (value) => (value ?? "").trim() === "",
    );
    if (isBlankLine) {
      continue;
    }
    const result = readRow(values, index + 2);
    if (!result.ok) {
      return result;
    }
    balances.push(result.balance);
  }

  if (balances.length === 0) {
    return { ok: false, error: "The file has no balances in it." };
  }
  return { ok: true, balances };
}

export function parseBalanceFile(text: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: false,
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
  });

  return parseBalanceRows(parsed.meta.fields ?? [], parsed.data);
}
