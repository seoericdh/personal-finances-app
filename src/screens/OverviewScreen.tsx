import { useState } from "react";
import { formatDay, formatMonthName } from "../balances/format";
import { formatMoney } from "../balances/money";
import type { DayFigures } from "../netWorth/history";
import type { Change, NetWorthSummary } from "../netWorth/netWorth";
import {
  changeOverRange,
  DEFAULT_RANGE,
  RANGE_NAMES,
  visibleDays,
  type RangeName,
} from "../netWorth/ranges";
import { describeWarnings } from "../netWorth/warnings";
import { FirstUse } from "./FirstUse";
import { NetWorthChart } from "./NetWorthChart";
import { useCountUp } from "./useCountUp";

type OverviewScreenProps = {
  summary: NetWorthSummary | null;
  history: DayFigures[];
  onImport: () => void;
  onShowAccounts: () => void;
};

const ARROWS = { up: "↑ ", down: "↓ ", flat: "" };

function ChangeChip({ change, testId }: { change: Change; testId: string }) {
  return (
    <b data-testid={testId} className={`chip ${change.direction}`}>
      {ARROWS[change.direction]}
      {formatMoney(Math.abs(change.cents))}
    </b>
  );
}

function rangeLabel(range: RangeName, since: string | null) {
  if (since) {
    return `since ${formatDay(since)}`;
  }
  return `in the last ${range === "1 month" ? "month" : range}`;
}

function ChangeOverRange({
  history,
  range,
}: {
  history: DayFigures[];
  range: RangeName;
}) {
  const result = changeOverRange(history, range);
  if (!result) {
    return null;
  }
  return (
    <span data-testid="net-worth-range-change">
      <ChangeChip change={result.change} testId="net-worth-range-change-chip" />{" "}
      {rangeLabel(range, result.since)}
    </span>
  );
}

function RangeButtons({
  range,
  onChange,
}: {
  range: RangeName;
  onChange: (range: RangeName) => void;
}) {
  return (
    <div className="ranges" role="group" aria-label="Date range">
      {RANGE_NAMES.map((name) => (
        <button
          key={name}
          aria-pressed={name === range}
          onClick={() => onChange(name)}
        >
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
}

function ChangeSinceLastMonth({ summary }: { summary: NetWorthSummary }) {
  if (!summary.change) {
    return null;
  }
  return (
    <span data-testid="net-worth-change">
      <ChangeChip change={summary.change} testId="net-worth-change-chip" />{" "}
      since the end of {formatMonthName(summary.previousMonthEnd)}
    </span>
  );
}

function Warnings({
  summary,
  onShowAccounts,
}: {
  summary: NetWorthSummary;
  onShowAccounts: () => void;
}) {
  const warnings = describeWarnings(summary);
  if (warnings.length === 0) {
    return null;
  }
  return (
    <div className="warnings" data-testid="net-worth-warning">
      {warnings.map((warning) => (
        <p key={warning}>{warning}</p>
      ))}
      <button className="link" onClick={onShowAccounts}>
        See accounts
      </button>
    </div>
  );
}

function OverviewFigures({
  summary,
  history,
  onShowAccounts,
}: {
  summary: NetWorthSummary;
  history: DayFigures[];
  onShowAccounts: () => void;
}) {
  const [range, setRange] = useState<RangeName>(DEFAULT_RANGE);
  const shownCents = useCountUp(summary.netWorthCents);
  return (
    <section className="screen overview">
      <p className="worth" data-testid="net-worth-figure">
        {formatMoney(shownCents)}
      </p>
      <p className="deltas">
        <ChangeSinceLastMonth summary={summary} />
        <ChangeOverRange history={history} range={range} />
      </p>
      <p className="extra">
        <span>
          <b data-testid="net-worth-assets">
            {formatMoney(summary.assetsCents)}
          </b>{" "}
          in assets
        </span>
        <span>
          <b data-testid="net-worth-liabilities">
            {formatMoney(summary.liabilitiesCents)}
          </b>{" "}
          owed
        </span>
      </p>
      <Warnings summary={summary} onShowAccounts={onShowAccounts} />
      <NetWorthChart days={visibleDays(history, range)} />
      <RangeButtons range={range} onChange={setRange} />
    </section>
  );
}

export function OverviewScreen({
  summary,
  history,
  onImport,
  onShowAccounts,
}: OverviewScreenProps) {
  if (!summary) {
    return <FirstUse onImport={onImport} />;
  }
  return (
    <OverviewFigures
      summary={summary}
      history={history}
      onShowAccounts={onShowAccounts}
    />
  );
}
