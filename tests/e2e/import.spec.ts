import { expect, test } from "./fixtures";
import {
  accountRow,
  dollars,
  expectImportResult,
  importFixture,
  onDate,
  openAccounts,
} from "./helpers";

test.describe("Import balances from a file", () => {
  test("a valid file adds its three accounts, and extra columns cause no error", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");

    await expect(page.getByRole("alert")).toHaveCount(0);
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });
    await page.screenshot({ path: testInfo.outputPath("import-result.png") });

    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await page.screenshot({ path: testInfo.outputPath("accounts-list.png") });
    await expect(accountRow(page, "Test Checking")).toContainText(
      dollars(5000),
    );
    await expect(accountRow(page, "Test Brokerage")).toContainText(
      dollars(20000),
    );
    await expect(accountRow(page, "Test Card")).toContainText(dollars(1500));
  });

  test("dates and amounts are read the way Tiller writes them, and shown in whole dollars", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "formats.csv");

    await openAccounts(page);
    const row = accountRow(page, "Format Account");
    await expect(row).toContainText("$1,235");
    await expect(row).toContainText(onDate("Mar", 19));
  });
});

test.describe("Avoid duplicate balances", () => {
  test("importing the same file twice adds nothing", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");
    await importFixture(page, "valid-three-accounts.csv");

    await expectImportResult(page, { added: 0, updated: 0, unchanged: 3 });
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await expect(accountRow(page, "Test Checking")).toContainText(
      dollars(5000),
    );
  });

  test("rows repeated within one file are stored once", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "repeated-rows.csv");

    await expectImportResult(page, { added: 9, updated: 0, unchanged: 5 });
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(9);
  });

  test("repeated rows with different amounts keep the largest", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "conflicting-amounts.csv");

    await expectImportResult(page, { added: 1, updated: 0, unchanged: 1 });
    await openAccounts(page);
    const row = accountRow(page, "Test Checking");
    await expect(row).toContainText(dollars(1000));
    await expect(row).not.toContainText(dollars(900));
  });
});

test.describe("Update corrected balances", () => {
  test("a corrected past balance is counted as updated", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "corrected-before.csv");
    await expectImportResult(page, { added: 2, updated: 0, unchanged: 0 });

    await importFixture(page, "corrected-after.csv");

    await expectImportResult(page, { added: 0, updated: 1, unchanged: 1 });
    await openAccounts(page);
    const row = accountRow(page, "Test Checking");
    await expect(row).toContainText(dollars(1200));
    await expect(row).toContainText(onDate("Mar", 12));
  });
});

test.describe("Reject unusable files", () => {
  test("a missing Balance column is named, and existing data is unchanged", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");

    await importFixture(page, "missing-balance-column.csv");

    await expect(page.getByRole("alert")).toContainText("Balance");
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await expect(accountRow(page, "Test Checking")).toContainText(
      dollars(5000),
    );
  });

  test("a row with an invalid balance is named, and nothing from the file is saved", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");

    await importFixture(page, "invalid-balance-row.csv");

    await expect(page.getByRole("alert")).toContainText(/row 3/i);
    await expect(page.getByRole("alert")).toContainText(/balance/i);
    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
    await expect(accountRow(page, "Test Savings")).toHaveCount(0);
  });
});

test.describe("Report the import result", () => {
  test("new, corrected and existing balances are counted separately", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "mixed-result-existing.csv");
    await expectImportResult(page, { added: 40, updated: 0, unchanged: 0 });

    await importFixture(page, "mixed-result-update.csv");

    await expectImportResult(page, { added: 12, updated: 1, unchanged: 39 });
  });
});

test.describe("Place each balance on the user's day", () => {
  test("an evening balance listed as the next day counts as that evening", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "time-zone-days.csv");

    await openAccounts(page);
    const row = accountRow(page, "Evening Account");
    await expect(row).toContainText(onDate("Mar", 18));
    await expect(row).not.toContainText(onDate("Mar", 19));
  });

  test("a daytime balance stays on its listed date", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "time-zone-days.csv");

    await openAccounts(page);
    await expect(accountRow(page, "Daytime Account")).toContainText(
      onDate("Mar", 19),
    );
  });

  test("a balance with no time stays on its listed date", async ({ page }) => {
    await page.goto("/");
    await importFixture(page, "time-zone-days.csv");

    await openAccounts(page);
    await expect(accountRow(page, "Manual Account")).toContainText(
      onDate("Mar", 19),
    );
  });
});

test.describe("Saved balances", () => {
  test("imported balances are still there after reloading the page", async ({
    page,
  }) => {
    await page.goto("/");
    await importFixture(page, "valid-three-accounts.csv");
    await expectImportResult(page, { added: 3, updated: 0, unchanged: 0 });

    await page.reload();

    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(3);
  });
});
