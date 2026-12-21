import type { AccountSummary } from "./accounts";
import { formatMoney } from "./money";

export function formatAccountBalance(
  account: Pick<AccountSummary, "kind" | "balanceCents">,
): string {
  if (account.kind === "credit-card") {
    if (account.balanceCents === 0) {
      return "No balance";
    }
    const label = account.balanceCents < 0 ? "credit" : "owed";
    return `${formatMoney(Math.abs(account.balanceCents))} ${label}`;
  }
  return formatMoney(account.balanceCents);
}

export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatMonthName(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "long",
  });
}
