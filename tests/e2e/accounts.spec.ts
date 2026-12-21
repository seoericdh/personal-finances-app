import { expect, test } from "./fixtures";
import {
  accountRow,
  dollars,
  expectImportResult,
  importFixture,
  onDate,
  openAccounts,
} from "./helpers";

test.describe("List accounts", () => {
  test("each account shows its name, institution, latest balance and balance date", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");

    await openAccounts(page);

    const checking = accountRow(page, "Test Checking");
    await expect(checking).toContainText("Sample Bank");
    await expect(checking).toContainText(dollars(5000));
    await expect(checking).toContainText(onDate("Mar", 18));

    const brokerage = accountRow(page, "Test Brokerage");
    await expect(brokerage).toContainText("Sample Brokerage");
    await expect(brokerage).toContainText(dollars(20000));
    await expect(brokerage).toContainText(onDate("Mar", 18));

    await expect(accountRow(page, "Test Card")).toContainText("Sample Card Co");

    for (const name of ["Test Checking", "Test Brokerage", "Test Card"]) {
      await expect(accountRow(page, name)).not.toContainText(
        /needs attention|out of date/i,
      );
    }
  });
});

test.describe("Label credit card balances", () => {
  test("money owed is shown as owed, without a minus sign", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "cards.csv");

    await openAccounts(page);

    await expect(accountRow(page, "Owed Card")).toContainText(
      /\$1,500(\.00)? owed/,
    );
  });

  test("an overpaid card is shown as a credit, without a minus sign", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "cards.csv");

    await openAccounts(page);

    const row = accountRow(page, "Overpaid Card");
    await expect(row).toContainText(/\$50(\.00)? credit/);
    await expect(row).not.toContainText("-");
  });
});

test.describe("Show cards with nothing owed", () => {
  test("a credit card with a zero balance shows no balance", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "cards.csv");

    await openAccounts(page);

    const row = accountRow(page, "Paid Off Card");
    await expect(row).toContainText(/no balance/i);
    await expect(row).not.toContainText("$0");
  });
});

test.describe("Flag unclassified accounts", () => {
  test("an account with a blank Class is flagged as needing attention", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "blank-class.csv");

    await openAccounts(page);

    await expect(accountRow(page, "Unclassified Account")).toContainText(
      /needs attention/i,
    );
  });

  test("fixing a blank Class in a later import clears the flag", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importFixture(page, "blank-class.csv");
    await openAccounts(page);
    await expect(accountRow(page, "Unclassified Account")).toContainText(
      /needs attention/i,
    );

    await importFixture(page, "blank-class-fixed.csv");
    await expectImportResult(page, { added: 0, updated: 1, unchanged: 0 });

    await openAccounts(page);
    await expect(accountRow(page, "Unclassified Account")).not.toContainText(
      /needs attention/i,
    );
    await page.screenshot({ path: testInfo.outputPath("class-fixed.png") });

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(page.getByTestId("net-worth-figure")).toContainText(
      dollars(800),
    );
    await expect(page.getByRole("tabpanel")).not.toContainText(/incomplete/i);
    await page.screenshot({
      path: testInfo.outputPath("overview-after-class-fix.png"),
    });
  });
});

test.describe("Flag out-of-date balances", () => {
  test("a balance 8 days old is flagged as out of date", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "balance-ages.csv");

    await openAccounts(page);

    await expect(accountRow(page, "Eight Days Old")).toContainText(
      /out of date/i,
    );
  });

  test("a balance exactly 7 days old is not flagged", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "balance-ages.csv");

    await openAccounts(page);

    await expect(accountRow(page, "Seven Days Old")).not.toContainText(
      /out of date/i,
    );
  });
});
