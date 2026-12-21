import { addDays, localDay, localMoment } from "./days";
import type { Balance } from "./types";

export type AccountDay = {
  day: string;
  balanceCents: number;
};

type Options = {
  today: Date;
  timeZone: string;
};

type DatedBalance = {
  balance: Balance;
  day: string;
  minuteOfDay: number;
};

export function accountHistory(
  balances: Balance[],
  accountId: string,
  { today, timeZone }: Options,
): AccountDay[] {
  const lastDay = localDay(today, timeZone);
  const dated: DatedBalance[] = balances
    .filter((balance) => balance.accountId === accountId)
    .map((balance) => {
      const { day, minuteOfDay } = localMoment(balance.moment, timeZone);
      return { balance, day, minuteOfDay };
    })
    .filter(({ day }) => day <= lastDay)
    .sort(
      (first, second) =>
        first.day.localeCompare(second.day) ||
        first.minuteOfDay - second.minuteOfDay,
    );
  const first = dated[0];
  if (!first) {
    return [];
  }

  const history: AccountDay[] = [];
  let balanceCents = first.balance.amountCents;
  let next = 0;

  for (let day = first.day; day <= lastDay; day = addDays(day, 1)) {
    for (
      let entry = dated[next];
      entry && entry.day === day;
      entry = dated[++next]
    ) {
      balanceCents = entry.balance.amountCents;
    }
    history.push({ day, balanceCents });
  }

  return history;
}
