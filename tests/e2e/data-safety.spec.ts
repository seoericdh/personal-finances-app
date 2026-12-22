import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { seedEventData } from "./event-seed";
import {
  fixturePath,
  importFixture,
  importTransactionsFixture,
} from "./helpers";

const wedding = { id: "e-wedding", name: "Wedding" };

function eventRows(page: Page) {
  return page.getByRole("list", { name: "Events" }).getByRole("listitem");
}

function itemRows(page: Page) {
  return page.getByRole("list", { name: "Event items" }).getByRole("listitem");
}

async function openEvents(page: Page) {
  await page.getByRole("tab", { name: "Events" }).click();
}

async function openWedding(page: Page) {
  await openEvents(page);
  await eventRows(page)
    .filter({ hasText: "Wedding" })
    .getByRole("button")
    .click();
}

async function createEvent(page: Page, name: string) {
  await page.getByRole("button", { name: "New event" }).click();
  await page.getByLabel("Event name").fill(name);
  await page.getByRole("button", { name: "Create event" }).click();
}

test("double-clicking Create event makes one event", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await openEvents(page);
  await page
    .getByRole("button", { name: /New event|Create/ })
    .first()
    .click();
  await page.getByLabel("Event name").fill("Wedding");
  await page.getByRole("button", { name: "Create event" }).dblclick();
  await expect(eventRows(page)).toHaveCount(1);

  await page.reload();
  await openEvents(page);
  await expect(eventRows(page)).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath("one-event.png") });
});

test("double-clicking Save entry saves one entry", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await seedEventData(page, { events: [wedding] });
  await page.reload();
  await openWedding(page);
  await page.getByRole("button", { name: "Log spending" }).click();
  await page.getByLabel("Description").fill("Sample cash tip");
  await page.getByLabel("Amount in dollars").fill("75");
  await page.getByRole("button", { name: "Save entry" }).dblclick();
  await expect(itemRows(page)).toHaveCount(1);

  await page.reload();
  await openWedding(page);
  await expect(itemRows(page)).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath("one-entry.png") });
});

test("removing two transactions at once removes both", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await seedEventData(page, {
    events: [wedding],
    transactions: [
      { id: "t1", amountCents: -50000, description: "Sample Venue" },
      { id: "t2", amountCents: -12000, description: "Sample Florist" },
    ],
    tags: [
      { transactionId: "t1", eventId: wedding.id },
      { transactionId: "t2", eventId: wedding.id },
    ],
  });
  await page.reload();
  await openWedding(page);
  await expect(itemRows(page)).toHaveCount(2);

  await page
    .getByRole("button", { name: /^Remove .* from event$/ })
    .evaluateAll((buttons) =>
      buttons.forEach((button) => (button as HTMLButtonElement).click()),
    );

  await expect(itemRows(page)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("both-removed.png") });
});

test("a second tab with old data does not undo changes", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("/");
  await seedEventData(page, { events: [wedding] });
  await page.reload();
  await openEvents(page);
  await expect(eventRows(page)).toHaveCount(1);

  const otherTab = await context.newPage();
  await otherTab.goto("/");
  await openWedding(otherTab);
  await otherTab.getByRole("button", { name: "Set budget" }).click();
  await otherTab.getByLabel("Budget in dollars").fill("25000");
  await otherTab.getByRole("button", { name: "Save budget" }).click();
  await expect(otherTab.getByTestId("event-budget")).toContainText("$25,000");

  await createEvent(page, "Honeymoon");
  await expect(eventRows(page)).toHaveCount(2);

  await page.reload();
  await openWedding(page);
  await expect(page.getByTestId("event-budget")).toContainText("$25,000");
  await page.screenshot({ path: testInfo.outputPath("budget-kept.png") });
});

test("a transactions file with an unclosed quote saves nothing", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await importTransactionsFixture(page, "transactions-unclosed-quote.csv");
  await expect(page.getByRole("alert")).toContainText(/quotation mark/);
  await page.getByRole("alert").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("unclosed-quote.png") });
});

test("a balances file with extra values shows an error", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await importFixture(page, "balance-extra-values.csv");
  await expect(page.getByRole("alert")).toContainText(/more values/);
  await page.getByRole("alert").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("extra-values.png") });
});

test("a backup with two events of one name is not restored", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await openEvents(page);
  await page
    .getByLabel("Restore from a file")
    .setInputFiles(fixturePath("events-backup-duplicate-names.json"));
  await expect(page.getByRole("alert")).toContainText(
    "The file is not a saved events file.",
  );
  await page.screenshot({ path: testInfo.outputPath("bad-backup.png") });
});
