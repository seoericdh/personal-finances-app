import { expect, test } from "./fixtures";
import { installGoogleSyncMock } from "./google-sync-helpers";
import { accountRow, importFixture, openAccounts } from "./helpers";

test("a correction imported during a sync stays on screen", async ({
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
  await importFixture(page, "valid-three-accounts.csv");
  await page
    .getByLabel(/google sheet url or spreadsheet id/i)
    .fill(
      "https://docs.google.com/spreadsheets/d/1TestSheetIdExample0001/edit",
    );
  await page.getByRole("button", { name: /connect sheet/i }).click();
  await page.getByRole("button", { name: /sync from google sheets/i }).click();

  const syncButton = page.getByRole("button", { name: /sync/i }).last();
  await expect(syncButton).toBeDisabled();
  await importFixture(page, "checking-corrected-during-sync.csv");
  await expect(syncButton).toBeDisabled();
  await expect(syncButton).toBeEnabled({ timeout: 10000 });

  await openAccounts(page);
  await expect(accountRow(page, "Test Checking")).toContainText("$900");
  await page.screenshot({ path: testInfo.outputPath("correction-kept.png") });
});
