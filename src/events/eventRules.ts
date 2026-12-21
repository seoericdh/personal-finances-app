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
