import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { seedEventData, type SeedData } from "./event-seed";
import { fixturePath, importTransactionsFixture } from "./helpers";

const NOT_A_BACKUP = "The file is not a saved events file.";

async function openEvents(page: Page) {
  await page.getByRole("tab", { name: "Events" }).click();
}

function eventRow(page: Page, name: string) {
  return page
    .getByRole("list", { name: "Events" })
    .getByRole("listitem")
    .filter({ hasText: name });
}

async function openEvent(page: Page, name: string) {
  await openEvents(page);
  await eventRow(page, name).getByRole("button").click();
}

async function startWith(page: Page, data: SeedData) {
  await page.goto("/");
  await seedEventData(page, data);
  await openEvents(page);
}

async function chooseBackup(page: Page, fileName: string) {
  await page
    .getByLabel("Restore from a file")
    .setInputFiles(fixturePath(fileName));
}

const honeymoon: SeedData = {
  events: [{ id: "e-honeymoon", name: "Honeymoon", budgetCents: 100000 }],
};

const secretTransactions: SeedData = {
  transactions: [
    {
      id: "txn-0001",
      amountCents: -123456,
      description: "Secret Venue Co",
    },
    {
      id: "txn-0002",
      amountCents: -98765,
      description: "Hidden Florist Ltd",
    },
  ],
  events: [{ id: "e-wedding", name: "Wedding", budgetCents: 500000 }],
  tags: [
    { transactionId: "txn-0001", eventId: "e-wedding" },
    { transactionId: "txn-0002", eventId: "e-wedding" },
  ],
  manualEntries: [
    {
      id: "m-1",
      eventId: "e-wedding",
      amountCents: -5000,
      description: "Sample cash tip",
    },
  ],
};

test.describe("Save events to a file", () => {
  test("downloads a file with the event, budget, tag IDs and hand-logged entry, and no transaction details", async ({
    page,
  }) => {
    await startWith(page, secretTransactions);

    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save events to a file" }).click();
    const download = await downloading;

    expect(download.suggestedFilename()).toMatch(/^events-backup.*\.json$/);
    const text = readFileSync(await download.path(), "utf8");
    const file = JSON.parse(text);
    expect(file.version).toBe(1);
    expect(file.events).toEqual([
      { id: "e-wedding", name: "Wedding", budgetCents: 500000 },
    ]);
    expect(file.tags).toHaveLength(2);
    expect(
      file.tags.map((tag: { transactionId: string }) => tag.transactionId),
    ).toEqual(expect.arrayContaining(["txn-0001", "txn-0002"]));
    expect(file.manualEntries).toHaveLength(1);
    expect(file.manualEntries[0].description).toBe("Sample cash tip");
    expect(text).not.toContain("Secret Venue Co");
    expect(text).not.toContain("Hidden Florist Ltd");
    expect(text).not.toContain("123456");
    expect(text).not.toContain("98765");
  });
});

test.describe("Restore events from a file", () => {
  test("restoring into an empty browser shows the event with its budget, tags and entry, and survives a reload", async ({
    page,
  }, testInfo) => {
    await startWith(page, {});
    await chooseBackup(page, "events-backup-valid.json");

    const confirmation = page.getByTestId("restore-confirmation");
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText(/replace/i);
    await page.screenshot({
      path: testInfo.outputPath("restore-confirmation.png"),
      fullPage: true,
    });
    await confirmation.getByRole("button", { name: "Restore" }).click();

    await expect(eventRow(page, "Wedding")).toHaveCount(1);
    await expect(confirmation).toHaveCount(0);
    await page.reload();
    await openEvent(page, "Wedding");
    await expect(page.getByTestId("event-budget")).toContainText("$5,000");
    await expect(
      page.getByRole("list", { name: "Event items" }).getByRole("listitem"),
    ).toContainText("Sample cash tip");
  });

  test("restoring replaces the events that are there", async ({ page }) => {
    await startWith(page, honeymoon);
    await expect(eventRow(page, "Honeymoon")).toHaveCount(1);

    await chooseBackup(page, "events-backup-valid.json");
    await page
      .getByTestId("restore-confirmation")
      .getByRole("button", { name: "Restore" })
      .click();

    await expect(eventRow(page, "Wedding")).toHaveCount(1);
    await expect(eventRow(page, "Honeymoon")).toHaveCount(0);
    await expect(
      page.getByRole("list", { name: "Events" }).getByRole("listitem"),
    ).toHaveCount(1);
  });

  test("cancelling leaves the events as they were", async ({ page }) => {
    await startWith(page, honeymoon);
    await expect(eventRow(page, "Honeymoon")).toHaveCount(1);

    await chooseBackup(page, "events-backup-valid.json");
    await page
      .getByTestId("restore-confirmation")
      .getByRole("button", { name: "Cancel" })
      .click();

    await expect(page.getByTestId("restore-confirmation")).toHaveCount(0);
    await expect(eventRow(page, "Honeymoon")).toHaveCount(1);
    await expect(eventRow(page, "Wedding")).toHaveCount(0);
    await page.reload();
    await openEvents(page);
    await expect(eventRow(page, "Honeymoon")).toHaveCount(1);
  });

  for (const fileName of [
    "events-backup-wrong-shape.json",
    "events-backup-unknown-event.json",
    "events-backup-not-json.json",
    "transactions-valid.csv",
  ]) {
    test(`a file that is not a saved events file is rejected: ${fileName}`, async ({
      page,
    }, testInfo) => {
      await startWith(page, honeymoon);
      await expect(eventRow(page, "Honeymoon")).toHaveCount(1);

      await chooseBackup(page, fileName);

      await expect(page.getByRole("alert")).toHaveText(NOT_A_BACKUP);
      await expect(page.getByTestId("restore-confirmation")).toHaveCount(0);
      await expect(eventRow(page, "Honeymoon")).toHaveCount(1);
      await page.screenshot({
        path: testInfo.outputPath(`invalid-${fileName}.png`),
        fullPage: true,
      });
      await page.reload();
      await openEvents(page);
      await expect(eventRow(page, "Honeymoon")).toHaveCount(1);
    });
  }
});

