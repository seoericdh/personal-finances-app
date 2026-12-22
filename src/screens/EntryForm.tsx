import { useState, type FormEvent } from "react";
import { checkManualEntry, type EntryKind } from "../events/eventRules";
import type { ManualEntry } from "../events/types";
import { useOneAtATime } from "./useOneAtATime";

type EntryFormProps = {
  eventId: string;
  today: string;
  entry: ManualEntry | null;
  onSave: (entry: ManualEntry) => Promise<string | null>;
  onCancel: () => void;
};

function amountText(amountCents: number) {
  const cents = Math.abs(amountCents);
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export function EntryForm({
  eventId,
  today,
  entry,
  onSave,
  onCancel,
}: EntryFormProps) {
  const [date, setDate] = useState(entry?.date ?? today);
  const [description, setDescription] = useState(entry?.description ?? "");
  const [amount, setAmount] = useState(
    entry ? amountText(entry.amountCents) : "",
  );
  const [kind, setKind] = useState<EntryKind>(
    entry && entry.amountCents > 0 ? "refund" : "spending",
  );
  const [error, setError] = useState<string | null>(null);
  const oneAtATime = useOneAtATime();

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const checked = checkManualEntry({
      date,
      description,
      amountText: amount,
      kind,
    });
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    await oneAtATime(async () => {
      const failure = await onSave({
        id: entry?.id ?? crypto.randomUUID(),
        eventId,
        date: checked.date,
        description: checked.description,
        amountCents: checked.amountCents,
      });
      if (failure) {
        setError(failure);
      }
    });
  }

  return (
    <form className="event-form entry-form" onSubmit={handleSubmit}>
      <h2>{entry ? "Edit entry" : "Log spending"}</h2>
      <label htmlFor="entry-date">Date</label>
      <input
        id="entry-date"
        type="date"
        className="text-input"
        value={date}
        onChange={(change) => setDate(change.target.value)}
      />
      <label htmlFor="entry-description">Description</label>
      <input
        id="entry-description"
        type="text"
        className="text-input"
        value={description}
        onChange={(change) => setDescription(change.target.value)}
      />
      <label htmlFor="entry-amount">Amount in dollars</label>
      <input
        id="entry-amount"
        type="text"
        inputMode="decimal"
        className="text-input"
        value={amount}
        onChange={(change) => setAmount(change.target.value)}
      />
      <label htmlFor="entry-kind">Type</label>
      <select
        id="entry-kind"
        className="text-input"
        value={kind}
        onChange={(change) => setKind(change.target.value as EntryKind)}
      >
        <option value="spending">Spending</option>
        <option value="refund">Refund</option>
      </select>
      <div className="sheet-connect-row">
        <button type="submit" className="primary-button">
          Save entry
        </button>
        <button type="button" className="secondary-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="import-error">
          {error}
        </p>
      )}
    </form>
  );
}
