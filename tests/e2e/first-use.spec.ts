import { expect, test } from "./fixtures";

test.describe("Guide first use", () => {
  test("first visit shows the message and the import button, and no net worth or chart", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Overview" }).click();

    await expect(page.getByTestId("first-use-message")).toBeVisible();
    await expect(page.getByRole("button", { name: /import/i })).toBeVisible();

    await expect(page.getByTestId("net-worth-figure")).toHaveCount(0);
    await expect(page.getByTestId("net-worth-chart")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("$0");
  });

  test("the import button opens the Import tab", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("first-use-message")).toBeVisible();

    await page.getByRole("button", { name: /import/i }).click();

    await expect(page.getByRole("tab", { name: "Import" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });
});
