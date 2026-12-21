import { useState } from "react";
import { formatDay } from "../balances/format";
import { formatMoney } from "../balances/money";
import { availableTransactions } from "../events/eventItems";
import type { EventTag } from "../events/types";
import type { Transaction } from "../transactions/types";

type TransactionPickerProps = {
  transactions: Transaction[];
  tags: EventTag[];
  onAdd: (transactionIds: string[]) => void;
  onCancel: () => void;
  onGoToImport: () => void;
};

function spendingPositive(amountCents: number) {
  return formatMoney(amountCents === 0 ? 0 : -amountCents);
}

export function TransactionPicker({
  transactions,
  tags,
  onAdd,
  onCancel,
  onGoToImport,
}: TransactionPickerProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const everythingAvailable = availableTransactions(transactions, tags, "");
  const shown = availableTransactions(transactions, tags, search);

  function toggle(transactionId: string) {
    const next = new Set(selected);
    if (next.has(transactionId)) {
      next.delete(transactionId);
    } else {
      next.add(transactionId);
    }
    setSelected(next);
  }

  function emptyMessage() {
    if (transactions.length === 0) {
      return (
        <>
          No transactions are imported yet. Import transactions first.{" "}
          <button type="button" className="link" onClick={onGoToImport}>
            Go to Import
          </button>
        </>
      );
    }
    if (everythingAvailable.length === 0) {
      return "Every imported transaction is already in an event.";
    }
    return "No transactions match your search.";
  }

  return (
    <section className="picker" aria-label="Add transactions">
      <h2>Add transactions</h2>
      <p className="picker-note" data-testid="picker-note">
        Tag the original purchase, not the payment of a card bill or a transfer
        between accounts. Tagging both counts the spending twice.
      </p>

      <label htmlFor="picker-search">Search descriptions</label>
      <input
        id="picker-search"
        type="text"
        className="text-input"
        value={search}
        onChange={(change) => setSearch(change.target.value)}
      />

      {shown.length === 0 ? (
        <p data-testid="picker-empty" className="picker-empty">
          {emptyMessage()}
        </p>
      ) : (
        <ul className="picker-list" aria-label="Transactions to add">
          {shown.map((transaction) => (
            <li key={transaction.id}>
              <label className="picker-row">
                <input
                  type="checkbox"
                  checked={selected.has(transaction.id)}
                  onChange={() => toggle(transaction.id)}
                />
                <span className="picker-main">
                  <strong>{transaction.description}</strong>
                  <span>
                    {formatDay(transaction.date)}
                    {transaction.account ? ` · ${transaction.account}` : ""}
                    {transaction.category ? ` · ${transaction.category}` : ""}
                  </span>
                </span>
                <span className="picker-amount">
                  {spendingPositive(transaction.amountCents)}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <div className="sheet-connect-row">
        <button
          type="button"
          className="primary-button"
          disabled={selected.size === 0}
          onClick={() => onAdd([...selected])}
        >
          {selected.size === 0
            ? "Add selected"
            : `Add selected (${selected.size})`}
        </button>
        <button type="button" className="secondary-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
