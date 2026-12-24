import type { Page } from "@playwright/test";
import { expect } from "../fixtures";

export async function connectSheet(page: Page) {
  await page.getByRole("tab", { name: "Import" }).click();
  await page
    .getByLabel(/google sheet url or spreadsheet id/i)
    .fill("1TestSheetIdExample0001");
  await page.getByRole("button", { name: /connect sheet/i }).click();
}

export async function waitForOfflineCopy(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () =>
          Boolean((await navigator.serviceWorker.getRegistration())?.active),
        ),
      { message: "a service worker saves the app for offline use" },
    )
    .toBe(true);
  await page.reload();
}

export async function cachedAddresses(page: Page) {
  return page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(
      names.map(async (name) => (await caches.open(name)).keys()),
    );
    return requests.flat().map((request) => request.url);
  });
}
