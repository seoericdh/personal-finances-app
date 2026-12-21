import { expect, test } from "./fixtures";
import { fixturePath, importFixture, openAccounts } from "./helpers";

async function importTransactions(
  page: import("@playwright/test").Page,
  fileName: string,
) {
  await page.getByRole("tab", { name: "Import" }).click();
  await page
    .getByLabel("Choose transactions file")
    .setInputFiles(fixturePath(fileName));
}

async function expectTransactionResult(
  page: import("@playwright/test").Page,
  counts: { added: number; updated: number; unchanged: number },
) {
  const result = page.getByTestId("transactions-result");
  await expect(result.getByTestId("transactions-added")).toHaveText(
    String(counts.added),
  );
  await expect(result.getByTestId("transactions-updated")).toHaveText(
    String(counts.updated),
  );
  await expect(result.getByTestId("transactions-unchanged")).toHaveText(
    String(counts.unchanged),
  );
}

test.describe("Import transactions from a file", () => {
  test("a valid file adds its five transactions, and extra columns cause no error", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");

    await expect(page.getByRole("alert")).toHaveCount(0);
    await expectTransactionResult(page, { added: 5, updated: 0, unchanged: 0 });
    await page.screenshot({
      path: testInfo.outputPath("transactions-result.png"),
    });
  });

  test("a file with a two-digit year and brackets for spending is accepted", async ({
    page,
  }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-two-digit-year.csv");
    await expectTransactionResult(page, { added: 1, updated: 0, unchanged: 0 });

    await importTransactions(page, "transactions-negative-formats.csv");
    await expectTransactionResult(page, { added: 2, updated: 0, unchanged: 0 });
  });

  test("a file with no Transaction ID column shows an error and saves nothing", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importTransactions(page, "transactions-missing-id-column.csv");

    await expect(page.getByRole("alert")).toContainText("Transaction ID");
    await page.screenshot({
      path: testInfo.outputPath("transactions-missing-column.png"),
    });

    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 5, updated: 0, unchanged: 0 });
  });

  test("a balances file chosen as transactions names the missing columns", async ({
    page,
  }) => {
    await page.goto("/");
    await importTransactions(page, "valid-three-accounts.csv");

    const alert = page.getByRole("alert");
    await expect(alert).toContainText("Description");
    await expect(alert).toContainText("Transaction ID");
  });

  test("a row with an amount that is not a number names the row and saves nothing", async ({
    page,
  }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-bad-amount.csv");

    await expect(page.getByRole("alert")).toContainText("Row 3");

    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 5, updated: 0, unchanged: 0 });
  });
});

test.describe("Avoid duplicate transactions", () => {
  test("importing the same file twice adds nothing", async ({ page }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");
    await importTransactions(page, "transactions-valid.csv");

    await expectTransactionResult(page, { added: 0, updated: 0, unchanged: 5 });
  });

  test("a second file that repeats three and adds two reports exactly that", async ({
    page,
  }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");
    await importTransactions(page, "transactions-overlap.csv");

    await expectTransactionResult(page, { added: 2, updated: 0, unchanged: 3 });
  });

  test("two rows with the same ID are one transaction", async ({ page }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-repeated-id.csv");

    await expectTransactionResult(page, { added: 1, updated: 0, unchanged: 1 });
  });

  test("saved transactions are still there after reloading the page", async ({
    page,
  }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 5, updated: 0, unchanged: 0 });
    await page.reload();

    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 0, updated: 0, unchanged: 5 });
  });
});

test.describe("Update corrected transactions", () => {
  test("a corrected amount is reported as updated", async ({ page }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");
    await importTransactions(page, "transactions-corrected.csv");

    await expectTransactionResult(page, { added: 0, updated: 1, unchanged: 4 });
  });
});

test.describe("Keep transactions that disappear from the file", () => {
  test("a shorter file removes nothing, and the missing rows still count as saved", async ({
    page,
  }) => {
    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");
    await importTransactions(page, "transactions-shorter.csv");
    await expectTransactionResult(page, { added: 0, updated: 0, unchanged: 3 });

    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 0, updated: 0, unchanged: 5 });
  });
});

test.describe("Keep transactions on this computer", () => {
  test("importing transactions makes no request to any other address", async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on("request", (request) => requested.push(request.url()));

    await page.goto("/");
    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 5, updated: 0, unchanged: 0 });

    const outside = requested.filter((url) => {
      const address = new URL(url);
      return (
        !["data:", "blob:", "about:"].includes(address.protocol) &&
        address.host !== "localhost:5173"
      );
    });
    expect(outside).toEqual([]);
  });
});

test.describe("Keep saved balances when storage is upgraded", () => {
  test("balances saved before this change are intact and transactions can be imported", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const deletion = indexedDB.deleteDatabase("personal-finances");
          deletion.onerror = () => reject(deletion.error);
          deletion.onsuccess = () => {
            const opening = indexedDB.open("personal-finances", 1);
            opening.onupgradeneeded = () => {
              opening.result.createObjectStore("balances", {
                keyPath: "key",
              });
            };
            opening.onerror = () => reject(opening.error);
            opening.onsuccess = () => {
              const database = opening.result;
              const transaction = database.transaction("balances", "readwrite");
              transaction.objectStore("balances").put({
                key: "acct-old|date:2026-03-18",
                accountId: "acct-old",
                accountName: "Old Checking",
                institution: "Sample Bank",
                type: "checking",
                accountClass: "Asset",
                moment: { kind: "date", date: "2026-03-18" },
                amountCents: 765400,
              });
              transaction.oncomplete = () => {
                database.close();
                resolve();
              };
              transaction.onerror = () => reject(transaction.error);
            };
          };
        }),
    );
    await page.evaluate(() =>
      window.localStorage.setItem(
        "personal-finances:google-sheets-sync",
        JSON.stringify({
          spreadsheetId: "1TestSheetIdExample0001",
          lastSyncedAt: null,
        }),
      ),
    );
    await page.reload();

    const rows = await openAccounts(page);
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Old Checking");
    await expect(rows.first()).toContainText("$7,654");
    await page.getByRole("tab", { name: "Import" }).click();
    await expect(page.getByTestId("connected-sheet-id")).toHaveText(
      "1TestSheetIdExample0001",
    );

    await importTransactions(page, "transactions-valid.csv");
    await expectTransactionResult(page, { added: 5, updated: 0, unchanged: 0 });
    await page.screenshot({
      path: testInfo.outputPath("after-upgrade.png"),
    });

    await importFixture(page, "valid-three-accounts.csv");
    const afterRows = await openAccounts(page);
    await expect(afterRows).toHaveCount(4);
  });
});
