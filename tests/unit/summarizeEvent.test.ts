import { expect, test } from "vitest";
import { summarizeEvent } from "../../src/events/summarizeEvent";
import type {
  EventTag,
  ManualEntry,
  SpendingEvent,
} from "../../src/events/types";
import type { Transaction } from "../../src/transactions/types";

const wedding: SpendingEvent = {
  id: "event-wedding",
  name: "Wedding",
  budgetCents: null,
};

function transaction(
  id: string,
  amountCents: number,
  account = "Test Checking",
): Transaction {
  return {
    id,
    date: "2026-03-01",
    description: "Sample Venue",
    category: "",
    amountCents,
    account,
  };
}

function tag(transactionId: string, eventId = wedding.id): EventTag {
  return { transactionId, eventId };
}

function entry(amountCents: number, eventId = wedding.id): ManualEntry {
  return {
    id: `entry-${amountCents}`,
    eventId,
    date: "2026-03-08",
    description: "Sample cash tip",
    amountCents,
  };
}

function summarize(
  transactions: Transaction[],
  tags: EventTag[],
  manualEntries: ManualEntry[] = [],
  event: SpendingEvent = wedding,
) {
  return summarizeEvent(event, transactions, tags, manualEntries);
}

test("an event with nothing in it has a total of zero", () => {
  const summary = summarize([], []);

  expect(summary.totalCents).toBe(0);
  expect(summary.missingTransactionCount).toBe(0);
  expect(summary.budget).toBeNull();
});

test("adds up tagged spending and shows it as a positive total", () => {
  const transactions = [
    transaction("t1", -120000),
    transaction("t2", -30050),
    transaction("t3", -9950),
  ];

  const summary = summarize(transactions, [tag("t1"), tag("t2"), tag("t3")]);

  expect(summary.totalCents).toBe(160000);
});

test("counts spending from every account, so two people's spending is added", () => {
  const transactions = [
    transaction("t1", -40000, "Test Card"),
    transaction("t2", -60000, "Partner Card"),
  ];

  const summary = summarize(transactions, [tag("t1"), tag("t2")]);

  expect(summary.totalCents).toBe(100000);
});

test("a refund reduces the total", () => {
  const transactions = [transaction("t1", -100000), transaction("t2", 20000)];

  const summary = summarize(transactions, [tag("t1"), tag("t2")]);

  expect(summary.totalCents).toBe(80000);
});

test("a returned deposit brings the total back to zero, not minus zero", () => {
  const transactions = [transaction("t1", -50000), transaction("t2", 50000)];

  const summary = summarize(transactions, [tag("t1"), tag("t2")]);

  expect(Object.is(summary.totalCents, 0)).toBe(true);
});

test("refunds larger than spending give a negative total", () => {
  const summary = summarize([transaction("t1", 5000)], [tag("t1")]);

  expect(summary.totalCents).toBe(-5000);
});

test("hand-logged spending adds to the total", () => {
  const summary = summarize(
    [transaction("t1", -100000)],
    [tag("t1")],
    [entry(-7500)],
  );

  expect(summary.totalCents).toBe(107500);
});

test("a hand-logged refund reduces the total", () => {
  const summary = summarize(
    [transaction("t1", -100000)],
    [tag("t1")],
    [entry(10000)],
  );

  expect(summary.totalCents).toBe(90000);
});

test("ignores transactions and hand-logged entries that belong to another event", () => {
  const transactions = [transaction("t1", -1000), transaction("t2", -9000)];

  const summary = summarize(
    transactions,
    [tag("t1"), tag("t2", "event-honeymoon")],
    [entry(-500), entry(-4000, "event-honeymoon")],
  );

  expect(summary.totalCents).toBe(1500);
});

test("counts only imported transactions and reports how many tagged ones are missing", () => {
  const transactions = [
    transaction("t1", -10000),
    transaction("t2", -20000),
    transaction("t3", -30000),
  ];

  const summary = summarize(transactions, [
    tag("t1"),
    tag("t2"),
    tag("t3"),
    tag("t4"),
  ]);

  expect(summary.totalCents).toBe(60000);
  expect(summary.missingTransactionCount).toBe(1);
});

test("shows what is left under the budget", () => {
  const summary = summarize([transaction("t1", -1800000)], [tag("t1")], [], {
    ...wedding,
    budgetCents: 2500000,
  });

  expect(summary.budget).toEqual({
    budgetCents: 2500000,
    remainingCents: 700000,
  });
});

test("shows how far over the budget the total is", () => {
  const summary = summarize([transaction("t1", -2650000)], [tag("t1")], [], {
    ...wedding,
    budgetCents: 2500000,
  });

  expect(summary.budget).toEqual({
    budgetCents: 2500000,
    remainingCents: -150000,
  });
});

test("exactly at the budget leaves nothing", () => {
  const summary = summarize([transaction("t1", -2500000)], [tag("t1")], [], {
    ...wedding,
    budgetCents: 2500000,
  });

  expect(summary.budget?.remainingCents).toBe(0);
  expect(Object.is(summary.budget?.remainingCents, 0)).toBe(true);
});

test("an event with no budget has no budget status", () => {
  const summary = summarize([transaction("t1", -1000)], [tag("t1")]);

  expect(summary.budget).toBeNull();
});
