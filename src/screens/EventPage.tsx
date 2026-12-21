import { useState, type FormEvent } from "react";
import { formatMoney } from "../balances/money";
import { formatDay } from "../balances/format";
import { checkBudget, checkEventName } from "../events/eventRules";
import { listEventItems } from "../events/eventItems";
import type {
  EventSummary,
  EventTag,
  ManualEntry,
  SpendingEvent,
} from "../events/types";
import type { Transaction } from "../transactions/types";
import { EntryForm } from "./EntryForm";
import type { EventActionResult } from "./EventsScreen";
import { TransactionPicker } from "./TransactionPicker";

type EventPageProps = {
  event: SpendingEvent;
  events: SpendingEvent[];
  summary: EventSummary;
  transactions: Transaction[];
  tags: EventTag[];
  manualEntries: ManualEntry[];
  today: string;
  onBack: () => void;
  onGoToImport: () => void;
  onAddTransactions: (
    eventId: string,
    transactionIds: string[],
  ) => Promise<EventActionResult>;
  onRemoveTransaction: (transactionId: string) => Promise<EventActionResult>;
  onSaveEntry: (entry: ManualEntry) => Promise<EventActionResult>;
  onDeleteEntry: (entryId: string) => Promise<EventActionResult>;
  onRenameEvent: (eventId: string, name: string) => Promise<EventActionResult>;
  onSetBudget: (
    eventId: string,
    budgetCents: number | null,
  ) => Promise<EventActionResult>;
  onDeleteEvent: (eventId: string) => Promise<EventActionResult>;
};

type Mode =
  "viewing" | "renaming" | "budgeting" | "deleting" | "picking" | "logging";

function describeBudget(remainingCents: number) {
  const wholeDollarsLeft = Math.round(remainingCents / 100);
  if (wholeDollarsLeft >= 0) {
    return { text: `${formatMoney(remainingCents)} left`, isOver: false };
  }
  return { text: `${formatMoney(-remainingCents)} over budget`, isOver: true };
}

function describeMissing(count: number): string {
  return count === 1
    ? "1 tagged transaction is not imported. Its total is incomplete until it is imported."
    : `${count} tagged transactions are not imported. Its total is incomplete until they are imported.`;
}

