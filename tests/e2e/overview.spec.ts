import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { importFixture } from "./helpers";

const GREEN = "rgb(201, 242, 211)";
const RED = "rgb(255, 212, 214)";

async function overviewAfterImporting(page: Page, fileName: string) {
  await page.goto("/");
  await importFixture(page, fileName);
  await page.getByRole("tab", { name: "Overview" }).click();
}

test.describe("Show current net worth", () => {
  test("net worth, assets and liabilities come from the latest balances", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "valid-three-accounts.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("$23,500");
    await expect(page.getByTestId("net-worth-assets")).toHaveText("$25,000");
    await expect(page.getByTestId("net-worth-liabilities")).toHaveText(
      "$1,500",
    );
    await expect(page.getByTestId("first-use-message")).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath("overview.png") });
  });

  test("an account with several past balances counts only its latest", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "several-past-balances.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("$5,000");
  });

  test("net worth is negative when liabilities are larger than assets", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "liabilities-exceed-assets.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("-$500");
  });

  test("the figure counts up to net worth when motion is allowed", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await overviewAfterImporting(page, "valid-three-accounts.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("$23,500");
  });
});

test.describe("Read credit card balances by sign", () => {
  test("a positive card balance is money owed", async ({ page }) => {
    await overviewAfterImporting(page, "card-owed.csv");

    await expect(page.getByTestId("net-worth-liabilities")).toHaveText(
      "$1,500",
    );
    await expect(page.getByTestId("net-worth-figure")).toHaveText("$3,500");
  });

  test("an overpaid card reduces total liabilities", async ({ page }) => {
    await overviewAfterImporting(page, "card-overpaid.csv");

    await expect(page.getByTestId("net-worth-liabilities")).toHaveText(
      "$1,450",
    );
    await expect(page.getByTestId("net-worth-figure")).toHaveText("$3,550");
  });
});

test.describe("Compare with last month", () => {
  test("net worth that has grown shows the change since the end of last month", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "up-month.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("$23,500");
    const change = page.getByTestId("net-worth-change");
    await expect(change).toContainText("$600");
    await expect(change).toContainText(/since the end of February/);
    await page.screenshot({ path: testInfo.outputPath("up-month.png") });
  });

  test("no comparison is shown when nothing was recorded before this month", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "valid-three-accounts.csv");

    await expect(page.getByTestId("net-worth-figure")).toBeVisible();
    await expect(page.getByTestId("net-worth-change")).toHaveCount(0);
  });
});

test.describe("Highlight the direction of changes", () => {
  test("a rise has an up arrow and a light green highlight", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "up-month.csv");

    const chip = page.getByTestId("net-worth-change-chip");
    await expect(chip).toContainText("↑");
    await expect(chip).toContainText("$600");
    await expect(chip).toHaveCSS("background-color", GREEN);
  });

  test("a fall has a down arrow and a light red highlight", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "down-month.csv");

    const chip = page.getByTestId("net-worth-change-chip");
    await expect(chip).toContainText("↓");
    await expect(chip).toContainText("$800");
    await expect(chip).toHaveCSS("background-color", RED);
    await page.screenshot({ path: testInfo.outputPath("down-month.png") });
  });

  test("no change has no arrow and no green or red", async ({ page }) => {
    await overviewAfterImporting(page, "unchanged-month.csv");

    const chip = page.getByTestId("net-worth-change-chip");
    await expect(chip).toContainText("$0");
    await expect(chip).not.toContainText(/[↑↓]/);
    await expect(chip).not.toHaveCSS("background-color", GREEN);
    await expect(chip).not.toHaveCSS("background-color", RED);
  });
});

test.describe("Use one balance per account per day", () => {
  test("the latest balance of the day is used, even when it is not the highest", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "latest-balance-of-day.csv");

    const change = page.getByTestId("net-worth-change");
    await expect(change).toContainText("$600");
    await expect(change).not.toContainText("$100");
  });
});

test.describe("Warn when the total may be misleading", () => {
  test("an out-of-date balance still counts, and a warning says so", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "out-of-date-balance.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("$7,000");
    await expect(page.getByTestId("net-worth-warning")).toContainText(
      "1 balance is out of date",
    );
    await page.screenshot({
      path: testInfo.outputPath("out-of-date-warning.png"),
    });
  });

  test("an account that cannot be classified is left out, and a warning says the total is incomplete", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "unclassified-with-checking.csv");

    await expect(page.getByTestId("net-worth-figure")).toHaveText("$5,000");
    await expect(page.getByTestId("net-worth-warning")).toContainText(
      /incomplete/i,
    );
    await page.screenshot({
      path: testInfo.outputPath("incomplete-warning.png"),
    });
  });

  test("there is no warning when every balance is current and classified", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "valid-three-accounts.csv");

    await expect(page.getByTestId("net-worth-figure")).toBeVisible();
    await expect(page.getByTestId("net-worth-warning")).toHaveCount(0);
  });
});
