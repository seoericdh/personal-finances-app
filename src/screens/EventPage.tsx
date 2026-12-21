import { useState, type FormEvent } from "react";
import { formatMoney } from "../balances/money";
import { checkBudget, checkEventName } from "../events/eventRules";
import type { EventSummary, SpendingEvent } from "../events/types";
import type { EventActionResult } from "./EventsScreen";

type EventPageProps = {
  event: SpendingEvent;
  events: SpendingEvent[];
  summary: EventSummary;
  onBack: () => void;
  onRenameEvent: (eventId: string, name: string) => Promise<EventActionResult>;
  onSetBudget: (
    eventId: string,
    budgetCents: number | null,
  ) => Promise<EventActionResult>;
  onDeleteEvent: (eventId: string) => Promise<EventActionResult>;
};

type Mode = "viewing" | "renaming" | "budgeting" | "deleting";

function describeBudget(remainingCents: number) {
  const wholeDollarsLeft = Math.round(remainingCents / 100);
  if (wholeDollarsLeft >= 0) {
    return { text: `${formatMoney(remainingCents)} left`, isOver: false };
  }
  return { text: `${formatMoney(-remainingCents)} over budget`, isOver: true };
}

export function EventPage({
  event,
  events,
  summary,
  onBack,
  onRenameEvent,
  onSetBudget,
  onDeleteEvent,
}: EventPageProps) {
  const [mode, setMode] = useState<Mode>("viewing");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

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
