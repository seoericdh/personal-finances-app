import { expect, test } from "vitest";
import { parseBackupFile } from "../../src/events/backupFile";

const wedding = { id: "e-1", name: "Wedding", budgetCents: null };
const entry = {
  id: "m-1",
  eventId: "e-1",
  date: "2026-03-08",
  description: "Sample cash tip",
  amountCents: -5000,
};

function parse(events: object[], manualEntries: object[] = []) {
  return parseBackupFile(
    JSON.stringify({ version: 1, events, tags: [], manualEntries }),
  );
}

test("a valid event and entry are accepted", () => {
  expect(parse([wedding], [entry]).ok).toBe(true);
});

test.each([
  ["a blank event name", [{ ...wedding, name: "   " }], []],
  [
    "two names differing only in capitals",
    [wedding, { ...wedding, id: "e-2", name: "wedding" }],
    [],
  ],
  ["a date that does not exist", [wedding], [{ ...entry, date: "2026-02-31" }]],
  ["a blank description", [wedding], [{ ...entry, description: "  " }]],
  ["an amount of zero", [wedding], [{ ...entry, amountCents: 0 }]],
  [
    "an amount too large to add up",
    [wedding],
    [{ ...entry, amountCents: 1e300 }],
  ],
])("a backup with %s is rejected", (_problem, events, entries) => {
  expect(parse(events, entries).ok).toBe(false);
});

test.each([
  [
    "names differing only in surrounding spaces",
    [
      { ...wedding, name: " Wedding " },
      { ...wedding, id: "e-2" },
    ],
    [],
  ],
  ["a budget too large to add up", [{ ...wedding, budgetCents: 1e300 }], []],
  ["a blank event ID", [{ ...wedding, id: "  " }], []],
  ["a blank entry ID", [wedding], [{ ...entry, id: "  " }]],
])("a backup with %s is rejected", (_problem, events, entries) => {
  expect(parse(events, entries).ok).toBe(false);
});

test("spaces around a name and description are trimmed, as when typed", () => {
  const result = parse(
    [{ ...wedding, name: " Wedding " }],
    [{ ...entry, description: " Sample cash tip " }],
  );
  expect(result).toMatchObject({
    ok: true,
    data: {
      events: [{ name: "Wedding" }],
      manualEntries: [{ description: "Sample cash tip" }],
    },
  });
});
