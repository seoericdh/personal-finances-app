import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  countStored,
  seedEventData,
  type SeedData,
  type SeedTransaction,
} from "./event-seed";

async function openEvents(page: Page) {
  await page.getByRole("tab", { name: "Events" }).click();
}

async function createEvent(page: Page, name: string) {
  await page.getByRole("button", { name: "New event" }).click();
  await page.getByLabel("Event name").fill(name);
  await page.getByRole("button", { name: "Create event" }).click();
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

function spend(id: string, dollars: number, account?: string): SeedTransaction {
  return { id, amountCents: -Math.round(dollars * 100), account };
}

function weddingWith(
  transactions: SeedTransaction[],
  budgetCents: number | null = null,
): SeedData {
  return {
    transactions,
    events: [{ id: "e-wedding", name: "Wedding", budgetCents }],
    tags: transactions.map((item) => ({
      transactionId: item.id,
      eventId: "e-wedding",
    })),
  };
}

async function startWith(page: Page, data: SeedData) {
  await page.goto("/");
  await seedEventData(page, data);
}

test.describe("Show the Events tab", () => {
  test("Events is the fourth tab", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("tab")).toHaveText([
      "Overview",
      "Accounts",
      "Import",
      "Events",
    ]);
  });

  test("with no events, a message explains what an event is and offers to create one", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await openEvents(page);

    await expect(page.getByTestId("no-events")).toContainText(
      /groups spending/i,
    );
    await expect(page.getByRole("button", { name: "New event" })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("events-empty.png") });
  });

  test("events are listed with their totals", async ({ page }, testInfo) => {
    await startWith(page, {
      transactions: [spend("t1", 1200), spend("t2", 1800)],
      events: [
        { id: "e-wedding", name: "Wedding" },
        { id: "e-honeymoon", name: "Honeymoon" },
      ],
      tags: [
        { transactionId: "t1", eventId: "e-wedding" },
        { transactionId: "t2", eventId: "e-wedding" },
      ],
    });
    await openEvents(page);

    await expect(eventRow(page, "Wedding")).toContainText("$3,000");
    await expect(eventRow(page, "Honeymoon")).toContainText("$0");
    await page.screenshot({ path: testInfo.outputPath("events-list.png") });
  });
});

