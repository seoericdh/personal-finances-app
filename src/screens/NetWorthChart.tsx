import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDay } from "../balances/format";
import { formatMoney } from "../balances/money";
import type { DayFigures } from "../netWorth/history";

type NetWorthChartProps = {
  days: DayFigures[];
};

type TooltipProps = {
  active?: boolean;
  payload?: readonly { payload?: DayFigures }[];
};

function DayTooltip({ active, payload }: TooltipProps) {
  const figures = payload?.[0]?.payload;
  if (!active || !figures) {
    return null;
  }
  return (
    <div className="chart-tooltip" data-testid="chart-tooltip">
      <span>{formatDay(figures.day)}</span>
      <strong>{formatMoney(figures.netWorthCents)}</strong>
      <span>{formatMoney(figures.assetsCents)} in assets</span>
      <span>{formatMoney(figures.liabilitiesCents)} owed</span>
    </div>
  );
}

const LONGEST_SPAN_SHOWN_AS_DAYS = 100;

function tickLabel(dayCount: number) {
  const showYear = dayCount > LONGEST_SPAN_SHOWN_AS_DAYS;
  return (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "short",
      ...(showYear ? { year: "numeric" } : { day: "numeric" }),
    });
}

export function NetWorthChart({ days }: NetWorthChartProps) {
  return (
    <div
      className="chart"
      data-testid="net-worth-chart"
      role="group"
      aria-label="Net worth by day. Use the left and right arrow keys to move between days."
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={days}
          margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="#1c1440"
            strokeOpacity={0.16}
          />
          <XAxis
            dataKey="day"
            tickFormatter={tickLabel(days.length)}
            tickMargin={10}
            height={36}
            interval="preserveStartEnd"
            minTickGap={72}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            orientation="right"
            width={76}
            domain={["auto", "auto"]}
            tickFormatter={formatMoney}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={(props) => (
              <DayTooltip active={props.active} payload={props.payload} />
            )}
            isAnimationActive={false}
            cursor={{ stroke: "#1c1440" }}
          />
          <Area
            type="linear"
            dataKey="netWorthCents"
            stroke="#7d70cf"
            strokeWidth={3}
            fill="#f0eefa"
            dot={false}
            activeDot={{ r: 5, fill: "#1c1440", stroke: "#ffffff" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
