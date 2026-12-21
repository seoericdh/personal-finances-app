import { expect, test } from "./fixtures";

test.describe("Four tabs", () => {
  test("the app has Overview, Accounts, Import and Events tabs, with Overview open first", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("tab")).toHaveText([
      "Overview",
      "Accounts",
      "Import",
      "Events",
    ]);
    await expect(page.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("each tab opens its own screen", async ({ page }, testInfo) => {
    await page.goto("/");

    await expect(page.getByTestId("first-use-message")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("overview-tab.png") });

    await page.getByRole("tab", { name: "Accounts" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("Accounts");
    await expect(page.getByTestId("first-use-message")).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath("accounts-tab.png") });

    await page.getByRole("tab", { name: "Import" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("Import balances");
    await page.screenshot({ path: testInfo.outputPath("import-tab.png") });

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("first-use-message")).toBeVisible();
  });
});
