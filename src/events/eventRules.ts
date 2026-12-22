import { parseAmount } from "../balances/money";
import type { SpendingEvent } from "./types";

export type NameCheck =
  { ok: true; name: string } | { ok: false; error: string };

export type BudgetCheck =
  { ok: true; budgetCents: number } | { ok: false; error: string };

const BUDGET_ERROR = "Enter the budget as a whole-dollar amount above zero.";

export function checkEventName(
  text: string,
  events: SpendingEvent[],
  ignoreEventId?: string,
): NameCheck {
  const name = text.trim();
  if (!name) {
    return { ok: false, error: "Enter a name for the event." };
  }
  const isTaken = events.some(
    (event) =>
      event.id !== ignoreEventId &&
      event.name.toLowerCase() === name.toLowerCase(),
  );
  if (isTaken) {
    return { ok: false, error: `An event named "${name}" already exists.` };
  }
  return { ok: true, name };
}

export function checkBudget(text: string): BudgetCheck {
  const budgetCents = parseAmount(text);
  if (budgetCents === null || budgetCents <= 0 || budgetCents % 100 !== 0) {
    return { ok: false, error: BUDGET_ERROR };
  }
  return { ok: true, budgetCents };
}

export type EntryKind = "spending" | "refund";

export type EntryInput = {
  date: string;
  description: string;
  amountText: string;
  kind: EntryKind;
};

export type EntryCheck =
  | { ok: true; date: string; description: string; amountCents: number }
  | { ok: false; error: string };

export function isRealDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const parsed = new Date(`${text}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(text)
  );
}

export function checkManualEntry(input: EntryInput): EntryCheck {
  const description = input.description.trim();
  if (!description) {
    return { ok: false, error: "Enter a description." };
  }
  if (!isRealDate(input.date)) {
    return { ok: false, error: "Enter a date." };
  }
  const cents = parseAmount(input.amountText);
  if (cents === null || cents <= 0) {
    return { ok: false, error: "Enter an amount above zero." };
  }
  return {
    ok: true,
    date: input.date,
    description,
    amountCents: input.kind === "spending" ? -cents : cents,
  };
}
