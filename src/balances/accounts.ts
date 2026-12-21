import { daysBetween, localDay, localMoment, type LocalMoment } from "./days";
import type { Balance } from "./types";

const OUT_OF_DATE_AFTER_DAYS = 7;

export type AccountSummary = {
  accountId: string;
  name: string;
  institution: string;
  kind: "credit-card" | "other";
  classification: "asset" | "liability" | "unclassified";
  balanceCents: number;
  balanceDay: string;
  isOutOfDate: boolean;
};

type Options = {
  today: Date;
  timeZone: string;
};

type Candidate = {
  balance: Balance;
  when: LocalMoment;
};

function isLater(first: LocalMoment, second: LocalMoment) {
  if (first.day !== second.day) {
    return first.day > second.day;
  }
  return first.minuteOfDay > second.minuteOfDay;
}

function classify(accountClass: string): AccountSummary["classification"] {
  const normalized = accountClass.trim().toLowerCase();
  if (normalized === "asset" || normalized === "liability") {
    return normalized;
  }
  return "unclassified";
}

export function listAccounts(
  balances: Balance[],
  { today, timeZone }: Options,
): AccountSummary[] {
  const todayDay = localDay(today, timeZone);
  const latestByAccount = new Map<string, Candidate>();

  for (const balance of balances) {
    const when = localMoment(balance.moment, timeZone);
    if (when.day > todayDay) {
      continue;
    }
    const latest = latestByAccount.get(balance.accountId);
    if (!latest || isLater(when, latest.when)) {
      latestByAccount.set(balance.accountId, { balance, when });
    }
  }

  return [...latestByAccount.values()]
    .map(({ balance, when }): AccountSummary => ({
      accountId: balance.accountId,
      name: balance.accountName,
      institution: balance.institution,
      kind:
        balance.type.trim().toLowerCase() === "credit card"
          ? "credit-card"
          : "other",
      classification: classify(balance.accountClass),
      balanceCents: balance.amountCents,
      balanceDay: when.day,
      isOutOfDate: daysBetween(when.day, todayDay) > OUT_OF_DATE_AFTER_DAYS,
    }))
    .sort((first, second) => first.name.localeCompare(second.name));
}
