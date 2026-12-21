import type { Transaction } from "../transactions/types";
import type { EventTag, ManualEntry, SpendingEvent } from "./types";

export type EventItem = {
  kind: "transaction" | "manual";
  id: string;
  date: string;
  description: string;
  account: string;
  displayCents: number;
};

function asSpendingPositive(amountCents: number): number {
  return amountCents === 0 ? 0 : -amountCents;
}

function newestFirst(
  a: { date: string; description: string; id: string },
  b: { date: string; description: string; id: string },
): number {
  return (
    b.date.localeCompare(a.date) ||
    a.description.localeCompare(b.description) ||
    a.id.localeCompare(b.id)
  );
}

export function listEventItems(
  event: SpendingEvent,
  transactions: Transaction[],
  tags: EventTag[],
  manualEntries: ManualEntry[],
): EventItem[] {
  const transactionsById = new Map(
    transactions.map((transaction) => [transaction.id, transaction]),
  );

  const items: EventItem[] = [];
  for (const tag of tags) {
    const transaction = transactionsById.get(tag.transactionId);
    if (tag.eventId === event.id && transaction) {
      items.push({
        kind: "transaction",
        id: transaction.id,
        date: transaction.date,
        description: transaction.description,
        account: transaction.account,
        displayCents: asSpendingPositive(transaction.amountCents),
      });
    }
  }
  for (const entry of manualEntries) {
    if (entry.eventId === event.id) {
      items.push({
        kind: "manual",
        id: entry.id,
        date: entry.date,
        description: entry.description,
        account: "",
        displayCents: asSpendingPositive(entry.amountCents),
      });
    }
  }
  return items.sort(newestFirst);
}

export function availableTransactions(
  transactions: Transaction[],
  tags: EventTag[],
  searchText: string,
): Transaction[] {
  const taggedIds = new Set(tags.map((tag) => tag.transactionId));
  const words = searchText.trim().toLowerCase();
  return transactions
    .filter((transaction) => !taggedIds.has(transaction.id))
    .filter((transaction) =>
      transaction.description.toLowerCase().includes(words),
    )
    .sort((a, b) =>
      newestFirst(
        { date: a.date, description: a.description, id: a.id },
        { date: b.date, description: b.description, id: b.id },
      ),
    );
}
