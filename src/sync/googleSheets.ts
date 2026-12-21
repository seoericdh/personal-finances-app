import type { Balance } from "../balances/types";
import {
  BALANCE_HISTORY_TAB,
  buildSheetValuesUrl,
  classifySyncError,
  parseSheetValues,
} from "./googleSheetsHelpers";

export type FetchSheetResult =
  | { ok: true; balances: Balance[] }
  | { ok: false; error: string; unauthorized?: boolean };

export async function fetchBalanceHistory(
  spreadsheetId: string,
  accessToken: string,
  tabName = BALANCE_HISTORY_TAB,
): Promise<FetchSheetResult> {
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
      unauthorized: response.status === 401,
    };
  }

  const rawValues =
    body && typeof body === "object" && "values" in body
      ? (body as { values?: unknown }).values
      : undefined;
  const values = Array.isArray(rawValues) ? (rawValues as string[][]) : [];
  const parsed = parseSheetValues(values);
  if (!parsed.ok) {
    return parsed;
  }
  return { ok: true, balances: parsed.balances };
}
