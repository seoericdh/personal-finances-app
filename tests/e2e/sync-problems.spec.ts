import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { installGoogleSyncMock } from "./google-sync-helpers";
import { importFixture, importTransactionsFixture } from "./helpers";

const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1TestSheetIdExample0001/edit";

async function connectSheet(page: Page, url = SHEET_URL) {
  await page.goto("/");
  await page.getByRole("tab", { name: "Import" }).click();
  await page.getByLabel(/google sheet url or spreadsheet id/i).fill(url);
  await page.getByRole("button", { name: /connect sheet/i }).click();
}

function syncButton(page: Page) {
  return page.getByRole("button", { name: /^(sync from google|syncing)/i });
}

test("after access is denied, the next sync signs in again", async ({
  page,
}, testInfo) => {
  const mock = await installGoogleSyncMock(page, {
    sheets: [
      { kind: "error", status: 403 },
      { kind: "fixture", fileName: "valid-three-accounts.json" },
    ],
  });
  await connectSheet(page);
  await syncButton(page).click();
  await expect(page.getByRole("alert")).toContainText(/denied access/);

  await syncButton(page).click();

  await expect(page.getByTestId("balances-result")).toBeVisible();
  expect(await mock.getAuthRequests()).toHaveLength(2);
  await page.getByTestId("balances-result").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("signed-in-again.png") });
});

test("a sign-in without the sheets permission says so", async ({
  page,
}, testInfo) => {
  const mock = await installGoogleSyncMock(page, {
    auth: [{ kind: "token", accessToken: "no-sheets", scope: "openid" }],
  });
  await connectSheet(page);
  await syncButton(page).click();

  await expect(page.getByRole("alert")).toContainText(/permission/);
  expect(mock.getSheetsRequests()).toHaveLength(0);
  await page.screenshot({ path: testInfo.outputPath("no-permission.png") });
});

test("a link for a second Google account connects", async ({
  page,
}, testInfo) => {
  await connectSheet(
    page,
    "https://docs.google.com/spreadsheets/u/1/d/1TestSheetIdExample0001/edit",
  );

  await expect(page.getByTestId("connected-sheet-id")).toHaveText(
    "1TestSheetIdExample0001",
  );
  await page.screenshot({ path: testInfo.outputPath("second-account.png") });
});

test("the sync result is still there after visiting another tab", async ({
  page,
}, testInfo) => {
  await installGoogleSyncMock(page, {
    sheets: [{ kind: "error", status: 500, delayMs: 1500 }],
  });
  await connectSheet(page);
  await syncButton(page).click();
  await expect(syncButton(page)).toBeDisabled();
  await page.getByRole("tab", { name: "Overview" }).click();
  await page.waitForTimeout(2500);
  await page.getByRole("tab", { name: "Import" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("alert").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("result-kept.png") });
});

test("balances uploaded during a sync are not counted as added again", async ({
  page,
}, testInfo) => {
  await installGoogleSyncMock(page, {
    sheets: [
      {
        kind: "fixture",
        fileName: "valid-three-accounts.json",
        delayMs: 2000,
      },
    ],
  });
  await connectSheet(page);
  await syncButton(page).click();
  await expect(syncButton(page)).toBeDisabled();
  await importFixture(page, "valid-three-accounts.csv");
  await expect(syncButton(page)).toBeDisabled();
  await expect(syncButton(page)).toBeEnabled({ timeout: 10000 });

  const result = page.getByTestId("balances-result");
  await expect(result.getByTestId("import-added")).toHaveText("0");
  await expect(result.getByTestId("import-unchanged")).toHaveText("3");
  await result.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("counts.png") });
});

test("after the transactions tab is denied, the next sync signs in again", async ({
  page,
}, testInfo) => {
  const mock = await installGoogleSyncMock(page, {
    transactions: [
      { kind: "error", status: 403 },
      { kind: "fixture", fileName: "valid-transactions.json" },
    ],
  });
  await connectSheet(page);
  await syncButton(page).click();
  await expect(page.getByTestId("transactions-message")).toContainText(
    /denied access/,
  );

  await syncButton(page).click();

  await expect(page.getByTestId("transactions-result")).toBeVisible();
  expect(await mock.getAuthRequests()).toHaveLength(2);
  await page.getByTestId("transactions-result").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("transactions-signed-in-again.png"),
  });
});

test("a transaction corrected during a sync is kept", async ({
  page,
}, testInfo) => {
  await installGoogleSyncMock(page, {
    sheets: [
      {
        kind: "fixture",
        fileName: "valid-three-accounts.json",
        delayMs: 2000,
      },
    ],
  });
  await page.goto("/");
  await importTransactionsFixture(page, "transactions-valid.csv");
  await expect(page.getByTestId("transactions-result")).toBeVisible();
  await connectSheet(page);
  await syncButton(page).click();
  await expect(syncButton(page)).toBeDisabled();
  await importTransactionsFixture(page, "transactions-corrected.csv");
  await expect(syncButton(page)).toBeDisabled();
  await expect(syncButton(page)).toBeEnabled({ timeout: 10000 });

  await page.reload();
  await importTransactionsFixture(page, "transactions-corrected.csv");

  await expect(page.getByTestId("transactions-updated")).toHaveText("0");
  await page.getByTestId("transactions-result").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("transaction-correction-kept.png"),
  });
});

test("a file rejected during a sync is still reported afterwards", async ({
  page,
}, testInfo) => {
  await installGoogleSyncMock(page, {
    sheets: [
      {
        kind: "fixture",
        fileName: "valid-three-accounts.json",
        delayMs: 2000,
      },
    ],
  });
  await connectSheet(page);
  await syncButton(page).click();
  await expect(syncButton(page)).toBeDisabled();
  await importFixture(page, "missing-balance-column.csv");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(syncButton(page)).toBeEnabled({ timeout: 10000 });

  await expect(page.getByTestId("balances-result")).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(/was not imported/);
  await page.getByRole("alert").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("file-error-kept.png") });
});
