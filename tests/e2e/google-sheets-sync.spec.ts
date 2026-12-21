import { expect, test } from "./fixtures";
import { installGoogleSyncMock } from "./google-sync-helpers";
import {
  accountRow,
  dollars,
  expectImportResult,
  importFixture,
  openAccounts,
} from "./helpers";

const SAMPLE_SHEET_ID = "1TestSheetIdExample0001";
const SAMPLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SAMPLE_SHEET_ID}/edit#gid=0`;

function isGoogleHost(url: string) {
  const host = new URL(url).hostname;
  return (
    host === "google.com" ||
    host.endsWith(".google.com") ||
    host === "googleapis.com" ||
    host.endsWith(".googleapis.com")
  );
}

test.describe("Connect a Google Sheet by URL or ID", () => {
  test("with no sheet connected, Sync is disabled and prompts to connect first", async ({
    page,
  }) => {
    const googleRequests: string[] = [];
    page.on("request", (request) => {
      if (isGoogleHost(request.url())) {
        googleRequests.push(request.url());
      }
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();

    await expect(
      page.getByRole("button", { name: /sync from google sheets/i }),
    ).toBeDisabled();
    await expect(page.getByRole("tabpanel")).toContainText(
      /connect a google sheet first/i,
    );
    expect(googleRequests).toEqual([]);
  });

  test("pasting a full Google Sheets URL extracts and saves the ID", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();

    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      SAMPLE_SHEET_ID,
    );
    await expect(
      page.getByRole("button", { name: /sync from google sheets/i }),
    ).toBeEnabled();
    await page.screenshot({ path: testInfo.outputPath("sheet-connected.png") });
  });

  test("pasting a spreadsheet ID directly connects the sheet", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();

    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_ID);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      SAMPLE_SHEET_ID,
    );
  });

  test("invalid URL or blank input shows an error and saves nothing", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();

    await page.getByRole("button", { name: /connect sheet/i }).click();
    await expect(page.getByRole("alert")).toContainText(
      /google sheets url or spreadsheet id/i,
    );
    await expect(page.getByTestId("connected-sheet-id")).toHaveCount(0);

    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill("https://example.com/not-a-sheet");
    await page.getByRole("button", { name: /connect sheet/i }).click();
    await expect(page.getByRole("alert")).toContainText(
      /google sheets url or spreadsheet id/i,
    );
    await expect(page.getByTestId("connected-sheet-id")).toHaveCount(0);
  });

  test("saved connection persists across page reloads", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();

    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();
    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      SAMPLE_SHEET_ID,
    );

    await page.reload();
    await page.getByRole("tab", { name: "Import" }).click();

    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      SAMPLE_SHEET_ID,
    );
  });

  test("disconnecting clears the sheet link while keeping saved balances", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");

    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();
    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      SAMPLE_SHEET_ID,
    );

    await page.getByRole("button", { name: /disconnect/i }).click();
    await expect(page.getByTestId("connected-sheet-id")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /sync from google sheets/i }),
    ).toBeDisabled();

    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
  });
});

