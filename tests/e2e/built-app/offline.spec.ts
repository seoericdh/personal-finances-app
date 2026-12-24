import { expect, test } from "../fixtures";
import { installGoogleSyncMock } from "../google-sync-helpers";
import { importFixture, openAccounts } from "../helpers";
import { cachedAddresses, connectSheet, waitForOfflineCopy } from "./support";

test("opens offline and shows saved data on every tab", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("./");
  await importFixture(page, "fifteen-months.csv");
  await waitForOfflineCopy(page);
  await page.screenshot({ path: testInfo.outputPath("online.png") });
  await page.close();

  await context.setOffline(true);
  const reopened = await context.newPage();
  await reopened.goto("./");

  await expect(reopened.getByTestId("net-worth-figure")).toBeVisible();
  await reopened.screenshot({ path: testInfo.outputPath("offline.png") });
  await expect((await openAccounts(reopened)).first()).toBeVisible();
  await reopened.getByRole("tab", { name: "Import" }).click();
  await expect(reopened.getByLabel("Choose CSV file")).toBeAttached();
  await reopened.getByRole("tab", { name: "Events" }).click();
  await expect(reopened.getByRole("tabpanel")).toContainText(/event/i);
});

test("syncing offline says Google could not be reached and keeps data", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("./");
  await importFixture(page, "fifteen-months.csv");
  await connectSheet(page);
  await waitForOfflineCopy(page);
  await page.getByRole("tab", { name: "Overview" }).click();
  const netWorth = await page.getByTestId("net-worth-figure").innerText();

  await context.setOffline(true);
  await page.getByRole("tab", { name: "Import" }).click();
  await page.getByRole("button", { name: /sync from google sheets/i }).click();

  await expect(page.getByText(/could not reach google sheets/i)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("offline-sync.png") });
  await page.getByRole("tab", { name: "Overview" }).click();
  await expect(page.getByTestId("net-worth-figure")).toHaveText(netWorth);
});

test("only the app's own files are kept, even after a sync", async ({
  page,
  baseURL,
}) => {
  await installGoogleSyncMock(page);
  await page.goto("./");
  await waitForOfflineCopy(page);
  await connectSheet(page);
  await page.getByRole("button", { name: /sync from google sheets/i }).click();
  await expect(page.getByTestId("import-added").first()).toHaveText("3");

  const addresses = await cachedAddresses(page);

  expect(addresses.length).toBeGreaterThan(3);
  expect(addresses.filter((url) => !url.startsWith(baseURL!))).toEqual([]);
});
