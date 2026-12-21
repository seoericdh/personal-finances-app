import type { Transaction } from "../transactions/types";
import type {
  EventSummary,
  EventTag,
  ManualEntry,
  SpendingEvent,
} from "./types";

function withoutNegativeZero(cents: number): number {
  return cents === 0 ? 0 : cents;
}

export function summarizeEvent(
  event: SpendingEvent,
  transactions: Transaction[],
  tags: EventTag[],
  manualEntries: ManualEntry[],
): EventSummary {
  const amountById = new Map(
    transactions.map((transaction) => [
      transaction.id,
      transaction.amountCents,
    ]),
  );

  let sumCents = 0;
  let missingTransactionCount = 0;
  for (const tag of tags) {
    if (tag.eventId !== event.id) {
      continue;
    }
    const amountCents = amountById.get(tag.transactionId);
    if (amountCents === undefined) {
      missingTransactionCount += 1;
    } else {
      sumCents += amountCents;
    }
  }
  for (const entry of manualEntries) {
    if (entry.eventId === event.id) {
      sumCents += entry.amountCents;
    }
  }

  const totalCents = withoutNegativeZero(-sumCents);
  const budget =
    event.budgetCents === null
      ? null
      : {
          budgetCents: event.budgetCents,
          remainingCents: withoutNegativeZero(event.budgetCents - totalCents),
        };

  return { totalCents, missingTransactionCount, budget };
}
