export type SpendingEvent = {
  id: string;
  name: string;
  budgetCents: number | null;
};

export type EventTag = {
  transactionId: string;
  eventId: string;
};

export type ManualEntry = {
  id: string;
  eventId: string;
  date: string;
  description: string;
  amountCents: number;
};

export type EventBudgetStatus = {
  budgetCents: number;
  remainingCents: number;
};

export type EventSummary = {
  totalCents: number;
  missingTransactionCount: number;
  budget: EventBudgetStatus | null;
};
