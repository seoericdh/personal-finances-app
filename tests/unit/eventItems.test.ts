import { expect, test } from "vitest";
import {
  availableTransactions,
  listEventItems,
} from "../../src/events/eventItems";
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
  date: string,
  description = "Sample Venue",
): Transaction {
  return {
    id,
    date,
    description,
    category: "",
    amountCents,
    account: "Test Checking",
  };
}

function tag(transactionId: string, eventId = wedding.id): EventTag {
  return { transactionId, eventId };
}

function entry(
  id: string,
  amountCents: number,
  date: string,
  eventId = wedding.id,
): ManualEntry {
  return { id, eventId, date, description: "Sample cash tip", amountCents };
}

test("lists transactions and hand-logged entries together, newest first, with spending shown positive", () => {
  const transactions = [
    transaction("t1", -100000, "2026-03-01"),
    transaction("t2", 20000, "2026-03-05", "Sample refund"),
  ];

  const items = listEventItems(
    wedding,
    transactions,
    [tag("t1"), tag("t2")],
    [entry("m1", -5000, "2026-03-03")],
  );

  expect(items.map((item) => [item.id, item.displayCents])).toEqual([
    ["t2", -20000],
    ["m1", 5000],
    ["t1", 100000],
  ]);
  expect(items.map((item) => item.kind)).toEqual([
    "transaction",
    "manual",
    "transaction",
  ]);
});

test("shows a hand-logged refund as a negative amount", () => {
  const items = listEventItems(
    wedding,
    [],
    [],
    [entry("m1", 10000, "2026-03-03")],
  );

  expect(items[0]?.displayCents).toBe(-10000);
});

test("the displayed amounts add up to the total of the event", () => {
  const transactions = [
    transaction("t1", -100000, "2026-03-01"),
    transaction("t2", 20000, "2026-03-05"),
  ];

  const items = listEventItems(
    wedding,
    transactions,
    [tag("t1"), tag("t2")],
    [entry("m1", -5000, "2026-03-03")],
  );

  const sum = items.reduce((total, item) => total + item.displayCents, 0);
  expect(sum).toBe(85000);
});

test("leaves out other events' items and tagged transactions that are not imported", () => {
  const transactions = [
    transaction("t1", -1000, "2026-03-01"),
    transaction("t2", -2000, "2026-03-02"),
  ];

  const items = listEventItems(
    wedding,
    transactions,
    [tag("t1"), tag("t2", "event-honeymoon"), tag("t-missing")],
    [entry("m1", -500, "2026-03-03", "event-honeymoon")],
  );

  expect(items.map((item) => item.id)).toEqual(["t1"]);
});

test("puts items on the same day in a steady order", () => {
  const transactions = [
    transaction("t-b", -1000, "2026-03-01", "Sample B"),
    transaction("t-a", -1000, "2026-03-01", "Sample A"),
  ];

  const items = listEventItems(
    wedding,
    transactions,
    [tag("t-b"), tag("t-a")],
    [],
  );

  expect(items.map((item) => item.id)).toEqual(["t-a", "t-b"]);
});

test("offers only transactions that are not in an event, newest first", () => {
  const transactions = [
    transaction("t1", -1000, "2026-03-01"),
    transaction("t2", -2000, "2026-03-09"),
    transaction("t3", -3000, "2026-03-05"),
  ];

  const available = availableTransactions(
    transactions,
    [tag("t1", "event-honeymoon")],
    "",
  );

  expect(available.map((item) => item.id)).toEqual(["t2", "t3"]);
});

test("narrows the transactions by words in the description, ignoring capitals", () => {
  const transactions = [
    transaction("t1", -1000, "2026-03-01", "Sample Florist"),
    transaction("t2", -2000, "2026-03-02", "Sample Venue"),
    transaction("t3", -3000, "2026-03-03", "Sample Grocery"),
  ];

  const available = availableTransactions(transactions, [], "sample f");

  expect(available.map((item) => item.id)).toEqual(["t1"]);
});

test("a search with spaces around it still matches", () => {
  const transactions = [transaction("t1", -1000, "2026-03-01", "Sample Venue")];

  expect(availableTransactions(transactions, [], "  VENUE ")).toHaveLength(1);
  expect(availableTransactions(transactions, [], "bakery")).toHaveLength(0);
});
