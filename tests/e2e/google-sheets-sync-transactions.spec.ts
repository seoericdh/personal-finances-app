import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { installGoogleSyncMock } from "./google-sync-helpers";
import {
  accountRow,
  dollars,
  importFixture,
  importTransactionsFixture,
  openAccounts,
} from "./helpers";

const SAMPLE_SHEET_ID = "1TestSheetIdExample0001";
const SAMPLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SAMPLE_SHEET_ID}/edit#gid=0`;

async function connectSheet(page: Page) {
  await page.goto("/");
  await page.getByRole("tab", { name: "Import" }).click();
  await page
    .getByLabel(/google sheet url or spreadsheet id/i)
    .fill(SAMPLE_SHEET_URL);
  await page.getByRole("button", { name: /connect sheet/i }).click();
}

async function clickSync(page: Page) {
  await page.getByRole("button", { name: /sync from google sheets/i }).click();
}

async function expectCounts(
  page: Page,
  resultTestId: "balances-result" | "transactions-result",
  prefix: "import" | "transactions",
  counts: { added: number; updated: number; unchanged: number },
) {
  const result = page.getByTestId(resultTestId);
  await expect(result.getByTestId(`${prefix}-added`)).toHaveText(
    String(counts.added),
  );
  await expect(result.getByTestId(`${prefix}-updated`)).toHaveText(
    String(counts.updated),
  );
  await expect(result.getByTestId(`${prefix}-unchanged`)).toHaveText(
    String(counts.unchanged),
  );
}

async function createEvent(page: Page, name: string) {
  await page.getByRole("tab", { name: "Events" }).click();
  await page.getByRole("button", { name: "New event" }).click();
  await page.getByLabel("Event name").fill(name);
  await page.getByRole("button", { name: "Create event" }).click();
}

async function openEvent(page: Page, name: string) {
  await page.getByRole("tab", { name: "Events" }).click();
  await page
    .getByRole("list", { name: "Events" })
    .getByRole("listitem")
    .filter({ hasText: name })
    .getByRole("button")
    .click();
}

function pickerRows(page: Page) {
  return page
    .getByRole("table", { name: "Transactions to add" })
    .locator("tbody")
    .getByRole("row");
}

test.describe("Sync transactions from the Transactions tab", () => {
  test("a first sync reports balances and transactions separately, and the transactions can be tagged", async ({
    page,
  }, testInfo) => {
    const mock = await installGoogleSyncMock(page);
    await connectSheet(page);
    await clickSync(page);

    await expectCounts(page, "balances-result", "import", {
      added: 3,
      updated: 0,
      unchanged: 0,
    });
    await expectCounts(page, "transactions-result", "transactions", {
      added: 4,
      updated: 0,
      unchanged: 0,
    });
    await expect(page.getByTestId("balances-result")).toContainText("Balances");
    await expect(page.getByTestId("transactions-result")).toContainText(
      "Transactions",
    );
    await page.screenshot({
      path: testInfo.outputPath("sync-both-tabs.png"),
      fullPage: true,
    });

    expect(mock.getSheetsRequests()).toHaveLength(1);
    expect(mock.getTransactionRequests()).toHaveLength(1);
    expect(mock.getTransactionRequests()[0]?.url).toBe(
      `https://sheets.googleapis.com/v4/spreadsheets/${SAMPLE_SHEET_ID}/values/%27Transactions%27?valueRenderOption=FORMATTED_VALUE`,
    );
    expect(mock.getTransactionRequests()[0]?.authorization).toBe(
      "Bearer fake-token-1",
    );

    await createEvent(page, "Wedding");
    await openEvent(page, "Wedding");
    await page.getByRole("button", { name: "Add transactions" }).click();
    await expect(pickerRows(page)).toHaveCount(4);
  });

  test("syncing an unchanged sheet adds nothing and leaves event totals alone", async ({
    page,
  }) => {
    await installGoogleSyncMock(page);
    await connectSheet(page);
    await clickSync(page);
    await expectCounts(page, "transactions-result", "transactions", {
      added: 4,
      updated: 0,
      unchanged: 0,
    });

    await createEvent(page, "Wedding");
    await openEvent(page, "Wedding");
    await page.getByRole("button", { name: "Add transactions" }).click();
    await pickerRows(page)
      .filter({ hasText: "Sample Venue" })
      .getByRole("checkbox")
      .check();
    await pickerRows(page)
      .filter({ hasText: "Sample Grocery" })
      .getByRole("checkbox")
      .check();
    await page.getByRole("button", { name: /^Add selected/ }).click();
    await expect(page.getByTestId("event-total")).toHaveText("$564");

    await page.getByRole("tab", { name: "Import" }).click();
    await clickSync(page);
    await expectCounts(page, "balances-result", "import", {
      added: 0,
      updated: 0,
      unchanged: 3,
    });
    await expectCounts(page, "transactions-result", "transactions", {
      added: 0,
      updated: 0,
      unchanged: 4,
    });

    await openEvent(page, "Wedding");
    await expect(page.getByTestId("event-total")).toHaveText("$564");
  });
});

