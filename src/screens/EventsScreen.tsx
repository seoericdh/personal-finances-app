import { useState, type FormEvent } from "react";
import { formatMoney } from "../balances/money";
import { checkEventName } from "../events/eventRules";
import { summarizeEvent } from "../events/summarizeEvent";
import type { EventTag, ManualEntry, SpendingEvent } from "../events/types";
import type { Transaction } from "../transactions/types";
import { EventPage } from "./EventPage";

export type EventActionResult = string | null;

type EventsScreenProps = {
  events: SpendingEvent[];
  transactions: Transaction[];
  tags: EventTag[];
  manualEntries: ManualEntry[];
  today: string;
  onGoToImport: () => void;
  onAddTransactions: (
    eventId: string,
    transactionIds: string[],
  ) => Promise<EventActionResult>;
  onRemoveTransaction: (transactionId: string) => Promise<EventActionResult>;
  onSaveEntry: (entry: ManualEntry) => Promise<EventActionResult>;
  onDeleteEntry: (entryId: string) => Promise<EventActionResult>;
  onCreateEvent: (name: string) => Promise<EventActionResult>;
  onRenameEvent: (eventId: string, name: string) => Promise<EventActionResult>;
  onSetBudget: (
    eventId: string,
    budgetCents: number | null,
  ) => Promise<EventActionResult>;
  onDeleteEvent: (eventId: string) => Promise<EventActionResult>;
};

function ChevronRight() {
  return (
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
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function EventsScreen(props: EventsScreenProps) {
  const { events, transactions, tags, manualEntries } = props;
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const openEvent = events.find((event) => event.id === openEventId);
  if (openEvent) {
    return (
      <EventPage
        event={openEvent}
        events={events}
        summary={summarizeEvent(openEvent, transactions, tags, manualEntries)}
        transactions={transactions}
        tags={tags}
        manualEntries={manualEntries}
        today={props.today}
        onBack={() => setOpenEventId(null)}
        onGoToImport={props.onGoToImport}
        onAddTransactions={props.onAddTransactions}
        onRemoveTransaction={props.onRemoveTransaction}
        onSaveEntry={props.onSaveEntry}
        onDeleteEntry={props.onDeleteEntry}
        onRenameEvent={props.onRenameEvent}
        onSetBudget={props.onSetBudget}
        onDeleteEvent={async (eventId) => {
          const failure = await props.onDeleteEvent(eventId);
          if (!failure) {
            setOpenEventId(null);
          }
          return failure;
        }}
      />
    );
  }

  function startCreating() {
    setName("");
    setError(null);
    setIsCreating(true);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = checkEventName(name, events);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    const failure = await props.onCreateEvent(checked.name);
    if (failure) {
      setError(failure);
      return;
    }
    setIsCreating(false);
  }

  return (
    <section className="screen sheet">
      <h1>Events</h1>

      {events.length === 0 && !isCreating && (
        <p data-testid="no-events" className="events-intro">
          An event groups spending, such as a wedding, so you can see what it
          has cost so far. Create one, then add transactions to it.
        </p>
      )}

      {isCreating ? (
        <form className="event-form" onSubmit={handleCreate}>
          <label htmlFor="event-name">Event name</label>
          <div className="sheet-connect-row">
            <input
              id="event-name"
              type="text"
              className="text-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
            <button type="submit" className="primary-button">
              Create event
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setIsCreating(false)}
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
      ) : (
        <button
          type="button"
          className="primary-button"
          onClick={startCreating}
        >
          New event
        </button>
      )}

      {events.length > 0 && (
        <ul className="account-list event-list" aria-label="Events">
          {[...events]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((event) => {
              const summary = summarizeEvent(
                event,
                transactions,
                tags,
                manualEntries,
              );
              return (
                <li key={event.id} className="account-row">
                  <button
                    type="button"
                    className="account-summary"
                    onClick={() => setOpenEventId(event.id)}
                  >
                    <span>
                      <strong>{event.name}</strong>
                    </span>
                    <span className="account-balance">
                      <strong>{formatMoney(summary.totalCents)}</strong>
                      <span>spent</span>
                    </span>
                    <ChevronRight />
                  </button>
                </li>
              );
            })}
        </ul>
      )}
    </section>
  );
}