export function EventPage({
  event,
  events,
  summary,
  transactions,
  tags,
  manualEntries,
  today,
  onBack,
  onGoToImport,
  onAddTransactions,
  onRemoveTransaction,
  onSaveEntry,
  onDeleteEntry,
  onRenameEvent,
  onSetBudget,
  onDeleteEvent,
}: EventPageProps) {
  const [mode, setMode] = useState<Mode>("viewing");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<ManualEntry | null>(null);

  function startEditing(next: Mode, initialText: string) {
    setText(initialText);
    setError(null);
    setMode(next);
  }

  function stopEditing() {
    setError(null);
    setMode("viewing");
  }

  async function finish(result: Promise<EventActionResult>) {
    const failure = await result;
    if (failure) {
      setError(failure);
      return;
    }
    stopEditing();
  }

  function handleRename(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const checked = checkEventName(text, events, event.id);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    void finish(onRenameEvent(event.id, checked.name));
  }

  function handleBudget(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const checked = checkBudget(text);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    void finish(onSetBudget(event.id, checked.budgetCents));
  }

  const items = listEventItems(event, transactions, tags, manualEntries);

  async function saveEntry(entry: ManualEntry) {
    const failure = await onSaveEntry(entry);
    if (!failure) {
      setEditingEntry(null);
      stopEditing();
    }
    return failure;
  }

  const budgetStatus = summary.budget
    ? describeBudget(summary.budget.remainingCents)
    : null;

  return (
    <section className="screen sheet event-page">
      <button type="button" className="link" onClick={onBack}>
        All events
      </button>
      <h1>{event.name}</h1>

      <p className="event-total" data-testid="event-total">
        {formatMoney(summary.totalCents)}
      </p>
      <p className="event-caption">spent so far</p>

      {summary.missingTransactionCount > 0 && (
        <p className="event-note" data-testid="missing-transactions">
          {describeMissing(summary.missingTransactionCount)}
        </p>
      )}

      {summary.budget && budgetStatus && (
        <div className="event-budget-line">
          <p data-testid="event-budget">
            of {formatMoney(summary.budget.budgetCents)} budget
          </p>
          <p
            data-testid="event-budget-status"
            className={budgetStatus.isOver ? "budget-over" : undefined}
          >
            {budgetStatus.text}
          </p>
        </div>
      )}

      {mode === "viewing" && (
        <div className="event-buttons">
          <button
            type="button"
            className="primary-button"
            onClick={() => startEditing("picking", "")}
          >
            Add transactions
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setEditingEntry(null);
              startEditing("logging", "");
            }}
          >
            Log spending
          </button>
        </div>
      )}

      {mode === "viewing" && (
        <div className="event-actions">
          <button
            type="button"
            className="link"
            onClick={() =>
              startEditing(
                "budgeting",
                summary.budget ? String(summary.budget.budgetCents / 100) : "",
              )
            }
          >
            {summary.budget ? "Change budget" : "Set budget"}
          </button>
          {summary.budget && (
            <button
              type="button"
              className="link"
              onClick={() => void finish(onSetBudget(event.id, null))}
            >
              Remove budget
            </button>
          )}
          <button
            type="button"
            className="link"
            onClick={() => startEditing("renaming", event.name)}
          >
            Rename
          </button>
          <button
            type="button"
            className="link"
            onClick={() => startEditing("deleting", "")}
          >
            Delete event
          </button>
        </div>
      )}

      {mode === "viewing" && (
        <section className="event-items">
          <h2>What is in this event</h2>
          {items.length === 0 ? (
            <p className="events-intro">Nothing in this event yet.</p>
          ) : (
            <ul className="account-list" aria-label="Event items">
              {items.map((item) => (
                <li key={`${item.kind}-${item.id}`} className="item-row">
                  <span className="picker-main">
                    <strong>{item.description}</strong>
                    <span>
                      {formatDay(item.date)}
                      {item.account ? ` · ${item.account}` : ""}
                    </span>
                  </span>
                  <span className="picker-amount">
                    {formatMoney(item.displayCents)}
                  </span>
                  <span className="item-actions">
                    {item.kind === "transaction" ? (
                      <button
                        type="button"
                        className="link"
                        aria-label={`Remove ${item.description} from event`}
                        onClick={() => void onRemoveTransaction(item.id)}
                      >
                        Remove
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="link"
                          aria-label={`Edit ${item.description}`}
                          onClick={() => {
                            setEditingEntry(
                              manualEntries.find(
                                (entry) => entry.id === item.id,
                              ) ?? null,
                            );
                            startEditing("logging", "");
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="link"
                          aria-label={`Delete ${item.description}`}
                          onClick={() => void onDeleteEntry(item.id)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {mode === "picking" && (
        <TransactionPicker
          transactions={transactions}
          tags={tags}
          onGoToImport={onGoToImport}
          onCancel={stopEditing}
          onAdd={(ids) => void finish(onAddTransactions(event.id, ids))}
        />
      )}

      {mode === "logging" && (
        <EntryForm
          eventId={event.id}
          today={today}
          entry={editingEntry}
          onSave={saveEntry}
          onCancel={() => {
            setEditingEntry(null);
            stopEditing();
          }}
        />
      )}

      {mode === "renaming" && (
        <form className="event-form" onSubmit={handleRename}>
          <label htmlFor="event-name">Event name</label>
          <div className="sheet-connect-row">
            <input
              id="event-name"
              type="text"
              className="text-input"
              value={text}
              onChange={(change) => setText(change.target.value)}
              autoFocus
            />
            <button type="submit" className="primary-button">
              Save name
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={stopEditing}
            >
              Cancel
            </button>
          </div>
          {error && (
            <p role="alert" className="import-error">
              {error}
            </p>
          )}
        </form>
      )}

      {mode === "budgeting" && (
        <form className="event-form" onSubmit={handleBudget}>
          <label htmlFor="event-budget">Budget in dollars</label>
          <div className="sheet-connect-row">
            <input
              id="event-budget"
              type="text"
              inputMode="numeric"
              className="text-input"
              value={text}
              onChange={(change) => setText(change.target.value)}
              autoFocus
            />
            <button type="submit" className="primary-button">
              Save budget
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={stopEditing}
            >
              Cancel
            </button>
          </div>
          {error && (
            <p role="alert" className="import-error">
              {error}
            </p>
          )}
        </form>
      )}

      {mode === "deleting" && (
        <div
          className="confirm-box"
          role="group"
          aria-label="Confirm delete"
          data-testid="delete-confirmation"
        >
          <p>
            Delete &ldquo;{event.name}&rdquo;? Entries you logged by hand in it
            are removed. Imported transactions stay and can be added to another
            event.
          </p>
          <div className="sheet-connect-row">
            <button
              type="button"
              className="primary-button"
              onClick={() => void finish(onDeleteEvent(event.id))}
            >
              Yes, delete event
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={stopEditing}
            >
              Cancel
            </button>
          </div>
          {error && (
            <p role="alert" className="import-error">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
