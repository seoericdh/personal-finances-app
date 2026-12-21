import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { seedEventData } from "./event-seed";
import {
  importFixture,
  importTransactionsFixture,
  openAccounts,
} from "./helpers";

async function startWithTransactions(
  page: Page,
  fileName = "transactions-valid.csv",
) {
  await page.goto("/");
  await importTransactionsFixture(page, fileName);
  await expect(page.getByTestId("transactions-result")).toBeVisible();
}

async function createEvent(page: Page, name: string) {
  await page.getByRole("tab", { name: "Events" }).click();
  await page.getByRole("button", { name: "New event" }).click();
  await page.getByLabel("Event name").fill(name);
  await page.getByRole("button", { name: "Create event" }).click();
}

async function openEvent(page: Page, name: string) {
  await page.getByRole("tab", { name: "Events" }).click();
  await page
    .getByRole("list", { name: "Events" })
    .getByRole("listitem")
    .filter({ hasText: name })
    .getByRole("button")
    .click();
}

async function startWithEvent(page: Page, name = "Wedding") {
  await startWithTransactions(page);
  await createEvent(page, name);
  await openEvent(page, name);
}

function pickerRows(page: Page) {
  return page
    .getByRole("table", { name: "Transactions to add" })
    .locator("tbody")
    .getByRole("row");
}

function pickerRow(page: Page, text: string): Locator {
  return pickerRows(page).filter({ hasText: text });
}

function itemRows(page: Page) {
  return page.getByRole("list", { name: "Event items" }).getByRole("listitem");
}

async function tag(page: Page, ...rowTexts: string[]) {
  await page.getByRole("button", { name: "Add transactions" }).click();
  for (const text of rowTexts) {
    await pickerRow(page, text).getByRole("checkbox").check();
  }
  await page.getByRole("button", { name: /^Add selected/ }).click();
}

async function logEntry(
  page: Page,
  entry: {
    date?: string;
    description?: string;
    amount?: string;
    type?: "Spending" | "Refund";
  },
) {
  await page.getByLabel("Date").fill(entry.date ?? "2026-03-08");
  await page.getByLabel("Description").fill(entry.description ?? "");
  await page.getByLabel("Amount in dollars").fill(entry.amount ?? "");
  await page.getByLabel("Type").selectOption(entry.type ?? "Spending");
  await page.getByRole("button", { name: "Save entry" }).click();
}

