import { formatMonthName } from "../balances/format";
import { formatMoney } from "../balances/money";
import type { NetWorthSummary } from "../netWorth/netWorth";
import { describeWarnings } from "../netWorth/warnings";
import { FirstUse } from "./FirstUse";
import { useCountUp } from "./useCountUp";

type OverviewScreenProps = {
  summary: NetWorthSummary | null;
  onImport: () => void;
  onShowAccounts: () => void;
};

const ARROWS = { up: "↑ ", down: "↓ ", flat: "" };

function ChangeSinceLastMonth({ summary }: { summary: NetWorthSummary }) {
  if (!summary.change) {
    return null;
  }
  const { cents, direction } = summary.change;
  return (
    <span data-testid="net-worth-change">
      <b data-testid="net-worth-change-chip" className={`chip ${direction}`}>
        {ARROWS[direction]}
        {formatMoney(Math.abs(cents))}
      </b>{" "}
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
  onShowAccounts,
}: {
  summary: NetWorthSummary;
  onShowAccounts: () => void;
}) {
  const shownCents = useCountUp(summary.netWorthCents);
  return (
    <section className="screen overview">
      <p className="worth" data-testid="net-worth-figure">
        {formatMoney(shownCents)}
      </p>
      <p className="deltas">
        <ChangeSinceLastMonth summary={summary} />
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
    </section>
  );
}

export function OverviewScreen({
  summary,
  onImport,
  onShowAccounts,
}: OverviewScreenProps) {
  if (!summary) {
    return <FirstUse onImport={onImport} />;
  }
  return <OverviewFigures summary={summary} onShowAccounts={onShowAccounts} />;
}
