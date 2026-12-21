import { expect, test } from "vitest";
import { FIXED_NOW, FIXED_TIME_ZONE } from "../support/fixed-time";

test("unit tests run in the fixed time zone", () => {
  expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(
    FIXED_TIME_ZONE,
  );
});

test("the fixed moment is noon on March 20 in that time zone", () => {
  expect(FIXED_NOW.getFullYear()).toBe(2026);
  expect(FIXED_NOW.getMonth()).toBe(2);
  expect(FIXED_NOW.getDate()).toBe(20);
  expect(FIXED_NOW.getHours()).toBe(12);
});
