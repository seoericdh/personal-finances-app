import Papa from "papaparse";
import { parseAmount } from "../balances/money";
import { readDate } from "../balances/readDate";
import type { Transaction } from "./types";

const REQUIRED_COLUMNS = [
  "Date",
  "Description",
  "Category",
  "Amount",
  "Account",
  "Transaction ID",
] as const;

export type TransactionParseResult =
  { ok: true; transactions: Transaction[] } | { ok: false; error: string };

type RowResult =
  { ok: true; transaction: Transaction } | { ok: false; error: string };

function pad(value: number, length = 2) {
  return String(value).padStart(length, "0");
}

function readRow(values: Record<string, string>, rowNumber: number): RowResult {
  const read = (column: string) => (values[column] ?? "").trim();
  const fail = (message: string): RowResult => ({
    ok: false,
    error: `Row ${rowNumber}: ${message}`,
  });

  const id = read("Transaction ID");
  if (!id) {
    return fail("the Transaction ID is blank.");
  }

  const dateText = read("Date");
  const date = readDate(dateText);
  if (!date) {
    return fail(`the Date "${dateText}" is not a date like 12/31/2026.`);
  }

  const amountText = read("Amount");
  const amountCents = parseAmount(amountText);
  if (amountCents === null) {
    return fail(`the Amount "${amountText}" is not an amount like -$12.34.`);
  }

  return {
    ok: true,
    transaction: {
      id,
      date: `${pad(date.year, 4)}-${pad(date.month)}-${pad(date.day)}`,
      description: read("Description"),
      category: read("Category"),
      amountCents,
      account: read("Account"),
    },
  };
}

export function parseTransactionRows(
  columns: string[],
  rows: Record<string, string>[],
): TransactionParseResult {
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

  const transactions: Transaction[] = [];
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
    transactions.push(result.transaction);
  }

  if (transactions.length === 0) {
    return { ok: false, error: "The file has no transactions in it." };
  }
  return { ok: true, transactions };
}

export function parseTransactionFile(text: string): TransactionParseResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: false,
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
  });
  return parseTransactionRows(parsed.meta.fields ?? [], parsed.data);
}
