import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  accountRow,
  hoverChartDay,
  importFixture,
  openAccounts,
} from "./helpers";

const CHART = "account-chart";

async function openAccountChart(
  page: Page,
  fileName: string,
  accountName: string,
) {
  await page.goto("/");
  await importFixture(page, fileName);
  await openAccounts(page);
  return openRow(page, accountName);
}

async function openRow(page: Page, accountName: string) {
  const row = accountRow(page, accountName);
  await row.getByTestId("account-toggle").click();
  return row;
}

function tooltip(row: Locator) {
  return row.getByTestId("chart-tooltip");
}

function rangeButton(row: Locator, name: string) {
  return row.getByRole("button", { name, exact: true });
}

test.describe("Show account history by day", () => {
  test("opening an account shows only that account's daily balance", async ({
    page,
  }, testInfo) => {
    const row = await openAccountChart(
      page,
      "six-months-two-accounts.csv",
      "Test Checking",
    );

    await expect(row.getByTestId(CHART)).toBeVisible();
    await hoverChartDay(page, 0, 182, CHART);
    await expect(tooltip(row)).toContainText("Sep 20, 2025");
    await expect(tooltip(row)).toContainText("$3,000");
    await hoverChartDay(page, 181, 182, CHART);
    await expect(tooltip(row)).toContainText("Mar 20, 2026");
    await expect(tooltip(row)).toContainText("$5,000");
    await expect(tooltip(row)).not.toContainText("$20,000");
    await page.screenshot({ path: testInfo.outputPath("account-chart.png") });
  });

  test("the chart starts on the account's own first day", async ({ page }) => {
    const row = await openAccountChart(
      page,
      "six-months-two-accounts.csv",
      "Test Brokerage",
    );

    await hoverChartDay(page, 0, 140, CHART);
    await expect(tooltip(row)).toContainText("Nov 1, 2025");
    await expect(tooltip(row)).toContainText("$20,000");
  });

  test("an account opens and closes when it is selected", async ({ page }) => {
    const row = await openAccountChart(
      page,
      "six-months-two-accounts.csv",
      "Test Checking",
    );
    const toggle = row.getByTestId("account-toggle");

    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(row.getByTestId(CHART)).toHaveCount(0);
  });

  test("an account's chart is closed until it is selected", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "six-months-two-accounts.csv");
    const rows = await openAccounts(page);

    await expect(rows).toHaveCount(2);
    await expect(page.getByTestId(CHART)).toHaveCount(0);
  });

  test("the latest balance of the day is shown, even when it is not the highest", async ({
    page,
  }) => {
    const row = await openAccountChart(
      page,
      "latest-balance-of-day.csv",
      "Test Checking",
    );

    await hoverChartDay(page, 0, 21, CHART);
    await expect(tooltip(row)).toContainText("Feb 28, 2026");
    await expect(tooltip(row)).toContainText("$400");
    await expect(tooltip(row)).not.toContainText("$900");
  });

  test("days without a new balance show the last known balance", async ({
    page,
  }) => {
    const row = await openAccountChart(page, "gap-days.csv", "Test Checking");

    await hoverChartDay(page, 1, 11, CHART);
    await expect(tooltip(row)).toContainText("Mar 11, 2026");
    await expect(tooltip(row)).toContainText("$1,000");
    await hoverChartDay(page, 2, 11, CHART);
    await expect(tooltip(row)).toContainText("Mar 12, 2026");
    await expect(tooltip(row)).toContainText("$1,000");
    await hoverChartDay(page, 3, 11, CHART);
    await expect(tooltip(row)).toContainText("Mar 13, 2026");
    await expect(tooltip(row)).toContainText("$1,200");
  });

  test("a card's chart says how much is owed, and no balance when it is paid off", async ({
    page,
  }, testInfo) => {
    const row = await openAccountChart(page, "card-history.csv", "Test Card");

    await hoverChartDay(page, 9, 20, CHART);
    await expect(tooltip(row)).toContainText("Mar 10, 2026");
    await expect(tooltip(row)).toContainText("$1,500 owed");
    await hoverChartDay(page, 15, 20, CHART);
    await expect(tooltip(row)).toContainText("Mar 16, 2026");
    await expect(tooltip(row)).toContainText("No balance");
    await page.screenshot({ path: testInfo.outputPath("card-chart.png") });
  });

  test("a corrected past balance updates the account's chart", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "corrected-before.csv");
    await importFixture(page, "corrected-after.csv");
    await openAccounts(page);
    const row = await openRow(page, "Test Checking");

    await hoverChartDay(page, 0, 11, CHART);
    await expect(tooltip(row)).toContainText("Mar 10, 2026");
    await expect(tooltip(row)).toContainText("$900");
    await hoverChartDay(page, 1, 11, CHART);
    await expect(tooltip(row)).toContainText("Mar 11, 2026");
    await expect(tooltip(row)).toContainText("$900");
    await hoverChartDay(page, 2, 11, CHART);
    await expect(tooltip(row)).toContainText("Mar 12, 2026");
    await expect(tooltip(row)).toContainText("$1,200");
  });

  test("the arrow keys move between days", async ({ page }) => {
    const row = await openAccountChart(page, "gap-days.csv", "Test Checking");

    await row.locator(".recharts-surface").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(tooltip(row)).toContainText("Mar 13, 2026");
    await expect(tooltip(row)).toContainText("$1,200");
  });
});

test.describe("Choose the account chart range", () => {
  test("the chart shows the 12 months up to today by default", async ({
    page,
  }) => {
    const row = await openAccountChart(
      page,
      "fifteen-months.csv",
      "Test Checking",
    );

    await expect(rangeButton(row, "12 months")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await hoverChartDay(page, 0, 366, CHART);
    await expect(tooltip(row)).toContainText("Mar 20, 2025");
  });

  test("1 month shows each day from February 20 through March 20", async ({
    page,
  }, testInfo) => {
    const row = await openAccountChart(
      page,
      "fifteen-months.csv",
      "Test Checking",
    );
    await rangeButton(row, "1 month").click();

    await expect(rangeButton(row, "1 month")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await hoverChartDay(page, 0, 29, CHART);
    await expect(tooltip(row)).toContainText("Feb 20, 2026");
    await hoverChartDay(page, 28, 29, CHART);
    await expect(tooltip(row)).toContainText("Mar 20, 2026");
    await page.screenshot({
      path: testInfo.outputPath("account-chart-1-month.png"),
    });
  });

  test("all time shows the whole history", async ({ page }) => {
    const row = await openAccountChart(
      page,
      "fifteen-months.csv",
      "Test Checking",
    );
    await rangeButton(row, "All time").click();

    await hoverChartDay(page, 0, 456, CHART);
    await expect(tooltip(row)).toContainText("Dec 20, 2024");
    await expect(tooltip(row)).toContainText("$10,000");
  });

  test("choosing a range for an account leaves the net worth chart alone", async ({
    page,
  }) => {
    const row = await openAccountChart(
      page,
      "fifteen-months.csv",
      "Test Checking",
    );
    await rangeButton(row, "1 month").click();

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(
      page.getByRole("button", { name: "12 months", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
