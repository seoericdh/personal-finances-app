import type { Page } from "@playwright/test";

export type SeedTransaction = {
  id: string;
  amountCents: number;
  description?: string;
  account?: string;
  date?: string;
};

export type SeedEvent = {
  id: string;
  name: string;
  budgetCents?: number | null;
};

export type SeedManualEntry = {
  id: string;
  eventId: string;
  amountCents: number;
  description?: string;
  date?: string;
};

export type SeedData = {
  transactions?: SeedTransaction[];
  events?: SeedEvent[];
  tags?: Array<{ transactionId: string; eventId: string }>;
  manualEntries?: SeedManualEntry[];
};

export async function seedEventData(page: Page, data: SeedData) {
  const prepared = {
    transactions: (data.transactions ?? []).map((item) => ({
      id: item.id,
      date: item.date ?? "2026-03-01",
      description: item.description ?? "Sample Venue",
      category: "",
      amountCents: item.amountCents,
      account: item.account ?? "Test Checking",
    })),
    events: (data.events ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      budgetCents: item.budgetCents ?? null,
    })),
    eventTags: data.tags ?? [],
    manualEntries: (data.manualEntries ?? []).map((item) => ({
      id: item.id,
      eventId: item.eventId,
      date: item.date ?? "2026-03-08",
      description: item.description ?? "Sample cash tip",
      amountCents: item.amountCents,
    })),
  };

  await page.evaluate(
    (stores) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open("personal-finances", 2);
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const names = Object.keys(stores);
          const transaction = database.transaction(names, "readwrite");
          for (const [name, items] of Object.entries(stores)) {
            const store = transaction.objectStore(name);
            for (const item of items) {
              store.put(item);
            }
          }
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    prepared,
  );
  await page.reload();
}

export async function countStored(page: Page, storeName: string) {
  return page.evaluate(
    (name) =>
      new Promise<number>((resolve, reject) => {
        const opening = indexedDB.open("personal-finances", 2);
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const request = database
            .transaction(name, "readonly")
            .objectStore(name)
            .count();
          request.onsuccess = () => {
            database.close();
            resolve(request.result);
          };
          request.onerror = () => reject(request.error);
        };
      }),
    storeName,
  );
}