test.describe("A problem with the Transactions tab does not stop balances", () => {
  async function importExistingTransactions(page: Page) {
    await page.goto("/");
    await importTransactionsFixture(page, "transactions-valid.csv");
    await expect(page.getByTestId("transactions-result")).toBeVisible();
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();
  }

  async function expectBalancesSynced(page: Page) {
    await expect(page.getByTestId("balances-result")).toBeVisible();
    await expect(page.getByTestId("last-synced")).toContainText(
      /March 20, 2026/i,
    );
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await expect(accountRow(page, "Test Checking")).toContainText(
      dollars(5000),
    );
    await page.getByRole("tab", { name: "Import" }).click();
  }

  async function expectExistingTransactionsUnchanged(page: Page) {
    await importTransactionsFixture(page, "transactions-valid.csv");
    await expect(page.getByTestId("transactions-unchanged")).toHaveText("5");
    await expect(page.getByTestId("transactions-added")).toHaveText("0");
  }

  test("a missing Transactions tab names the tab, says transactions were not synced, and still saves balances", async ({
    page,
  }, testInfo) => {
    const mock = await installGoogleSyncMock(page, {
      transactions: [
        {
          kind: "error",
          status: 400,
          body: { error: { message: "Unable to parse range: 'Transactions'" } },
        },
      ],
    });
    await importExistingTransactions(page);
    await clickSync(page);

    const message = page.getByTestId("transactions-message");
    await expect(message).toContainText("Transactions");
    await expect(message).toContainText(/not synced/i);
    await expect(page.getByTestId("transactions-result")).toHaveCount(0);
    await page.screenshot({
      path: testInfo.outputPath("sync-missing-transactions-tab.png"),
      fullPage: true,
    });
    await expect(page.getByTestId("balances-result")).toBeVisible();
    expect(mock.getTransactionRequests()).toHaveLength(1);

    await expectBalancesSynced(page);
    await expectExistingTransactionsUnchanged(page);
  });

  test("an invalid Transactions row names the row, saves none of its transactions, and still saves balances", async ({
    page,
  }, testInfo) => {
    await installGoogleSyncMock(page, {
      transactions: [
        { kind: "fixture", fileName: "invalid-transactions-row.json" },
      ],
    });
    await importExistingTransactions(page);
    await clickSync(page);

    const message = page.getByTestId("transactions-message");
    await expect(message).toContainText(/row 3/i);
    await expect(message).toContainText("Amount");
    await expect(message).toContainText(/not synced/i);
    await page.screenshot({
      path: testInfo.outputPath("sync-invalid-transactions-row.png"),
      fullPage: true,
    });

    await expectBalancesSynced(page);
    await expectExistingTransactionsUnchanged(page);

    await createEvent(page, "Wedding");
    await openEvent(page, "Wedding");
    await page.getByRole("button", { name: "Add transactions" }).click();
    await expect(pickerRows(page)).toHaveCount(5);
    await expect(
      pickerRows(page).filter({ hasText: "Sample Partial Row" }),
    ).toHaveCount(0);
  });

  test("a Transactions tab with no Transaction ID column names the column", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      transactions: [
        { kind: "fixture", fileName: "missing-transaction-id-column.json" },
      ],
    });
    await importExistingTransactions(page);
    await clickSync(page);

    await expect(page.getByTestId("transactions-message")).toContainText(
      "Transaction ID",
    );
    await expect(page.getByTestId("balances-result")).toBeVisible();
  });

  test("a failed balances sync makes no request for the Transactions tab", async ({
    page,
  }) => {
    const mock = await installGoogleSyncMock(page, {
      sheets: [{ kind: "error", status: 404 }],
    });
    await connectSheet(page);
    await clickSync(page);

    await expect(page.getByRole("alert")).toContainText(/spreadsheet url/i);
    expect(mock.getTransactionRequests()).toHaveLength(0);
    await expect(page.getByTestId("transactions-result")).toHaveCount(0);
  });

  test("balances imported from a CSV still work with sync set up", async ({
    page,
  }) => {
    await installGoogleSyncMock(page);
    await connectSheet(page);
    await importFixture(page, "valid-three-accounts.csv");

    await expect(page.getByTestId("import-added")).toHaveText("3");
  });
});
