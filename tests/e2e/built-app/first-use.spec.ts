import { expect, test } from "../fixtures";

test("the built app opens on its first-use screen", async ({ page }) => {
  await page.goto("./");

  await expect(page.getByTestId("first-use-message")).toBeVisible();
});