test.describe("Sync balances from Google Sheets", () => {
  test("first sync prompts for read-only sign-in, imports 3 accounts, updates Overview and saves last-synced time", async ({
    page,
  }, testInfo) => {
    const mock = await installGoogleSyncMock(page, {
      auth: [{ kind: "token", accessToken: "fake-token-1", expiresIn: 3600 }],
      sheets: [{ kind: "fixture", fileName: "valid-three-accounts.json" }],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });
    await expect(page.getByTestId("last-synced")).toContainText(
      /March 20, 2026 at 12:00\s*PM/i,
    );
    await page.screenshot({ path: testInfo.outputPath("sync-success.png") });

    expect(await mock.getAuthRequests()).toEqual([
      {
        clientId: "test-client-id.apps.googleusercontent.com",
        scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
      },
    ]);
    expect(mock.getSheetsRequests()[0]?.url).toBe(
      `https://sheets.googleapis.com/v4/spreadsheets/${SAMPLE_SHEET_ID}/values/%27Balance%20History%27?valueRenderOption=FORMATTED_VALUE`,
    );

    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await expect(accountRow(page, "Test Checking")).toContainText(
      dollars(5000),
    );
    await expect(accountRow(page, "Test Card")).toContainText("$1,500 owed");
    await page.screenshot({ path: testInfo.outputPath("sync-accounts.png") });

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("net-worth-figure")).toContainText(
      dollars(23500),
    );
    await page.screenshot({ path: testInfo.outputPath("sync-overview.png") });

    await page.reload();
    await page.getByRole("tab", { name: "Import" }).click();
    await expect(page.getByTestId("last-synced")).toContainText(
      /March 20, 2026 at 12:00\s*PM/i,
    );
  });

  test("reusing a valid token in the same session skips prompting again and unchanged sheet adds nothing", async ({
    page,
  }) => {
    const mock = await installGoogleSyncMock(page, {
      auth: [{ kind: "token", accessToken: "fake-token-1", expiresIn: 3600 }],
      sheets: [
        { kind: "fixture", fileName: "valid-three-accounts.json" },
        { kind: "fixture", fileName: "valid-three-accounts.json" },
      ],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 0, updated: 0, unchanged: 3 });

    expect(await mock.getAuthRequests()).toHaveLength(1);
    expect(mock.getSheetsRequests()).toHaveLength(2);
  });

  test("reloading prompts for Google sign-in again while keeping saved balances intact", async ({
    page,
  }) => {
    const mock = await installGoogleSyncMock(page, {
      auth: [
        { kind: "token", accessToken: "fake-token-1", expiresIn: 3600 },
        { kind: "token", accessToken: "fake-token-2", expiresIn: 3600 },
      ],
      sheets: [
        { kind: "fixture", fileName: "valid-three-accounts.json" },
        { kind: "fixture", fileName: "valid-three-accounts.json" },
      ],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });

    await page.reload();
    await expect(page.getByTestId("net-worth-figure")).toContainText(
      dollars(23500),
    );

    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 0, updated: 0, unchanged: 3 });

    expect(await mock.getAuthRequests()).toHaveLength(1);
    expect(mock.getSheetsRequests()[1]?.authorization).toBe(
      "Bearer fake-token-2",
    );
  });

  test("fixing a blank Class in the sheet updates the account and Overview on next sync", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [
        { kind: "fixture", fileName: "blank-class.json" },
        { kind: "fixture", fileName: "blank-class-fixed.json" },
      ],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 1, updated: 0, unchanged: 0 });

    await openAccounts(page);
    await expect(accountRow(page, "Unclassified Account")).toContainText(
      /needs attention/i,
    );

    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 0, updated: 1, unchanged: 0 });

    await openAccounts(page);
    await expect(accountRow(page, "Unclassified Account")).not.toContainText(
      /needs attention/i,
    );
    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("net-worth-figure")).toContainText(
      dollars(800),
    );
    await expect(page.getByRole("tabpanel")).not.toContainText(/incomplete/i);
  });

  test("Google 401 forgets the cached token and prompts for sign-in on next click", async ({
    page,
  }) => {
    const mock = await installGoogleSyncMock(page, {
      auth: [
        { kind: "token", accessToken: "stale-token", expiresIn: 3600 },
        { kind: "token", accessToken: "fresh-token", expiresIn: 3600 },
      ],
      sheets: [
        { kind: "fixture", fileName: "valid-three-accounts.json" },
        {
          kind: "error",
          status: 401,
          body: { error: { message: "Invalid Credentials" } },
        },
        { kind: "fixture", fileName: "valid-three-accounts.json" },
      ],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expect(page.getByRole("alert")).toContainText(/sign in again/i);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 0, updated: 0, unchanged: 3 });

    expect(await mock.getAuthRequests()).toHaveLength(2);
    expect(mock.getSheetsRequests()[2]?.authorization).toBe(
      "Bearer fresh-token",
    );
  });

  test("syncing in progress disables the Sync button until finished", async ({
    page,
  }, testInfo) => {
    await installGoogleSyncMock(page, {
      sheets: [
        {
          kind: "fixture",
          fileName: "valid-three-accounts.json",
          delayMs: 500,
        },
      ],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    const syncingButton = page.getByRole("button", { name: /syncing/i });
    await expect(syncingButton).toBeDisabled();
    await page.screenshot({
      path: testInfo.outputPath("sync-in-progress.png"),
    });

    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });
    await expect(
      page.getByRole("button", { name: /sync from google sheets/i }),
    ).toBeEnabled();
  });

  test("opening every screen with saved synced data makes no Google requests until Sync is clicked", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [{ kind: "fixture", fileName: "valid-three-accounts.json" }],
    });

    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();
    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });

    const googleRequestsAfterReload: string[] = [];
    page.on("request", (request) => {
      if (isGoogleHost(request.url())) {
        googleRequestsAfterReload.push(request.url());
      }
    });

    await page.reload();
    await expect(page.getByTestId("net-worth-figure")).toContainText(
      dollars(23500),
    );
    await openAccounts(page);
    await expect(accountRow(page, "Test Checking")).toBeVisible();
    await page.getByRole("tab", { name: "Import" }).click();
    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      SAMPLE_SHEET_ID,
    );

    expect(googleRequestsAfterReload).toEqual([]);
  });

  test("manual CSV import continues working when a Google Sheet is connected", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();
    await page
      .getByLabel(/google sheet url or spreadsheet id/i)
      .fill(SAMPLE_SHEET_URL);
    await page.getByRole("button", { name: /connect sheet/i }).click();

    await importFixture(page, "valid-three-accounts.csv");
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
  });
});