test.describe("Tag transactions to an event", () => {
  test("several transactions can be chosen and added in one step", async ({
    page,
  }, testInfo) => {
    await startWithEvent(page);

    await page.getByRole("button", { name: "Add transactions" }).click();
    await pickerRow(page, "Sample Venue").getByRole("checkbox").check();
    await pickerRow(page, "$120").getByRole("checkbox").check();
    await pickerRow(page, "Sample Grocery").getByRole("checkbox").check();
    await page.screenshot({ path: testInfo.outputPath("picker-selected.png") });
    await page.getByRole("button", { name: "Add selected (3)" }).click();

    await expect(itemRows(page)).toHaveCount(3);
    await expect(page.getByTestId("event-total")).toHaveText("$684");

    await page.getByRole("button", { name: "Add transactions" }).click();
    await expect(pickerRows(page)).toHaveCount(2);
    await expect(pickerRow(page, "Sample Paycheck")).toHaveCount(1);
    await expect(pickerRow(page, "Sample Venue")).toHaveCount(0);
  });

  test("the list can be narrowed by words in the description", async ({
    page,
  }, testInfo) => {
    await startWithEvent(page);

    await page.getByRole("button", { name: "Add transactions" }).click();
    await page.getByLabel("Search descriptions").fill("sample f");

    await expect(pickerRows(page)).toHaveCount(2);
    await expect(pickerRows(page).first()).toContainText("Sample Florist");
    await expect(pickerRow(page, "Sample Venue")).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath("picker-search.png") });

    await page.getByLabel("Search descriptions").fill("zzz");
    await expect(pickerRows(page)).toHaveCount(0);
    await expect(page.getByTestId("picker-empty")).toContainText(/match/i);
  });

  test("a transaction in one event is not offered to another", async ({
    page,
  }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue");
    await page.getByRole("button", { name: "All events" }).click();
    await page.getByRole("button", { name: "New event" }).click();
    await page.getByLabel("Event name").fill("Honeymoon");
    await page.getByRole("button", { name: "Create event" }).click();
    await openEvent(page, "Honeymoon");

    await page.getByRole("button", { name: "Add transactions" }).click();

    await expect(pickerRow(page, "Sample Venue")).toHaveCount(0);
    await expect(pickerRows(page)).toHaveCount(4);
  });

  test("a reminder says to tag the original purchase, not a card payment or transfer", async ({
    page,
  }) => {
    await startWithEvent(page);
    await page.getByRole("button", { name: "Add transactions" }).click();

    await expect(page.getByTestId("picker-note")).toContainText(
      /original purchase/i,
    );
    await expect(page.getByTestId("picker-note")).toContainText(/card/i);
    await expect(page.getByTestId("picker-note")).toContainText(/transfer/i);
  });

  test("spending and refunds keep the same signs before and after tagging", async ({
    page,
  }) => {
    await startWithEvent(page);
    await page.getByRole("button", { name: "Add transactions" }).click();

    await expect(pickerRow(page, "Sample Venue")).toContainText("$500");
    await expect(pickerRow(page, "Sample Venue")).not.toContainText("-$500");
    await expect(pickerRow(page, "$20")).toContainText("-$20");
    await page.getByRole("button", { name: "Cancel" }).click();

    await tag(page, "Sample Venue", "-$20");

    await expect(
      itemRows(page).filter({ hasText: "Sample Venue" }),
    ).toContainText("$500");
    await expect(itemRows(page).filter({ hasText: "-$20" })).toHaveCount(1);
    await expect(page.getByTestId("event-total")).toHaveText("$480");
  });

  test("tagged transactions are still there after reloading the page", async ({
    page,
  }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue", "Sample Grocery");
    await expect(itemRows(page)).toHaveCount(2);
    await page.reload();
    await openEvent(page, "Wedding");

    await expect(itemRows(page)).toHaveCount(2);
    await expect(page.getByTestId("event-total")).toHaveText("$564");
  });

  test("with nothing imported, a message says to import transactions first", async ({
    page,
  }) => {
    await page.goto("/");
    await createEvent(page, "Wedding");
    await openEvent(page, "Wedding");
    await page.getByRole("button", { name: "Add transactions" }).click();

    await expect(page.getByTestId("picker-empty")).toContainText(
      /import transactions first/i,
    );
    await page.getByRole("button", { name: "Go to Import" }).click();
    await expect(page.getByRole("tab", { name: "Import" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});

test.describe("Remove a transaction from an event", () => {
  test("removing one lowers the total and makes it available again", async ({
    page,
  }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue", "$120");
    await expect(page.getByTestId("event-total")).toHaveText("$620");

    await page
      .getByRole("button", { name: "Remove Sample Florist from event" })
      .click();

    await expect(page.getByTestId("event-total")).toHaveText("$500");
    await expect(itemRows(page)).toHaveCount(1);
    await page.getByRole("button", { name: "Add transactions" }).click();
    await expect(pickerRow(page, "$120")).toHaveCount(1);
  });
});

test.describe("Tags survive later imports", () => {
  test("importing the same file again keeps the tag", async ({ page }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue");

    await importTransactionsFixture(page, "transactions-valid.csv");
    await expect(page.getByTestId("transactions-unchanged")).toHaveText("5");
    await openEvent(page, "Wedding");

    await expect(itemRows(page)).toHaveCount(1);
    await expect(page.getByTestId("event-total")).toHaveText("$500");
  });

  test("a corrected amount in a later import changes the event total", async ({
    page,
  }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue");

    await importTransactionsFixture(page, "transactions-corrected.csv");
    await expect(page.getByTestId("transactions-updated")).toHaveText("1");
    await openEvent(page, "Wedding");

    await expect(page.getByTestId("event-total")).toHaveText("$450");
  });

  test("a shorter file later removes neither transactions nor tags", async ({
    page,
  }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue", "-$20");
    await expect(page.getByTestId("event-total")).toHaveText("$480");

    await importTransactionsFixture(page, "transactions-shorter.csv");
    await expect(page.getByTestId("transactions-unchanged")).toHaveText("3");
    await openEvent(page, "Wedding");

    await expect(itemRows(page)).toHaveCount(2);
    await expect(page.getByTestId("event-total")).toHaveText("$480");
  });
});

test.describe("Show what is in an event", () => {
  test("transactions and hand-logged entries are listed together, newest first", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await seedEventData(page, {
      transactions: [
        {
          id: "t1",
          amountCents: -100000,
          description: "Sample Venue",
          date: "2026-03-01",
        },
        {
          id: "t2",
          amountCents: 20000,
          description: "Sample refund",
          date: "2026-03-05",
        },
      ],
      events: [{ id: "e1", name: "Wedding" }],
      tags: [
        { transactionId: "t1", eventId: "e1" },
        { transactionId: "t2", eventId: "e1" },
      ],
      manualEntries: [
        {
          id: "m1",
          eventId: "e1",
          amountCents: -5000,
          description: "Sample cash tip",
          date: "2026-03-03",
        },
      ],
    });
    await openEvent(page, "Wedding");

    await expect(itemRows(page)).toHaveCount(3);
    await expect(itemRows(page).nth(0)).toContainText("Sample refund");
    await expect(itemRows(page).nth(0)).toContainText("-$200");
    await expect(itemRows(page).nth(1)).toContainText("Sample cash tip");
    await expect(itemRows(page).nth(1)).toContainText("$50");
    await expect(itemRows(page).nth(2)).toContainText("Sample Venue");
    await expect(itemRows(page).nth(2)).toContainText("$1,000");
    await expect(itemRows(page).nth(0)).toContainText("Mar 5, 2026");
    await expect(page.getByTestId("event-total")).toHaveText("$850");
    await page.screenshot({ path: testInfo.outputPath("event-items.png") });
  });
});

test.describe("Log spending by hand", () => {
  test("cash spending is added to the list and the total", async ({
    page,
  }, testInfo) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue");

    await page.getByRole("button", { name: "Log spending" }).click();
    await logEntry(page, { description: "Sample cash tip", amount: "75.00" });

    await expect(
      itemRows(page).filter({ hasText: "Sample cash tip" }),
    ).toContainText("$75");
    await expect(page.getByTestId("event-total")).toHaveText("$575");
    await page.screenshot({ path: testInfo.outputPath("event-logged.png") });
  });

  test("a refund logged by hand lowers the total", async ({ page }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue");

    await page.getByRole("button", { name: "Log spending" }).click();
    await logEntry(page, {
      description: "Sample returned item",
      amount: "100",
      type: "Refund",
    });

    await expect(page.getByTestId("event-total")).toHaveText("$400");
    await expect(
      itemRows(page).filter({ hasText: "Sample returned item" }),
    ).toContainText("-$100");
  });

  test("an entry can be edited", async ({ page }) => {
    await startWithEvent(page);
    await page.getByRole("button", { name: "Log spending" }).click();
    await logEntry(page, { description: "Sample cash tip", amount: "75" });
    await expect(page.getByTestId("event-total")).toHaveText("$75");

    await page.getByRole("button", { name: "Edit Sample cash tip" }).click();
    await expect(page.getByLabel("Amount in dollars")).toHaveValue("75");
    await page.getByLabel("Amount in dollars").fill("85");
    await page.getByRole("button", { name: "Save entry" }).click();

    await expect(page.getByTestId("event-total")).toHaveText("$85");
    await expect(itemRows(page)).toHaveCount(1);
  });

  test("an entry can be deleted", async ({ page }) => {
    await startWithEvent(page);
    await tag(page, "Sample Venue");
    await page.getByRole("button", { name: "Log spending" }).click();
    await logEntry(page, { description: "Sample cash tip", amount: "75" });
    await expect(page.getByTestId("event-total")).toHaveText("$575");

    await page.getByRole("button", { name: "Delete Sample cash tip" }).click();

    await expect(page.getByTestId("event-total")).toHaveText("$500");
    await expect(itemRows(page)).toHaveCount(1);
  });

  test("an incomplete entry names what is missing and adds nothing", async ({
    page,
  }, testInfo) => {
    await startWithEvent(page);
    await page.getByRole("button", { name: "Log spending" }).click();

    await logEntry(page, { description: "", amount: "10" });
    await expect(page.getByRole("alert")).toContainText(/description/i);
    await page.screenshot({ path: testInfo.outputPath("entry-error.png") });

    await logEntry(page, { date: "", description: "Sample tip", amount: "10" });
    await expect(page.getByRole("alert")).toContainText(/date/i);

    await logEntry(page, { description: "Sample tip", amount: "0" });
    await expect(page.getByRole("alert")).toContainText(/amount/i);

    await logEntry(page, { description: "Sample tip", amount: "abc" });
    await expect(page.getByRole("alert")).toContainText(/amount/i);

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(itemRows(page)).toHaveCount(0);
    await expect(page.getByTestId("event-total")).toHaveText("$0");
  });

  test("hand-logged entries are still there after reloading the page", async ({
    page,
  }) => {
    await startWithEvent(page);
    await page.getByRole("button", { name: "Log spending" }).click();
    await logEntry(page, { description: "Sample cash tip", amount: "75" });
    await expect(itemRows(page)).toHaveCount(1);
    await page.reload();
    await openEvent(page, "Wedding");

    await expect(itemRows(page)).toHaveCount(1);
    await expect(page.getByTestId("event-total")).toHaveText("$75");
  });
});

test.describe("Keep events separate from net worth", () => {
  test("creating events, tagging and logging leave Overview and Accounts unchanged", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");
    await importTransactionsFixture(page, "transactions-valid.csv");

    await page.getByRole("tab", { name: "Overview" }).click();
    const figureBefore = await page.getByTestId("net-worth-figure").innerText();
    const rowsBefore = await (await openAccounts(page)).allInnerTexts();

    await createEvent(page, "Wedding");
    await openEvent(page, "Wedding");
    await tag(page, "Sample Venue", "Sample Grocery");
    await page.getByRole("button", { name: "Log spending" }).click();
    await logEntry(page, { description: "Sample cash tip", amount: "75" });

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("net-worth-figure")).toHaveText(figureBefore);
    await page.screenshot({
      path: testInfo.outputPath("overview-unchanged.png"),
    });
    const rowsAfter = await (await openAccounts(page)).allInnerTexts();
    expect(rowsAfter).toEqual(rowsBefore);
  });
});

