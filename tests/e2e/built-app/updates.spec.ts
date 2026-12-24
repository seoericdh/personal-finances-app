import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures";
import { importFixture } from "../helpers";
import { waitForOfflineCopy } from "./support";
import { downloadNewVersion, serveFirstVersion } from "./two-versions";

let versions: Awaited<ReturnType<typeof serveFirstVersion>>;

test.beforeEach(async () => {
  versions = await serveFirstVersion(5180 + test.info().parallelIndex);
});

test.afterEach(async () => {
  await versions.stop();
});

function firstVersionMessage(page: Page) {
  return page.getByText(/VITE_GOOGLE_CLIENT_ID/);
}

async function openFirstVersionWithData(page: Page) {
  await page.goto(versions.address);
  await importFixture(page, "fifteen-months.csv");
  await waitForOfflineCopy(page);
  await page.getByRole("tab", { name: "Import" }).click();
  await expect(firstVersionMessage(page)).toBeVisible();
}

test("a new version does not reload the open window", async ({ page }) => {
  await openFirstVersionWithData(page);
  let reloads = 0;
  page.on("framenavigated", () => reloads++);

  await versions.publishSecondVersion();
  await downloadNewVersion(page);
  await page.waitForTimeout(1500);

  expect(reloads).toBe(0);
  await expect(firstVersionMessage(page)).toBeVisible();
});

test("the new version runs after reopening, with the saved data", async ({
  page,
  context,
}, testInfo) => {
  await openFirstVersionWithData(page);
  await page.getByRole("tab", { name: "Overview" }).click();
  const netWorth = await page.getByTestId("net-worth-figure").innerText();
  await versions.publishSecondVersion();
  await downloadNewVersion(page);
  await page.close();

  await expect(async () => {
    const reopened = await context.newPage();
    try {
      await reopened.goto(versions.address);
      await reopened.getByRole("tab", { name: "Import" }).click();
      await expect(firstVersionMessage(reopened)).toHaveCount(0, {
        timeout: 1000,
      });
      await reopened.getByRole("tab", { name: "Overview" }).click();
      await expect(reopened.getByTestId("net-worth-figure")).toHaveText(
        netWorth,
      );
      await reopened.screenshot({
        path: testInfo.outputPath("new-version.png"),
      });
    } finally {
      await reopened.close();
    }
  }).toPass({ timeout: 15_000 });
});
