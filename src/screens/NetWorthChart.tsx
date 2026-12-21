import { formatDay } from "../balances/format";
import { formatMoney } from "../balances/money";
import type { DayFigures } from "../netWorth/history";
import { DayChart } from "./DayChart";

type NetWorthChartProps = {
  days: DayFigures[];
};

function describeDay(figures: DayFigures) {
  return (
    <>
      <span>{formatDay(figures.day)}</span>
      <strong>{formatMoney(figures.netWorthCents)}</strong>
      <span>{formatMoney(figures.assetsCents)} in assets</span>
      <span>{formatMoney(figures.liabilitiesCents)} owed</span>
    </>
  );
}

export function NetWorthChart({ days }: NetWorthChartProps) {
  return (
    <DayChart
      days={days}
      valueKey="netWorthCents"
      testId="net-worth-chart"
      size="large"
      describeDay={describeDay}
    />
  );
}
