import type { Transaction, TransactionImportCounts } from "./types";

export type TransactionMergeResult = {
  transactions: Transaction[];
  counts: TransactionImportCounts;
};

function hasTransactionChanged(
  existing: Transaction,
  incoming: Transaction,
): boolean {
  return (
    existing.date !== incoming.date ||
    existing.description !== incoming.description ||
    existing.category !== incoming.category ||
    existing.amountCents !== incoming.amountCents ||
    existing.account !== incoming.account
  );
}

export function mergeTransactions(
  stored: Transaction[],
  incoming: Transaction[],
): TransactionMergeResult {
  const lastById = new Map<string, Transaction>();
  for (const transaction of incoming) {
    lastById.set(transaction.id, transaction);
  }
  const repeatedRows = incoming.length - lastById.size;

  const merged = new Map(
    stored.map((transaction) => [transaction.id, transaction]),
  );
  const counts: TransactionImportCounts = {
    added: 0,
    updated: 0,
    unchanged: repeatedRows,
  };

  for (const transaction of lastById.values()) {
    const existing = merged.get(transaction.id);
    if (!existing) {
      counts.added += 1;
    } else if (hasTransactionChanged(existing, transaction)) {
      counts.updated += 1;
    } else {
      counts.unchanged += 1;
      continue;
    }
    merged.set(transaction.id, transaction);
  }

  return { transactions: [...merged.values()], counts };
}
