import type { Balance } from "../balances/types";
import type { Transaction } from "../transactions/types";
import {
  BALANCE_HISTORY_TAB,
  TRANSACTIONS_TAB,
  buildSheetValuesUrl,
  classifySyncError,
  parseSheetValues,
  parseTransactionSheetValues,
} from "./googleSheetsHelpers";

type Failure = { ok: false; error: string; unauthorized?: boolean };

export type FetchSheetResult = { ok: true; balances: Balance[] } | Failure;

export type FetchTransactionsResult =
  { ok: true; transactions: Transaction[] } | Failure;

type FetchValuesResult = { ok: true; values: string[][] } | Failure;

async function fetchValues(
  spreadsheetId: string,
  accessToken: string,
  tabName: string,
): Promise<FetchValuesResult> {
  const url = buildSheetValuesUrl(spreadsheetId, tabName);
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    return { ok: false, error: classifySyncError(0, undefined, tabName) };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    return {
      ok: false,
      error: classifySyncError(response.status, body, tabName),
      unauthorized: [401, 403, 404].includes(response.status),
    };
  }

  const rawValues =
    body && typeof body === "object" && "values" in body
      ? (body as { values?: unknown }).values
      : undefined;
  const values = Array.isArray(rawValues) ? (rawValues as string[][]) : [];
  return { ok: true, values };
}

export async function fetchBalanceHistory(
  spreadsheetId: string,
  accessToken: string,
  tabName = BALANCE_HISTORY_TAB,
): Promise<FetchSheetResult> {
  const fetched = await fetchValues(spreadsheetId, accessToken, tabName);
  if (!fetched.ok) {
    return fetched;
  }
  const parsed = parseSheetValues(fetched.values);
  if (!parsed.ok) {
    return parsed;
  }
  return { ok: true, balances: parsed.balances };
}

export async function fetchTransactions(
  spreadsheetId: string,
  accessToken: string,
  tabName = TRANSACTIONS_TAB,
): Promise<FetchTransactionsResult> {
  const fetched = await fetchValues(spreadsheetId, accessToken, tabName);
  if (!fetched.ok) {
    return fetched;
  }
  const parsed = parseTransactionSheetValues(fetched.values);
  if (!parsed.ok) {
    return parsed;
  }
  return { ok: true, transactions: parsed.transactions };
}
