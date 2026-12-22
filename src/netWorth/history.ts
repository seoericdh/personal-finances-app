import { addDays, localDay, localMoment } from "../balances/days";
import { classifyBalance } from "../balances/accounts";
import type { Balance } from "../balances/types";

export type DayFigures = {
  day: string;
  assetsCents: number;
  liabilitiesCents: number;
  netWorthCents: number;
};

type Options = {
  today: Date;
  timeZone: string;
};

type DatedBalance = {
  balance: Balance;
  day: string;
  instant: number;
};

type Totals = {
  assetsCents: number;
  liabilitiesCents: number;
};

function contribution(balance: Balance): Totals {
  const classification = classifyBalance(balance);
  return {
    assetsCents: classification === "asset" ? balance.amountCents : 0,
    liabilitiesCents: classification === "liability" ? balance.amountCents : 0,
  };
}

function firstDayThatCounts(dated: DatedBalance[]): string | undefined {
  return dated.find(
    ({ balance }) => classifyBalance(balance) !== "unclassified",
  )?.day;
}

function datedBalancesUpTo(
  balances: Balance[],
  lastDay: string,
  timeZone: string,
): DatedBalance[] {
  return balances
    .map((balance) => {
      const { day, instant } = localMoment(balance.moment, timeZone);
      return { balance, day, instant };
    })
    .filter(({ day }) => day <= lastDay)
    .sort(
      (first, second) =>
        first.day.localeCompare(second.day) || first.instant - second.instant,
    );
}

export function dailyHistory(
  balances: Balance[],
  { today, timeZone }: Options,
): DayFigures[] {
  const lastDay = localDay(today, timeZone);
  const dated = datedBalancesUpTo(balances, lastDay, timeZone);
  const first = dated[0];
  const startDay = firstDayThatCounts(dated);
  if (!first || !startDay) {
    return [];
  }

  const latestByAccount = new Map<string, Balance>();
  const totals: Totals = { assetsCents: 0, liabilitiesCents: 0 };
  const history: DayFigures[] = [];
  let next = 0;

  for (let day = first.day; day <= lastDay; day = addDays(day, 1)) {
    for (
      let entry = dated[next];
      entry && entry.day === day;
      entry = dated[++next]
    ) {
      const previous = latestByAccount.get(entry.balance.accountId);
      if (previous) {
        const old = contribution(previous);
        totals.assetsCents -= old.assetsCents;
        totals.liabilitiesCents -= old.liabilitiesCents;
      }
      const added = contribution(entry.balance);
      totals.assetsCents += added.assetsCents;
      totals.liabilitiesCents += added.liabilitiesCents;
      latestByAccount.set(entry.balance.accountId, entry.balance);
    }
    history.push({
      day,
      ...totals,
      netWorthCents: totals.assetsCents - totals.liabilitiesCents,
    });
  }

  return history.filter(({ day }) => day >= startDay);
}
