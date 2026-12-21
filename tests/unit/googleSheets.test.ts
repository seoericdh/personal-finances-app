import { expect, test } from "vitest";
import {
  BALANCE_HISTORY_TAB,
  buildSheetValuesUrl,
  classifySyncError,
  extractSpreadsheetId,
  parseSheetValues,
  parseTransactionSheetValues,
  sheetValuesToRecords,
  TRANSACTIONS_TAB,
} from "../../src/sync/googleSheetsHelpers";

test.each([
  [
    "https://docs.google.com/spreadsheets/d/1TestSheetIdExample0001/edit#gid=0",
    "1TestSheetIdExample0001",
  ],
  [
    "https://docs.google.com/spreadsheets/d/1AbC-dEf_1234567890/edit?usp=sharing",
    "1AbC-dEf_1234567890",
  ],
  [
    "  https://docs.google.com/spreadsheets/d/1TestSheetIdExample0001/  ",
    "1TestSheetIdExample0001",
  ],
  ["1TestSheetIdExample0001", "1TestSheetIdExample0001"],
  ["  1AbC-dEf_1234567890  ", "1AbC-dEf_1234567890"],
])("extracts spreadsheet ID from %j", (input, expected) => {
  expect(extractSpreadsheetId(input)).toBe(expected);
});

test.each([
  "",
  "   ",
  "https://example.com/spreadsheets/d/1TestSheetIdExample0001/edit",
  "https://docs.google.com/document/d/1TestSheetIdExample0001/edit",
  "not a url or id",
  "short",
])("rejects invalid spreadsheet input %j", (input) => {
  expect(extractSpreadsheetId(input)).toBeNull();
});

test("builds the exact Sheets API request URL with quoted and encoded tab name", () => {
  expect(
    buildSheetValuesUrl("1TestSheetIdExample0001", BALANCE_HISTORY_TAB),
  ).toBe(
    "https://sheets.googleapis.com/v4/spreadsheets/1TestSheetIdExample0001/values/%27Balance%20History%27?valueRenderOption=FORMATTED_VALUE",
  );
});

test("converts 2D values into records, keeping extra/unnamed columns and padding short rows", () => {
  const values = [
    [
      "",
      "Date",
      "Time",
      "Account",
      "Institution",
      "Account ID",
      "Balance",
      "Type",
      "Class",
      "Source",
    ],
    [
      "",
      "3/18/26",
      "5:00 PM",
      "Test Checking",
      "Sample Bank",
      "acct-checking",
      "$5,000.00",
      "checking",
      "Asset",
      "Test",
    ],
    [],
    [
      "",
      "3/18/26",
      "5:00 PM",
      "Unclassified Account",
      "Sample Bank",
      "acct-unclassified",
      "$800.00",
      "checking",
    ],
  ];

  const { columns, rows } = sheetValuesToRecords(values);
  expect(columns).toContain("Balance");
  expect(rows).toHaveLength(3);
  expect(rows[0]).toMatchObject({
    Account: "Test Checking",
    Balance: "$5,000.00",
    Class: "Asset",
  });
  expect(rows[2]).toMatchObject({
    Account: "Unclassified Account",
    Class: "",
    Source: "",
  });
});

test("parses sheet values through the shared balance rules and reports spreadsheet row numbers", () => {
  const valid = parseSheetValues([
    [
      "",
      "Date",
      "Time",
      "Account",
      "Institution",
      "Account ID",
      "Balance",
      "Type",
      "Class",
    ],
    [
      "",
      "3/18/26",
      "5:00 PM",
      "Test Checking",
      "Sample Bank",
      "acct-checking",
      "$5,000.00",
      "checking",
      "Asset",
    ],
    [],
    [
      "",
      "3/18/26",
      "5:00 PM",
      "Unclassified Account",
      "Sample Bank",
      "acct-unclassified",
      "$800.00",
      "checking",
    ],
  ]);

  expect(valid.ok).toBe(true);
  if (valid.ok) {
    expect(valid.balances).toHaveLength(2);
    expect(valid.balances[1]?.accountClass).toBe("");
  }

  const invalid = parseSheetValues([
    [
      "Date",
      "Time",
      "Account",
      "Institution",
      "Account ID",
      "Balance",
      "Type",
      "Class",
    ],
    [
      "3/18/26",
      "5:00 PM",
      "Test Savings",
      "Sample Bank",
      "acct-savings",
      "$2,000.00",
      "savings",
      "Asset",
    ],
    [
      "3/18/26",
      "5:00 PM",
      "Bad Row",
      "Sample Bank",
      "acct-bad",
      "not a number",
      "savings",
      "Asset",
    ],
  ]);

  expect(invalid.ok).toBe(false);
  if (!invalid.ok) {
    expect(invalid.error).toMatch(/row 3/i);
    expect(invalid.error).toContain("Balance");
  }
});

