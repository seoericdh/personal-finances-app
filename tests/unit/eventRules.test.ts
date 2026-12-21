import { expect, test } from "vitest";
import { checkBudget, checkEventName } from "../../src/events/eventRules";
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
