import { expect, test as base } from "@playwright/test";
import { FIXED_NOW } from "../support/fixed-time";

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(FIXED_NOW);
    await use(page);
  },
});

export { expect };
