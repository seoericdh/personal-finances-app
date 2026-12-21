import type { AccountSummary } from "../balances/accounts";
import { formatAccountBalance, formatDay } from "../balances/format";

type AccountsScreenProps = {
  accounts: AccountSummary[];
};

export function AccountsScreen({ accounts }: AccountsScreenProps) {
  return (
    <section className="screen sheet">
      <h1>Accounts</h1>
      {accounts.length === 0 ? (
        <p>No accounts yet. Import balances to see them here.</p>
      ) : (
        <ul role="list" aria-label="Accounts" className="account-list">
          {accounts.map((account) => (
            <li key={account.accountId} className="account-row">
              <div>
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
              </div>
              <div className="account-balance">
                <strong>{formatAccountBalance(account)}</strong>
                <span>{formatDay(account.balanceDay)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
