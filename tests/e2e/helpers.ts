import path from "node:path";
import type { Page } from "@playwright/test";
import { expect } from "./fixtures";

export function fixturePath(fileName: string) {
  return path.join(import.meta.dirname, "..", "fixtures", fileName);
}

export async function importFixture(page: Page, fileName: string) {
  await page.getByRole("tab", { name: "Import" }).click();
  await page.getByLabel("Choose CSV file").setInputFiles(fixturePath(fileName));
}

export async function openAccounts(page: Page) {
  await page.getByRole("tab", { name: "Accounts" }).click();
  return page.getByRole("list", { name: "Accounts" }).getByRole("listitem");
}

export function accountRow(page: Page, accountName: string) {
  return page
    .getByRole("list", { name: "Accounts" })
    .getByRole("listitem")
    .filter({ hasText: accountName });
}

export function dollars(wholeDollars: number) {
  const formatted = wholeDollars.toLocaleString("en-US");
  return new RegExp(`\\$${formatted}(\\.00)?(?![\\d,])`);
}

export function onDate(month: string, day: number, year = 2026) {
  return new RegExp(`${month}[a-z]* ${day},? ${year}`);
}

export async function expectImportResult(
  page: Page,
  counts: { added: number; updated: number; unchanged: number },
) {
  await expect(page.getByTestId("import-added")).toHaveText(
    String(counts.added),
  );
  await expect(page.getByTestId("import-updated")).toHaveText(
    String(counts.updated),
  );
  await expect(page.getByTestId("import-unchanged")).toHaveText(
    String(counts.unchanged),
  );
}

const LEFT_EDGE_INSET = 1;
const RIGHT_EDGE_INSET = 0.1;

export async function hoverChartDay(
  page: Page,
  index: number,
  dayCount: number,
  chartTestId = "net-worth-chart",
) {
  const plot = page
    .getByTestId(chartTestId)
    .locator(".recharts-cartesian-grid");
  const box = await plot.boundingBox();
  if (!box) {
    throw new Error("The chart is not on the page");
  }
  const share = dayCount === 1 ? 0 : index / (dayCount - 1);
  const x = Math.min(
    Math.max(box.x + box.width * share, box.x + LEFT_EDGE_INSET),
    box.x + box.width - RIGHT_EDGE_INSET,
  );
  const y = box.y + box.height / 2;
  await page.mouse.move(x - 8, y);
  await page.mouse.move(x, y);
}

export async function importTransactionsFixture(page: Page, fileName: string) {
  await page.getByRole("tab", { name: "Import" }).click();
  await page
    .getByLabel("Choose transactions file")
    .setInputFiles(fixturePath(fileName));
}
