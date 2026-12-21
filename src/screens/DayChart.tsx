import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "../balances/money";

type DayChartProps<Day extends { day: string }> = {
  days: Day[];
  valueKey: keyof Day & string;
  testId: string;
  size: "large" | "small";
  describeDay: (day: Day) => ReactNode;
};

type TooltipProps<Day> = {
  active?: boolean;
  payload?: readonly { payload?: Day }[];
};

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

export function DayChart<Day extends { day: string }>({
  days,
  valueKey,
  testId,
  size,
  describeDay,
}: DayChartProps<Day>) {
  function tooltipBody({ active, payload }: TooltipProps<Day>) {
    const day = payload?.[0]?.payload;
    if (!active || !day) {
      return null;
    }
    return (
      <div className="chart-tooltip" data-testid="chart-tooltip">
        {describeDay(day)}
      </div>
    );
  }

  return (
    <div
      className={`chart chart-${size}`}
      data-testid={testId}
      role="group"
      aria-label="Balance by day. Use the left and right arrow keys to move between days."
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
            content={(props) =>
              tooltipBody({
                active: props.active,
                payload: props.payload as TooltipProps<Day>["payload"],
              })
            }
            isAnimationActive={false}
            cursor={{ stroke: "#1c1440" }}
          />
          <Area
            type="linear"
            dataKey={(day: Day) => Number(day[valueKey])}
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
