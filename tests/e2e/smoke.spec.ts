import { FIXED_NOW, FIXED_TIME_ZONE } from "../support/fixed-time";
import { expect, test } from "./fixtures";

test("the app opens, and the browser has the fixed date and time zone", async ({
  page,
}, testInfo) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Personal Finances" }),
  ).toBeVisible();

  const browser = await page.evaluate(() => ({
    now: new Date().toISOString(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }));
  expect(browser).toEqual({
    now: FIXED_NOW.toISOString(),
    timeZone: FIXED_TIME_ZONE,
  });

  await page.screenshot({ path: testInfo.outputPath("opening-screen.png") });
});
