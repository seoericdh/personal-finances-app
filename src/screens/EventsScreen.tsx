import { useState, type ChangeEvent, type FormEvent } from "react";
import { formatMoney } from "../balances/money";
import {
  buildBackupFile,
  parseBackupFile,
  type EventData,
} from "../events/backupFile";
import { checkEventName } from "../events/eventRules";
import { summarizeEvent } from "../events/summarizeEvent";
import type { EventTag, ManualEntry, SpendingEvent } from "../events/types";
import type { Transaction } from "../transactions/types";
import { EventPage } from "./EventPage";
import { useOneAtATime } from "./useOneAtATime";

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
  onRestoreEvents: (data: EventData) => Promise<EventActionResult>;
};

function downloadTextFile(fileName: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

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
  const oneAtATime = useOneAtATime();
  const [pendingRestore, setPendingRestore] = useState<EventData | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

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
    await oneAtATime(async () => {
      const failure = await props.onCreateEvent(checked.name);
      if (failure) {
        setError(failure);
        return;
      }
      setIsCreating(false);
    });
  }

  function saveToFile() {
    downloadTextFile(
      `events-backup-${props.today}.json`,
      buildBackupFile({ events, tags, manualEntries }),
    );
  }

  async function handleBackupChosen(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) {
      return;
    }
    const parsed = parseBackupFile(await file.text());
    if (!parsed.ok) {
      setPendingRestore(null);
      setRestoreError(parsed.error);
      return;
    }
    setRestoreError(null);
    setPendingRestore(parsed.data);
  }

  async function confirmRestore() {
    if (!pendingRestore) {
      return;
    }
    const failure = await props.onRestoreEvents(pendingRestore);
    setRestoreError(failure);
    setPendingRestore(null);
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

      <div className="backup-section">
        <h2>Back up and restore</h2>
        <p>
          Events live only in this browser. Save them to a file to keep a copy
          or move them to another computer. The file holds no transaction
          details.
        </p>
        <div className="event-buttons">
          <button
            type="button"
            className="secondary-button"
            onClick={saveToFile}
          >
            Save events to a file
          </button>
          <label className="secondary-button file-button">
            Restore from a file
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleBackupChosen}
            />
          </label>
        </div>
        {pendingRestore && (
          <div
            className="confirm-box"
            role="group"
            aria-label="Confirm restore"
            data-testid="restore-confirmation"
          >
            <p>
              Restoring replaces all events, tags and entries in this browser
              with the{" "}
              {pendingRestore.events.length === 1
                ? "1 event"
                : `${pendingRestore.events.length} events`}{" "}
              in the file. Imported transactions are not changed.
            </p>
            <div className="sheet-connect-row">
              <button
                type="button"
                className="primary-button"
                onClick={() => void confirmRestore()}
              >
                Restore
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setPendingRestore(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {restoreError && (
          <p role="alert" className="import-error">
            {restoreError}
          </p>
        )}
      </div>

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
