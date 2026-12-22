import { expect, test } from "./fixtures";
import { seedEventData } from "./event-seed";
import { accountRow, importFixture, openAccounts } from "./helpers";

test("an unclassified account adds no earlier history to compare with", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await importFixture(page, "unclassified-older-history.csv");
  await page.getByRole("tab", { name: "Overview" }).click();

  await expect(page.getByTestId("net-worth-figure")).toHaveText("$10,500");
  await expect(page.getByTestId("net-worth-change")).toHaveCount(0);
  await expect(page.getByTestId("net-worth-range-change")).toContainText(
    "$500 since Mar 1, 2026",
  );
  await page.screenshot({ path: testInfo.outputPath("unclassified.png") });
});

test.describe("on the night clocks go back", () => {
  test.use({ timezoneId: "America/New_York" });

  test("the later balance is the one shown", async ({ page }, testInfo) => {
    await page.clock.setFixedTime(new Date("2026-11-02T17:00:00Z"));
    await page.goto("/");
    await importFixture(page, "clocks-go-back.csv");

    await openAccounts(page);
    await expect(accountRow(page, "Test Checking")).toContainText("$3,500");
    await page.screenshot({ path: testInfo.outputPath("dst-accounts.png") });

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("net-worth-figure")).toHaveText("$3,500");
    await page.screenshot({ path: testInfo.outputPath("dst-overview.png") });
  });
});

test("an amount marked negative twice is rejected", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await seedEventData(page, {
    events: [{ id: "e-wedding", name: "Wedding" }],
  });
  await page.reload();
  await page.getByRole("tab", { name: "Events" }).click();
  await page
    .getByRole("list", { name: "Events" })
    .getByRole("button")
    .first()
    .click();

  await page.getByRole("button", { name: "Set budget" }).click();
  await page.getByLabel("Budget in dollars").fill("(-500)");
  await page.getByRole("button", { name: "Save budget" }).click();
  await expect(page.getByRole("alert")).toContainText(/above zero/i);
  await page.screenshot({ path: testInfo.outputPath("budget-rejected.png") });
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("event-budget")).toHaveCount(0);

  await page.getByRole("button", { name: "Log spending" }).click();
  await page.getByLabel("Date").fill("2026-03-08");
  await page.getByLabel("Description").fill("Sample cash tip");
  await page.getByLabel("Amount in dollars").fill("(-75)");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByRole("alert")).toContainText(/amount/i);
  await page.screenshot({ path: testInfo.outputPath("entry-rejected.png") });
});
