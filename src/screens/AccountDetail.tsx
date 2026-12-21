import { useState } from "react";
import { accountHistory, type AccountDay } from "../balances/accountHistory";
import type { AccountSummary } from "../balances/accounts";
import { formatAccountBalance, formatDay } from "../balances/format";
import type { Balance } from "../balances/types";
import { DEFAULT_RANGE, visibleDays, type RangeName } from "../netWorth/ranges";
import { DayChart } from "./DayChart";
import { RangeButtons } from "./RangeButtons";

type AccountDetailProps = {
  account: AccountSummary;
  balances: Balance[];
  today: Date;
  timeZone: string;
};

export function AccountDetail({
  account,
  balances,
  today,
  timeZone,
}: AccountDetailProps) {
  const [range, setRange] = useState<RangeName>(DEFAULT_RANGE);
  const history = accountHistory(balances, account.accountId, {
    today,
    timeZone,
  });

  function describeDay(day: AccountDay) {
    return (
      <>
        <span>{formatDay(day.day)}</span>
        <strong>
          {formatAccountBalance({
            kind: account.kind,
            balanceCents: day.balanceCents,
          })}
        </strong>
      </>
    );
  }

  return (
    <div id={`account-panel-${account.accountId}`} className="account-detail">
      <DayChart
        days={visibleDays(history, range)}
        valueKey="balanceCents"
        testId="account-chart"
        size="small"
        describeDay={describeDay}
      />
      <RangeButtons range={range} onChange={setRange} />
    </div>
  );
}