test.describe("Tagged transactions that are not imported", () => {
  test("an event restored without its transactions says how many are missing", async ({
    page,
  }) => {
    await startWith(page, {});
    await chooseBackup(page, "events-backup-valid.json");
    await page
      .getByTestId("restore-confirmation")
      .getByRole("button", { name: "Restore" })
      .click();
    await openEvent(page, "Wedding");

    const message = page.getByTestId("missing-transactions");
    await expect(message).toContainText(
      "2 tagged transactions are not imported",
    );
    await expect(message).toContainText(/total is incomplete/i);
  });

  test("the message counts one missing transaction, and goes away when it is imported", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importTransactionsFixture(page, "transactions-shorter.csv");
    await expect(page.getByTestId("transactions-added")).toHaveText("3");
    await openEvents(page);
    await chooseBackup(page, "events-backup-four-tags.json");
    await page
      .getByTestId("restore-confirmation")
      .getByRole("button", { name: "Restore" })
      .click();
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$684");
    const message = page.getByTestId("missing-transactions");
    await expect(message).toContainText("1 tagged transaction is not imported");
    await expect(message).toContainText(/total is incomplete/i);
    await page.screenshot({
      path: testInfo.outputPath("missing-transactions.png"),
      fullPage: true,
    });

    await importTransactionsFixture(page, "transactions-valid.csv");
    await expect(page.getByTestId("transactions-added")).toHaveText("2");
    await openEvent(page, "Wedding");
    await expect(page.getByTestId("event-total")).toHaveText("$664");
    await expect(page.getByTestId("missing-transactions")).toHaveCount(0);
  });

  test("an event with all its transactions imported shows no message", async ({
    page,
  }) => {
    await startWith(page, secretTransactions);
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toBeVisible();
    await expect(page.getByTestId("missing-transactions")).toHaveCount(0);
  });
});

test.describe("Events stay on this computer", () => {
  test("creating, tagging, logging and saving makes no outside requests", async ({
    page,
  }) => {
    const appOrigin = new URL(test.info().project.use.baseURL ?? "").origin;
    const outside: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (/^https?:/.test(url) && !url.startsWith(appOrigin)) {
        outside.push(url);
      }
    });

    await startWith(page, {
      transactions: [{ id: "txn-0001", amountCents: -10000 }],
    });
    await page.getByRole("button", { name: "New event" }).click();
    await page.getByLabel("Event name").fill("Wedding");
    await page.getByRole("button", { name: "Create event" }).click();
    await eventRow(page, "Wedding").getByRole("button").click();
    await page.getByRole("button", { name: "Add transactions" }).click();
    await page
      .getByRole("table", { name: "Transactions to add" })
      .locator("tbody")
      .getByRole("row")
      .first()
      .getByRole("checkbox")
      .check();
    await page.getByRole("button", { name: /^Add selected/ }).click();
    await expect(page.getByTestId("event-total")).toHaveText("$100");
    await page.getByRole("button", { name: "All events" }).click();

    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save events to a file" }).click();
    await downloading;

    expect(outside).toEqual([]);
  });
});
