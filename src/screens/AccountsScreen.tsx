import { useState } from "react";
import type { AccountSummary } from "../balances/accounts";
import { formatAccountBalance, formatDay } from "../balances/format";
import type { Balance } from "../balances/types";
import { AccountDetail } from "./AccountDetail";

type AccountsScreenProps = {
  accounts: AccountSummary[];
  balances: Balance[];
  today: Date;
  timeZone: string;
};

export function AccountsScreen({
  accounts,
  balances,
  today,
  timeZone,
}: AccountsScreenProps) {
  const [openIds, setOpenIds] = useState<string[]>([]);

  function toggle(accountId: string) {
    setOpenIds((ids) =>
      ids.includes(accountId)
        ? ids.filter((id) => id !== accountId)
        : [...ids, accountId],
    );
  }

  return (
    <section className="screen sheet">
      <h1>Accounts</h1>
      {accounts.length === 0 ? (
        <p>No accounts yet. Import balances to see them here.</p>
      ) : (
        <ul role="list" aria-label="Accounts" className="account-list">
          {accounts.map((account) => {
            const isOpen = openIds.includes(account.accountId);
            return (
              <li key={account.accountId} className="account-row">
                <button
                  className="account-summary"
                  data-testid="account-toggle"
                  aria-expanded={isOpen}
                  aria-controls={`account-panel-${account.accountId}`}
                  onClick={() => toggle(account.accountId)}
                >
                  <span className="account-name">
                    <strong>{account.name}</strong>
                    <span>{account.institution}</span>
                    {account.classification === "unclassified" && (
                      <span className="flag">
                        Needs attention: not marked as an asset or a liability
                      </span>
                    )}
                    {account.isOutOfDate && (
                      <span className="flag">Out of date</span>
                    )}
                  </span>
                  <span className="account-balance">
                    <strong>{formatAccountBalance(account)}</strong>
                    <span>{formatDay(account.balanceDay)}</span>
                  </span>
                  <svg
                    className="account-chevron"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {isOpen && (
                  <AccountDetail
                    account={account}
                    balances={balances}
                    today={today}
                    timeZone={timeZone}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
