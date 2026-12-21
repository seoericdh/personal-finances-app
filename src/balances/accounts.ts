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

const CREDIT_CARD_TYPES = new Set(["credit card", "credit"]);

function isCreditCardType(type: string) {
  return CREDIT_CARD_TYPES.has(type.trim().toLowerCase());
}

function classify(accountClass: string): AccountSummary["classification"] {
  const normalized = accountClass.trim().toLowerCase();
  if (normalized === "asset" || normalized === "liability") {
    return normalized;
  }
  return "unclassified";
}

export function latestBalancesOnOrBefore(
  balances: Balance[],
  day: string,
  timeZone: string,
): Candidate[] {
  const latestByAccount = new Map<string, Candidate>();

  for (const balance of balances) {
    const when = localMoment(balance.moment, timeZone);
    if (when.day > day) {
      continue;
    }
    const latest = latestByAccount.get(balance.accountId);
    if (!latest || isLater(when, latest.when)) {
      latestByAccount.set(balance.accountId, { balance, when });
    }
  }

  return [...latestByAccount.values()];
}

export function classifyBalance(balance: Balance) {
  return classify(balance.accountClass);
}

export function listAccounts(
  balances: Balance[],
  { today, timeZone }: Options,
): AccountSummary[] {
  const todayDay = localDay(today, timeZone);

  return latestBalancesOnOrBefore(balances, todayDay, timeZone)
    .map(({ balance, when }): AccountSummary => ({
      accountId: balance.accountId,
      name: balance.accountName,
      institution: balance.institution,
      kind: isCreditCardType(balance.type) ? "credit-card" : "other",
      classification: classify(balance.accountClass),
      balanceCents: balance.amountCents,
      balanceDay: when.day,
      isOutOfDate: daysBetween(when.day, todayDay) > OUT_OF_DATE_AFTER_DAYS,
    }))
    .sort((first, second) => first.name.localeCompare(second.name));
}