test.describe("A long table of transactions stays reachable", () => {
  async function openLongPicker(page: Page) {
    await page.goto("/");
    await seedEventData(page, {
      transactions: Array.from({ length: 40 }, (_, index) => ({
        id: `txn-${String(index + 1).padStart(4, "0")}`,
        amountCents: -(1000 + index * 100),
        description: `Sample Purchase ${String(index + 1).padStart(2, "0")}`,
        date: `2026-02-${String((index % 27) + 1).padStart(2, "0")}`,
      })),
      events: [{ id: "e-wedding", name: "Wedding" }],
    });
    await page.getByRole("tab", { name: "Events" }).click();
    await page
      .getByRole("list", { name: "Events" })
      .getByRole("button")
      .click();
    await page.getByRole("button", { name: "Add transactions" }).click();
  }

  test("shows column headings and scrolls inside the table", async ({
    page,
  }) => {
    await openLongPicker(page);

    const table = page.getByRole("table", { name: "Transactions to add" });
    await expect(
      table.getByRole("columnheader", { name: "Date" }),
    ).toBeVisible();
    await expect(
      table.getByRole("columnheader", { name: "Description" }),
    ).toBeVisible();
    await expect(
      table.getByRole("columnheader", { name: "Account" }),
    ).toBeVisible();
    await expect(
      table.getByRole("columnheader", { name: "Amount" }),
    ).toBeVisible();

    const scroller = page.getByTestId("picker-scroll");
    const canScroll = await scroller.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    );
    expect(canScroll).toBe(true);

    await scroller.evaluate((element) => element.scrollTo(0, 100000));
    await expect(
      table.getByRole("columnheader", { name: "Amount" }),
    ).toBeInViewport();
    await expect(
      table.getByRole("row", { name: /Sample Purchase 01/ }),
    ).toBeVisible();
  });

  test("the buttons are on screen without scrolling the page, and a selection can be added", async ({
    page,
  }, testInfo) => {
    await openLongPicker(page);
    await page.screenshot({
      path: testInfo.outputPath("long-picker.png"),
      fullPage: true,
    });

    const add = page.getByRole("button", { name: /^Add selected/ });
    await page
      .getByRole("table", { name: "Transactions to add" })
      .getByRole("row", { name: /Sample Purchase 40/ })
      .getByRole("checkbox")
      .check();
    await expect(add).toBeInViewport();
    await add.click();

    await expect(page.getByTestId("event-total")).toHaveText("$49");
  });
});
