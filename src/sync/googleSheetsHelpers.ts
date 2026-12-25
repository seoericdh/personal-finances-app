import {
  parseBalanceRows,
  type ParseResult,
} from "../balances/parseBalanceFile";
import {
  parseTransactionRows,
  type TransactionParseResult,
} from "../transactions/parseTransactionFile";

export const BALANCE_HISTORY_TAB = "Balance History";

const GOOGLE_SHEETS_URL =
  /^https:\/\/docs\.google\.com\/(?:a\/[^/?#]+\/)?spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{10,})(?:\/|$|\?|#)/;
const BARE_SPREADSHEET_ID = /^[a-zA-Z0-9_-]{10,}$/;

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  const urlMatch = GOOGLE_SHEETS_URL.exec(trimmed);
  if (urlMatch) {
    return urlMatch[1] ?? null;
  }
  if (BARE_SPREADSHEET_ID.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function buildSheetValuesUrl(
  spreadsheetId: string,
  tabName = BALANCE_HISTORY_TAB,
): string {
  const escapedTab = tabName.replaceAll("'", "''");
  const encodedRange = encodeURIComponent(`'${escapedTab}'`).replaceAll(
    "'",
    "%27",
  );
  return `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}?valueRenderOption=FORMATTED_VALUE`;
}

export function sheetValuesToRecords(values: string[][]): {
  columns: string[];
  rows: Record<string, string>[];
} {
  if (values.length === 0) {
    return { columns: [], rows: [] };
  }
  const headerRow = values[0] ?? [];
  const columns = headerRow.map((cell) =>
    String(cell ?? "")
      .replace(/^\uFEFF/, "")
      .trim(),
  );
  const rows = values.slice(1).map((row) => {
    const record: Record<string, string> = {};
    for (let index = 0; index < columns.length; index += 1) {
      const column = columns[index] ?? "";
      record[column] = String(row[index] ?? "");
    }
    return record;
  });
  return { columns, rows };
}

export function parseSheetValues(values: string[][]): ParseResult {
  const { columns, rows } = sheetValuesToRecords(values);
  return parseBalanceRows(columns, rows);
}

type GoogleErrorBody = {
  error?: {
    message?: string;
    details?: Array<{ reason?: string }>;
  };
};

function readGoogleError(body: unknown): {
  message: string;
  reasons: string[];
} {
  if (!body || typeof body !== "object") {
    return { message: "", reasons: [] };
  }
  const error = (body as GoogleErrorBody).error;
  const message = typeof error?.message === "string" ? error.message : "";
  const reasons = Array.isArray(error?.details)
    ? error.details
        .map((detail) => detail?.reason)
        .filter((reason): reason is string => typeof reason === "string")
    : [];
  return { message, reasons };
}

export function classifySyncError(
  status: number,
  body?: unknown,
  tabName = BALANCE_HISTORY_TAB,
): string {
  if (status === 0) {
    return "Could not reach Google Sheets. Check your internet connection and try again.";
  }
  if (status === 401) {
    return "Your Google sign-in has expired. Click Sync to sign in again.";
  }

  const { message, reasons } = readGoogleError(body);
  if (status === 403) {
    const isApiDisabled =
      reasons.includes("SERVICE_DISABLED") ||
      /has not been used in project|it is disabled/i.test(message);
    if (isApiDisabled) {
      return "The Google Sheets API is not enabled for your Google Cloud project. Enable the Google Sheets API in Google Cloud Console and try again.";
    }
    return "Google denied access to this spreadsheet. Check the spreadsheet URL and confirm you signed into the Google account that owns or can view it.";
  }
  if (status === 404) {
    return "That spreadsheet could not be found. Check the spreadsheet URL and confirm you signed into the Google account that owns or can view it.";
  }
  if (status === 400 && /unable to parse range/i.test(message)) {
    return `The connected spreadsheet has no "${tabName}" tab.`;
  }
  return message || "Syncing from Google Sheets failed. Please try again.";
}

export const TRANSACTIONS_TAB = "Transactions";

export function parseTransactionSheetValues(
  values: string[][],
): TransactionParseResult {
  const { columns, rows } = sheetValuesToRecords(values);
  return parseTransactionRows(columns, rows);
}
