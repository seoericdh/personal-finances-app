import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { hoverChartDay, importFixture } from "./helpers";

const GREEN = "rgb(201, 242, 211)";

async function overviewAfterImporting(page: Page, fileName: string) {
  await page.goto("/");
  await importFixture(page, fileName);
  await page.getByRole("tab", { name: "Overview" }).click();
}

function rangeButton(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

function tooltip(page: Page) {
  return page.getByTestId("chart-tooltip");
}

test.describe("Chart net worth by day", () => {
  test("days without a new balance show the last known balance", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "gap-days.csv");

    await hoverChartDay(page, 1, 11);
    await expect(tooltip(page)).toContainText("Mar 11, 2026");
    await expect(tooltip(page)).toContainText("$1,000");

    await hoverChartDay(page, 2, 11);
    await expect(tooltip(page)).toContainText("Mar 12, 2026");
    await expect(tooltip(page)).toContainText("$1,000");

    await hoverChartDay(page, 3, 11);
    await expect(tooltip(page)).toContainText("Mar 13, 2026");
    await expect(tooltip(page)).toContainText("$1,200");
  });

  test("a short history starts on its first day and earlier days are not shown as $0", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "ten-days.csv");

    await hoverChartDay(page, 0, 11);
    await expect(tooltip(page)).toContainText("Mar 10, 2026");
    await expect(tooltip(page)).toContainText("$1,000");
  });

  test("a corrected past balance updates the chart", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "corrected-before.csv");
    await importFixture(page, "corrected-after.csv");
    await page.getByRole("tab", { name: "Overview" }).click();

    await hoverChartDay(page, 0, 11);
    await expect(tooltip(page)).toContainText("Mar 10, 2026");
    await expect(tooltip(page)).toContainText("$900");

    await hoverChartDay(page, 1, 11);
    await expect(tooltip(page)).toContainText("Mar 11, 2026");
    await expect(tooltip(page)).toContainText("$900");

    await hoverChartDay(page, 2, 11);
    await expect(tooltip(page)).toContainText("Mar 12, 2026");
    await expect(tooltip(page)).toContainText("$1,200");
  });
});

test.describe("Use one balance per account per day", () => {
  test("a card paid off during the day counts at its latest balance", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "card-paid-off-during-day.csv");

    await hoverChartDay(page, 0, 11);
    await expect(tooltip(page)).toContainText("Mar 10, 2026");
    await expect(tooltip(page)).toContainText("$3,500");
    await expect(tooltip(page)).toContainText("$0 owed");
  });
});

test.describe("Choose the chart range", () => {
  test("the chart shows the 12 months up to today by default", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "fifteen-months.csv");

    await expect(rangeButton(page, "12 months")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await hoverChartDay(page, 0, 366);
    await expect(tooltip(page)).toContainText("Mar 20, 2025");
    await page.screenshot({ path: testInfo.outputPath("range-12-months.png") });
  });

  test("1 month shows each day from February 20 through March 20", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "fifteen-months.csv");
    await rangeButton(page, "1 month").click();

    await expect(rangeButton(page, "1 month")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(rangeButton(page, "12 months")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await hoverChartDay(page, 0, 29);
    await expect(tooltip(page)).toContainText("Feb 20, 2026");
    await hoverChartDay(page, 28, 29);
    await expect(tooltip(page)).toContainText("Mar 20, 2026");
    await page.screenshot({ path: testInfo.outputPath("range-1-month.png") });
  });

  test("3 months starts three months before today", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "fifteen-months.csv");
    await rangeButton(page, "3 months").click();

    await hoverChartDay(page, 0, 91);
    await expect(tooltip(page)).toContainText("Dec 20, 2025");
    await page.screenshot({ path: testInfo.outputPath("range-3-months.png") });
  });

  test("all time shows the whole history", async ({ page }, testInfo) => {
    await overviewAfterImporting(page, "fifteen-months.csv");
    await rangeButton(page, "All time").click();

    await hoverChartDay(page, 0, 456);
    await expect(tooltip(page)).toContainText("Dec 20, 2024");
    await expect(tooltip(page)).toContainText("$10,000");
    await page.screenshot({ path: testInfo.outputPath("range-all-time.png") });
  });
});

test.describe("Show change over the selected range", () => {
  test("switching the range changes the change shown", async ({ page }) => {
    await overviewAfterImporting(page, "fifteen-months.csv");

    const change = page.getByTestId("net-worth-range-change");
    await expect(change).toContainText("$6,500");
    await expect(change).toContainText("in the last 12 months");
    await expect(page.getByTestId("net-worth-range-change-chip")).toHaveCSS(
      "background-color",
      GREEN,
    );

    await rangeButton(page, "1 month").click();
    await expect(change).toContainText("$800");
    await expect(change).toContainText("in the last month");
    await expect(change).not.toContainText("$6,500");
  });

  test("a history shorter than the range is measured from its first day", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "short-history.csv");

    const change = page.getByTestId("net-worth-range-change");
    await expect(change).toContainText("$1,000");
    await expect(change).toContainText("since Oct 5, 2025");
  });

  test("the change since the end of last month is still shown", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "fifteen-months.csv");

    await expect(page.getByTestId("net-worth-change")).toContainText(
      "since the end of February",
    );
  });
});

test.describe("Show amounts on hover", () => {
  test("hovering over a day shows its date, net worth, assets and liabilities", async ({
    page,
  }, testInfo) => {
    await overviewAfterImporting(page, "hover-day.csv");

    await hoverChartDay(page, 2, 39);
    const box = tooltip(page);
    await expect(box).toContainText("Feb 12, 2026");
    await expect(box).toContainText("$21,500");
    await expect(box).toContainText("$23,000 in assets");
    await expect(box).toContainText("$1,500 owed");
    await page.screenshot({ path: testInfo.outputPath("hovered-day.png") });
  });

  test("the tooltip goes away when the pointer leaves the chart", async ({
    page,
  }) => {
    await overviewAfterImporting(page, "hover-day.csv");

    await hoverChartDay(page, 2, 39);
    await expect(tooltip(page)).toBeVisible();
    await page.mouse.move(2, 2);
    await expect(tooltip(page)).toHaveCount(0);
  });
});

test.describe("Use the chart with the keyboard", () => {
  test("the arrow keys move between days", async ({ page }) => {
    await overviewAfterImporting(page, "gap-days.csv");

    await page.locator(".recharts-surface").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(tooltip(page)).toContainText("Mar 12, 2026");
    await page.keyboard.press("ArrowRight");
    await expect(tooltip(page)).toContainText("Mar 13, 2026");
    await expect(tooltip(page)).toContainText("$1,200");
    await page.keyboard.press("ArrowLeft");
    await expect(tooltip(page)).toContainText("Mar 12, 2026");
  });
});
