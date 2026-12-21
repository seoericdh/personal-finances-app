import { expect, test } from "vitest";
import {
  buildBackupFile,
  parseBackupFile,
  type EventData,
} from "../../src/events/backupFile";

const sample: EventData = {
  events: [
    { id: "e-wedding", name: "Wedding", budgetCents: 500000 },
    { id: "e-trip", name: "Trip", budgetCents: null },
  ],
  tags: [
    { transactionId: "txn-0001", eventId: "e-wedding" },
    { transactionId: "txn-0002", eventId: "e-trip" },
  ],
  manualEntries: [
    {
      id: "m-1",
      eventId: "e-wedding",
      date: "2026-03-08",
      description: "Sample cash tip",
      amountCents: -5000,
    },
  ],
};

function expectRejected(text: string) {
  const result = parseBackupFile(text);
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error).toBe("The file is not a saved events file.");
  }
}

function withChange(
  change: (copy: Record<string, unknown>) => void,
): () => string {
  return () => {
    const copy = JSON.parse(buildBackupFile(sample)) as Record<string, unknown>;
    change(copy);
    return JSON.stringify(copy);
  };
}

test("a saved file reads back as the same events, tags and entries", () => {
  const result = parseBackupFile(buildBackupFile(sample));

  expect(result).toEqual({ ok: true, data: sample });
});

test("the file has a version number and only IDs for tagged transactions", () => {
  const file = JSON.parse(buildBackupFile(sample)) as Record<string, unknown>;

  expect(file.version).toBe(1);
  expect(Object.keys(file).sort()).toEqual([
    "events",
    "manualEntries",
    "tags",
    "version",
  ]);
  expect(file.tags).toEqual(sample.tags);
});

test("an empty backup is valid", () => {
  const result = parseBackupFile(
    buildBackupFile({ events: [], tags: [], manualEntries: [] }),
  );

  expect(result.ok).toBe(true);
});

test.each([
  ["text that is not JSON", () => "not json at all"],
  ["an empty file", () => ""],
  ["JSON that is not an object", () => "[1, 2]"],
  ["a different version", withChange((file) => (file.version = 2))],
  ["no version", withChange((file) => delete file.version)],
  ["events that are not a list", withChange((file) => (file.events = "x"))],
  ["no tags list", withChange((file) => delete file.tags)],
  [
    "an event with no name",
    withChange((file) => (file.events = [{ id: "e-1", budgetCents: null }])),
  ],
  [
    "a budget with cents",
    withChange(
      (file) =>
        (file.events = [{ id: "e-1", name: "Wedding", budgetCents: 12345 }]),
    ),
  ],
  [
    "a budget of zero",
    withChange(
      (file) =>
        (file.events = [{ id: "e-1", name: "Wedding", budgetCents: 0 }]),
    ),
  ],
  [
    "two events with the same ID",
    withChange(
      (file) =>
        (file.events = [
          { id: "e-1", name: "One", budgetCents: null },
          { id: "e-1", name: "Two", budgetCents: null },
        ]),
    ),
  ],
  [
    "a tag for an event that is not in the file",
    withChange(
      (file) =>
        (file.tags = [{ transactionId: "txn-1", eventId: "e-missing" }]),
    ),
  ],
  [
    "the same transaction tagged twice",
    withChange(
      (file) =>
        (file.tags = [
          { transactionId: "txn-1", eventId: "e-wedding" },
          { transactionId: "txn-1", eventId: "e-trip" },
        ]),
    ),
  ],
  [
    "an entry for an event that is not in the file",
    withChange(
      (file) =>
        (file.manualEntries = [
          {
            id: "m-1",
            eventId: "e-missing",
            date: "2026-03-08",
            description: "Tip",
            amountCents: -5000,
          },
        ]),
    ),
  ],
  [
    "an entry with a text amount",
    withChange(
      (file) =>
        (file.manualEntries = [
          {
            id: "m-1",
            eventId: "e-wedding",
            date: "2026-03-08",
            description: "Tip",
            amountCents: "-50",
          },
        ]),
    ),
  ],
  [
    "an entry with a date that is not a date",
    withChange(
      (file) =>
        (file.manualEntries = [
          {
            id: "m-1",
            eventId: "e-wedding",
            date: "last week",
            description: "Tip",
            amountCents: -5000,
          },
        ]),
    ),
  ],
])("rejects %s", (_name, makeText) => {
  expectRejected(makeText());
});
