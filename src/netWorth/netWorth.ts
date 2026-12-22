import {
  classifyBalance,
  latestBalancesOnOrBefore,
  listAccounts,
} from "../balances/accounts";
import { endOfPreviousMonth, localDay } from "../balances/days";
import { formatMoney } from "../balances/money";
import type { Balance } from "../balances/types";

export type NetWorthOnDay = {
  accountCount: number;
  assetsCents: number;
  liabilitiesCents: number;
  netWorthCents: number;
  leftOutCount: number;
};

export type Change = {
  cents: number;
  direction: "up" | "down" | "flat";
};

export type NetWorthSummary = NetWorthOnDay & {
  outOfDateCount: number;
  previousMonthEnd: string;
  change: Change | null;
};

type Options = {
  today: Date;
  timeZone: string;
};

export function netWorthOn(
  balances: Balance[],
  day: string,
  timeZone: string,
): NetWorthOnDay {
  let assetsCents = 0;
  let liabilitiesCents = 0;
  let leftOutCount = 0;
  const latest = latestBalancesOnOrBefore(balances, day, timeZone);

  for (const { balance } of latest) {
    const classification = classifyBalance(balance);
    if (classification === "asset") {
      assetsCents += balance.amountCents;
    } else if (classification === "liability") {
      liabilitiesCents += balance.amountCents;
    } else {
      leftOutCount += 1;
    }
  }

  return {
    accountCount: latest.length,
    assetsCents,
    liabilitiesCents,
    netWorthCents: assetsCents - liabilitiesCents,
    leftOutCount,
  };
}

function directionOf(cents: number): Change["direction"] {
  if (formatMoney(Math.abs(cents)) === "$0") {
    return "flat";
  }
  return cents > 0 ? "up" : "down";
}

export function changeOf(cents: number): Change {
  return { cents, direction: directionOf(cents) };
}

export function summarizeNetWorth(
  balances: Balance[],
  { today, timeZone }: Options,
): NetWorthSummary {
  const todayDay = localDay(today, timeZone);
  const previousMonthEnd = endOfPreviousMonth(todayDay);
  const current = netWorthOn(balances, todayDay, timeZone);
  const previous = netWorthOn(balances, previousMonthEnd, timeZone);
  const outOfDateCount = listAccounts(balances, { today, timeZone }).filter(
    (account) =>
      account.isOutOfDate && account.classification !== "unclassified",
  ).length;

  const cents = current.netWorthCents - previous.netWorthCents;
  return {
    ...current,
    outOfDateCount,
    previousMonthEnd,
    change:
      previous.accountCount === previous.leftOutCount
        ? null
        : { cents, direction: directionOf(cents) },
  };
}