test("maps HTTP 401 to a sign-in again message", () => {
  expect(classifySyncError(401)).toMatch(/sign in again/i);
});

test("maps HTTP 403 permission error and 404 not-found to URL and account guidance", () => {
  expect(
    classifySyncError(403, {
      error: { message: "The caller does not have permission" },
    }),
  ).toMatch(/spreadsheet URL/i);
  expect(classifySyncError(404)).toMatch(/spreadsheet URL/i);
});

test("maps HTTP 403 SERVICE_DISABLED to an enable Google Sheets API message", () => {
  const message = classifySyncError(403, {
    error: {
      message:
        "Google Sheets API has not been used in project 123 before or it is disabled.",
      details: [{ reason: "SERVICE_DISABLED" }],
    },
  });
  expect(message).toMatch(/enable the Google Sheets API/i);
  expect(message).not.toMatch(/spreadsheet URL/i);
});

test("maps HTTP 400 unable to parse range to a missing Balance History tab message", () => {
  const message = classifySyncError(400, {
    error: { message: "Unable to parse range: 'Balance History'" },
  });
  expect(message).toContain("Balance History");
});

test("maps network failure to a plain connection error", () => {
  expect(classifySyncError(0)).toMatch(/could not reach Google Sheets/i);
});

const TRANSACTION_HEADER = [
  "",
  "Date",
  "Description",
  "Category",
  "Amount",
  "Account",
  "Transaction ID",
];

test("builds the Sheets API request URL for the Transactions tab", () => {
  expect(TRANSACTIONS_TAB).toBe("Transactions");
  expect(buildSheetValuesUrl("1TestSheetIdExample0001", TRANSACTIONS_TAB)).toBe(
    "https://sheets.googleapis.com/v4/spreadsheets/1TestSheetIdExample0001/values/%27Transactions%27?valueRenderOption=FORMATTED_VALUE",
  );
});

test("parses sheet values through the shared transaction rules", () => {
  const result = parseTransactionSheetValues([
    TRANSACTION_HEADER,
    ["", "3/1/2026", "Sample Venue", "", "-$500.00", "Test Checking", "txn-1"],
    [],
    ["", "3/8/2026", "Sample Florist", "", "$20.00", "Test Card", "txn-2"],
  ]);

  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.transactions.map((item) => item.amountCents)).toEqual([
      -50000, 2000,
    ]);
  }
});

test("names the bad row and column when a transaction row is invalid", () => {
  const result = parseTransactionSheetValues([
    TRANSACTION_HEADER,
    ["", "3/1/2026", "Sample Venue", "", "-$500.00", "Test Checking", "txn-1"],
    ["", "3/2/2026", "Sample Florist", "", "oops", "Test Card", "txn-2"],
  ]);

  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error).toMatch(/row 3/i);
    expect(result.error).toContain("Amount");
  }
});

test("names the missing column when the Transactions tab has no Transaction ID", () => {
  const result = parseTransactionSheetValues([
    ["Date", "Description", "Category", "Amount", "Account"],
    ["3/1/2026", "Sample Venue", "", "-$500.00", "Test Checking"],
  ]);

  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error).toContain("Transaction ID");
  }
});

test("an empty Transactions tab is an error that says so", () => {
  const result = parseTransactionSheetValues([]);

  expect(result.ok).toBe(false);
});
