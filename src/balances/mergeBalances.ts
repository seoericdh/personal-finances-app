import type { Balance, ImportCounts } from "./types";

type MergeResult = {
  balances: Balance[];
  counts: ImportCounts;
};

export function mergeBalances(
  stored: Balance[],
  incoming: Balance[],
): MergeResult {
  const largestByKey = new Map<string, Balance>();
  let repeatedRows = 0;
  for (const balance of incoming) {
    const seen = largestByKey.get(balance.key);
    if (!seen) {
      largestByKey.set(balance.key, balance);
      continue;
    }
    repeatedRows += 1;
    if (balance.amountCents > seen.amountCents) {
      largestByKey.set(balance.key, balance);
    }
  }

  const merged = new Map(stored.map((balance) => [balance.key, balance]));
  const counts: ImportCounts = {
    added: 0,
    updated: 0,
    unchanged: repeatedRows,
  };

  for (const balance of largestByKey.values()) {
    const existing = merged.get(balance.key);
    if (!existing) {
      counts.added += 1;
    } else if (existing.amountCents !== balance.amountCents) {
      counts.updated += 1;
    } else {
      counts.unchanged += 1;
      continue;
    }
    merged.set(balance.key, balance);
  }

  return { balances: [...merged.values()], counts };
}
