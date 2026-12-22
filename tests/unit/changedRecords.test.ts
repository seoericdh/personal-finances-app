import { expect, test } from "vitest";
import { changedRecords } from "../../src/storage/changedRecords";

test("only new and replaced records need saving", () => {
  const kept = { id: "1" };
  const replaced = { id: "2" };
  const replacement = { id: "2" };
  const added = { id: "3" };

  expect(changedRecords([kept, replaced], [kept, replacement, added])).toEqual([
    replacement,
    added,
  ]);
});