test.describe("Handle sync failures cleanly without losing data", () => {
  async function seedExistingSync(
    page: import("@playwright/test").Page,
  ): Promise<void> {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");
    await page.evaluate((sheetId) => {
      window.localStorage.setItem(
        "personal-finances:google-sheets-sync",
        JSON.stringify({
          spreadsheetId: sheetId,
          lastSyncedAt: "2026-03-19T17:00:00.000Z",
        }),
      );
    }, SAMPLE_SHEET_ID);
    await page.reload();
    await page.getByRole("tab", { name: "Import" }).click();
    await expect(page.getByTestId("last-synced")).toContainText(
      /March 19, 2026/i,
    );
  }

  async function expectSavedDataPreserved(
    page: import("@playwright/test").Page,
  ): Promise<void> {
    await expect(page.getByTestId("last-synced")).toContainText(
      /March 19, 2026/i,
    );
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await expect(accountRow(page, "Test Checking")).toContainText(
      dollars(5000),
    );
  }

  test("user cancels Google sign-in", async ({ page }) => {
    await installGoogleSyncMock(page, {
      auth: [{ kind: "cancel" }],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(/cancelled/i);
    await expectSavedDataPreserved(page);
  });

  test("browser blocks the Google sign-in pop-up", async ({ page }) => {
    await installGoogleSyncMock(page, {
      auth: [{ kind: "popup-blocked" }],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(/blocked/i);
    await expect(page.getByRole("alert")).toContainText(/pop-?ups/i);
    await expectSavedDataPreserved(page);
  });

  test("HTTP 403 permission error keeps existing data unchanged", async ({
    page,
  }, testInfo) => {
    await installGoogleSyncMock(page, {
      sheets: [
        {
          kind: "error",
          status: 403,
          body: { error: { message: "The caller does not have permission" } },
        },
      ],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(/spreadsheet url/i);
    await page.screenshot({ path: testInfo.outputPath("sync-error-403.png") });
    await expectSavedDataPreserved(page);
  });

  test("HTTP 403 Sheets API disabled tells the user to enable the API", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [
        {
          kind: "error",
          status: 403,
          body: {
            error: {
              message: "Google Sheets API has not been used in project 123.",
              details: [{ reason: "SERVICE_DISABLED" }],
            },
          },
        },
      ],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(
      /enable the google sheets api/i,
    );
    await expectSavedDataPreserved(page);
  });

  test("HTTP 404 spreadsheet not found keeps existing data unchanged", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [{ kind: "error", status: 404 }],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(/spreadsheet url/i);
    await expectSavedDataPreserved(page);
  });

  test("missing Balance History tab names the tab and keeps existing data", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [
        {
          kind: "error",
          status: 400,
          body: {
            error: { message: "Unable to parse range: 'Balance History'" },
          },
        },
      ],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText("Balance History");
    await expectSavedDataPreserved(page);
  });

  test("network failure shows a connection error and keeps existing data", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [{ kind: "network-error" }],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(
      /could not reach google sheets/i,
    );
    await expectSavedDataPreserved(page);
  });

  test("missing required column rejects the sync all-or-nothing", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [{ kind: "fixture", fileName: "missing-balance-column.json" }],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText("Balance");
    await expectSavedDataPreserved(page);
  });

  test("invalid row rejects the sync all-or-nothing and saves nothing from it", async ({
    page,
  }) => {
    await installGoogleSyncMock(page, {
      sheets: [{ kind: "fixture", fileName: "invalid-balance-row.json" }],
    });
    await seedExistingSync(page);

    await page
      .getByRole("button", { name: /sync from google sheets/i })
      .click();

    await expect(page.getByRole("alert")).toContainText(/row 3/i);
    await expect(page.getByRole("alert")).toContainText(/balance/i);
    await expectSavedDataPreserved(page);
    await expect(accountRow(page, "Test Savings")).toHaveCount(0);
  });
});

test.describe("Missing Google Client ID setup @no-client-id", () => {
  test("explains how to configure the local Client ID while CSV import still works", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Import" }).click();

    await expect(page.getByTestId("sync-setup-notice")).toContainText(
      /VITE_GOOGLE_CLIENT_ID/,
    );
    await page.screenshot({
      path: testInfo.outputPath("missing-client-id.png"),
    });

    await importFixture(page, "valid-three-accounts.csv");
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
  });
});
