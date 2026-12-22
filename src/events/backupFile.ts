import { checkEventName, isRealDate } from "./eventRules";
import type { EventTag, ManualEntry, SpendingEvent } from "./types";

export type EventData = {
  events: SpendingEvent[];
  tags: EventTag[];
  manualEntries: ManualEntry[];
};

export type BackupParseResult =
  { ok: true; data: EventData } | { ok: false; error: string };

const BACKUP_VERSION = 1;
const NOT_A_BACKUP = "The file is not a saved events file.";

type Row = Record<string, unknown>;

export function buildBackupFile(data: EventData): string {
  return JSON.stringify(
    {
      version: BACKUP_VERSION,
      events: data.events,
      tags: data.tags,
      manualEntries: data.manualEntries,
    },
    null,
    2,
  );
}

function isRow(value: unknown): value is Row {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFilledText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isEntryAmount(value: unknown): value is number {
  return Number.isSafeInteger(value) && value !== 0;
}

function isWholeDollarBudget(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value % 100 === 0
  );
}

function readList(value: unknown): Row[] | null {
  if (!Array.isArray(value) || !value.every(isRow)) {
    return null;
  }
  return value;
}

function hasNoRepeats(values: string[]): boolean {
  return new Set(values).size === values.length;
}

function readEvents(rows: Row[]): SpendingEvent[] | null {
  const events: SpendingEvent[] = [];
  for (const row of rows) {
    const { id, name, budgetCents } = row;
    const budgetIsValid =
      budgetCents === null || isWholeDollarBudget(budgetCents);
    const checked = isFilledText(name) ? checkEventName(name, events) : null;
    if (!isFilledText(id) || !checked?.ok || !budgetIsValid) {
      return null;
    }
    events.push({
      id,
      name: checked.name,
      budgetCents: budgetCents as number | null,
    });
  }
  return hasNoRepeats(events.map((event) => event.id)) ? events : null;
}

function readTags(rows: Row[], eventIds: Set<string>): EventTag[] | null {
  const tags: EventTag[] = [];
  for (const { transactionId, eventId } of rows) {
    if (
      !isFilledText(transactionId) ||
      !isFilledText(eventId) ||
      !eventIds.has(eventId)
    ) {
      return null;
    }
    tags.push({ transactionId, eventId });
  }
  return hasNoRepeats(tags.map((tag) => tag.transactionId)) ? tags : null;
}

function readEntries(rows: Row[], eventIds: Set<string>): ManualEntry[] | null {
  const entries: ManualEntry[] = [];
  for (const { id, eventId, date, description, amountCents } of rows) {
    const isValid =
      isFilledText(id) &&
      isFilledText(eventId) &&
      eventIds.has(eventId) &&
      typeof date === "string" &&
      isRealDate(date) &&
      isFilledText(description) &&
      isEntryAmount(amountCents);
    if (!isValid) {
      return null;
    }
    entries.push({
      id,
      eventId,
      date,
      description: description.trim(),
      amountCents,
    });
  }
  return hasNoRepeats(entries.map((entry) => entry.id)) ? entries : null;
}

function readBackup(value: unknown): EventData | null {
  if (!isRow(value) || value.version !== BACKUP_VERSION) {
    return null;
  }
  const eventRows = readList(value.events);
  const tagRows = readList(value.tags);
  const entryRows = readList(value.manualEntries);
  if (!eventRows || !tagRows || !entryRows) {
    return null;
  }
  const events = readEvents(eventRows);
  if (!events) {
    return null;
  }
  const eventIds = new Set(events.map((event) => event.id));
  const tags = readTags(tagRows, eventIds);
  const manualEntries = readEntries(entryRows, eventIds);
  return tags && manualEntries ? { events, tags, manualEntries } : null;
}

export function parseBackupFile(text: string): BackupParseResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: NOT_A_BACKUP };
  }
  const data = readBackup(value);
  return data ? { ok: true, data } : { ok: false, error: NOT_A_BACKUP };
}
