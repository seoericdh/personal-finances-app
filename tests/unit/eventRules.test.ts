import { expect, test } from "vitest";
import {
  checkBudget,
  checkEventName,
  checkManualEntry,
} from "../../src/events/eventRules";
import type { SpendingEvent } from "../../src/events/types";

const events: SpendingEvent[] = [
  { id: "e1", name: "Wedding", budgetCents: null },
  { id: "e2", name: "Honeymoon", budgetCents: null },
];

test("accepts a new name and trims it", () => {
  expect(checkEventName("  Baby shower ", events)).toEqual({
    ok: true,
    name: "Baby shower",
  });
});

test("rejects a blank name", () => {
  const result = checkEventName("   ", events);

  expect(result.ok).toBe(false);
  expect(result.ok === false && result.error).toMatch(/name/i);
});

test("rejects a name that another event has, ignoring capitals", () => {
  const result = checkEventName("wedding", events);

  expect(result.ok).toBe(false);
  expect(result.ok === false && result.error).toMatch(/already/i);
});

test("allows an event to keep its own name with different capitals when renaming", () => {
  expect(checkEventName("WEDDING", events, "e1")).toEqual({
    ok: true,
    name: "WEDDING",
  });
});

test("rejects renaming to another event's name", () => {
  expect(checkEventName("Honeymoon", events, "e1").ok).toBe(false);
});

test.each([
  ["25000", 2500000],
  ["$25,000", 2500000],
  [" 1 ", 100],
])("reads the budget %s as whole dollars", (text, cents) => {
  expect(checkBudget(text)).toEqual({ ok: true, budgetCents: cents });
});

test.each(["0", "-5", "abc", "", "12.50", "$0"])(
  "rejects the budget %j",
  (text) => {
    const result = checkBudget(text);

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error).toMatch(/above zero/i);
  },
);

const validEntry = {
  date: "2026-03-08",
  description: "Sample cash tip",
  amountText: "75.00",
  kind: "spending" as const,
};

test("a spending entry is stored as a negative amount", () => {
  expect(checkManualEntry(validEntry)).toEqual({
    ok: true,
    date: "2026-03-08",
    description: "Sample cash tip",
    amountCents: -7500,
  });
});

test("a refund entry is stored as a positive amount", () => {
  const result = checkManualEntry({ ...validEntry, kind: "refund" });

  expect(result.ok && result.amountCents).toBe(7500);
});

test("reads dollars with a dollar sign, commas and cents", () => {
  const result = checkManualEntry({ ...validEntry, amountText: "$1,234.56" });

  expect(result.ok && result.amountCents).toBe(-123456);
});

test("trims the description", () => {
  const result = checkManualEntry({ ...validEntry, description: "  Tip  " });

  expect(result.ok && result.description).toBe("Tip");
});

test("names a missing description", () => {
  const result = checkManualEntry({ ...validEntry, description: "  " });

  expect(result.ok).toBe(false);
  expect(result.ok === false && result.error).toMatch(/description/i);
});

test.each(["", "2026-13-45", "not a date"])("names a bad date %j", (date) => {
  const result = checkManualEntry({ ...validEntry, date });

  expect(result.ok).toBe(false);
  expect(result.ok === false && result.error).toMatch(/date/i);
});

test.each(["", "0", "-5", "abc", "$0.00"])(
  "names a bad amount %j",
  (amountText) => {
    const result = checkManualEntry({ ...validEntry, amountText });

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error).toMatch(/amount/i);
  },
);