test.describe("Create, rename and delete events", () => {
  test("a created event is listed with a total of $0 and survives a reload", async ({
    page,
  }) => {
    await page.goto("/");
    await openEvents(page);
    await createEvent(page, "Wedding");

    await expect(eventRow(page, "Wedding")).toContainText("$0");
    await page.reload();
    await openEvents(page);
    await expect(eventRow(page, "Wedding")).toContainText("$0");
  });

  test("a blank name or a repeated name shows an error and creates nothing", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await openEvents(page);
    await createEvent(page, "Wedding");

    await page.getByRole("button", { name: "New event" }).click();
    await page.getByLabel("Event name").fill("   ");
    await page.getByRole("button", { name: "Create event" }).click();
    await expect(page.getByRole("alert")).toContainText(/name/i);

    await page.getByLabel("Event name").fill("wedding");
    await page.getByRole("button", { name: "Create event" }).click();
    await expect(page.getByRole("alert")).toContainText(/already/i);
    await page.screenshot({
      path: testInfo.outputPath("events-name-error.png"),
    });

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(
      page.getByRole("list", { name: "Events" }).getByRole("listitem"),
    ).toHaveCount(1);
  });

  test("renaming keeps the same total", async ({ page }) => {
    await startWith(page, weddingWith([spend("t1", 700), spend("t2", 300)]));
    await openEvent(page, "Wedding");

    await page.getByRole("button", { name: "Rename" }).click();
    await page.getByLabel("Event name").fill("Our wedding");
    await page.getByRole("button", { name: "Save name" }).click();

    await expect(
      page.getByRole("heading", { name: "Our wedding" }),
    ).toBeVisible();
    await expect(page.getByTestId("event-total")).toHaveText("$1,000");
    await page.getByRole("button", { name: "All events" }).click();
    await expect(eventRow(page, "Our wedding")).toContainText("$1,000");
    await expect(eventRow(page, "Wedding")).toHaveCount(1);
  });

  test("renaming to another event's name shows an error", async ({ page }) => {
    await startWith(page, {
      events: [
        { id: "e1", name: "Wedding" },
        { id: "e2", name: "Honeymoon" },
      ],
    });
    await openEvent(page, "Wedding");

    await page.getByRole("button", { name: "Rename" }).click();
    await page.getByLabel("Event name").fill("honeymoon");
    await page.getByRole("button", { name: "Save name" }).click();

    await expect(page.getByRole("alert")).toContainText(/already/i);
  });

  test("deleting an event removes it and its hand-logged entry, and keeps the imported transactions", async ({
    page,
  }, testInfo) => {
    await startWith(page, {
      ...weddingWith([spend("t1", 500), spend("t2", 200)]),
      manualEntries: [{ id: "m1", eventId: "e-wedding", amountCents: -7500 }],
    });
    await openEvent(page, "Wedding");

    await page.getByRole("button", { name: "Delete event" }).click();
    await expect(page.getByTestId("delete-confirmation")).toContainText(
      "Wedding",
    );
    await page.screenshot({
      path: testInfo.outputPath("events-delete-confirmation.png"),
    });
    await page.getByRole("button", { name: "Yes, delete event" }).click();

    await expect(page.getByTestId("no-events")).toBeVisible();
    expect(await countStored(page, "transactions")).toBe(2);
    expect(await countStored(page, "eventTags")).toBe(0);
    expect(await countStored(page, "manualEntries")).toBe(0);
    expect(await countStored(page, "events")).toBe(0);
  });

  test("cancelling a delete leaves the event as it was", async ({ page }) => {
    await startWith(page, weddingWith([spend("t1", 500)]));
    await openEvent(page, "Wedding");

    await page.getByRole("button", { name: "Delete event" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();

    await expect(page.getByTestId("delete-confirmation")).toHaveCount(0);
    await expect(page.getByTestId("event-total")).toHaveText("$500");
    expect(await countStored(page, "eventTags")).toBe(1);
  });
});

test.describe("Show the total spent for an event", () => {
  test("adds up tagged transactions and rounds to whole dollars", async ({
    page,
  }, testInfo) => {
    await startWith(
      page,
      weddingWith([spend("t1", 1200), spend("t2", 300.5), spend("t3", 99.5)]),
    );
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$1,600");
    await page.screenshot({ path: testInfo.outputPath("event-total.png") });
  });

  test("adds the owner's and a partner's spending together", async ({
    page,
  }) => {
    await startWith(
      page,
      weddingWith([
        spend("t1", 400, "Test Card"),
        spend("t2", 600, "Partner Card"),
      ]),
    );
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$1,000");
  });

  test("a refund reduces the total", async ({ page }) => {
    await startWith(
      page,
      weddingWith([
        spend("t1", 1000),
        { id: "t2", amountCents: 20000, description: "Sample refund" },
      ]),
    );
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$800");
  });

  test("a returned deposit brings the total to $0", async ({ page }) => {
    await startWith(
      page,
      weddingWith([spend("t1", 500), { id: "t2", amountCents: 50000 }]),
    );
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$0");
  });

  test("refunds larger than spending show a negative total", async ({
    page,
  }) => {
    await startWith(page, weddingWith([{ id: "t1", amountCents: 5000 }]));
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("-$50");
  });
});

test.describe("Set an optional budget for an event", () => {
  async function setBudget(page: Page, text: string) {
    await page.getByRole("button", { name: /^(Set|Change) budget$/ }).click();
    await page.getByLabel("Budget in dollars").fill(text);
    await page.getByRole("button", { name: "Save budget" }).click();
  }

  test("setting a budget shows what is left, and it survives a reload", async ({
    page,
  }, testInfo) => {
    await startWith(page, weddingWith([spend("t1", 18000)]));
    await openEvent(page, "Wedding");

    await setBudget(page, "25000");

    await expect(page.getByTestId("event-budget")).toContainText("$25,000");
    await expect(page.getByTestId("event-budget-status")).toHaveText(
      "$7,000 left",
    );
    await page.screenshot({
      path: testInfo.outputPath("event-under-budget.png"),
    });
    await page.reload();
    await openEvent(page, "Wedding");
    await expect(page.getByTestId("event-budget-status")).toHaveText(
      "$7,000 left",
    );
  });

  test("over the budget says how far over, in an outlined box", async ({
    page,
  }, testInfo) => {
    await startWith(page, weddingWith([spend("t1", 26500)], 2500000));
    await openEvent(page, "Wedding");

    const status = page.getByTestId("event-budget-status");
    await expect(status).toHaveText("$1,500 over budget");
    const outline = await status.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(outline).not.toBe("none");
    await page.screenshot({
      path: testInfo.outputPath("event-over-budget.png"),
    });
  });

  test("exactly at the budget shows $0 left", async ({ page }) => {
    await startWith(page, weddingWith([spend("t1", 25000)], 2500000));
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-budget-status")).toHaveText("$0 left");
  });

  test("an event with no budget shows only the total", async ({ page }) => {
    await startWith(page, weddingWith([spend("t1", 500)]));
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$500");
    await expect(page.getByTestId("event-budget")).toHaveCount(0);
    await expect(page.getByTestId("event-budget-status")).toHaveCount(0);
  });

  test("removing the budget leaves only the total", async ({ page }) => {
    await startWith(page, weddingWith([spend("t1", 500)], 2500000));
    await openEvent(page, "Wedding");

    await page.getByRole("button", { name: "Remove budget" }).click();

    await expect(page.getByTestId("event-budget")).toHaveCount(0);
    await expect(page.getByTestId("event-total")).toHaveText("$500");
  });

  test("a budget of zero, a negative, cents or text shows an error and changes nothing", async ({
    page,
  }, testInfo) => {
    await startWith(page, weddingWith([spend("t1", 500)], 2500000));
    await openEvent(page, "Wedding");

    for (const text of ["0", "-5", "12.50", "abc"]) {
      await setBudget(page, text);
      await expect(page.getByRole("alert")).toContainText(/above zero/i);
      await page.getByRole("button", { name: "Cancel" }).click();
      await expect(page.getByTestId("event-budget")).toContainText("$25,000");
    }
    await setBudget(page, "0");
    await page.screenshot({
      path: testInfo.outputPath("event-budget-error.png"),
    });
  });
});
