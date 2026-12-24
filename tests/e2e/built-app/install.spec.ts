import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";
import { expect, test } from "../fixtures";

type Manifest = {
  name: string;
  display: string;
  start_url: string;
  icons: { src: string; sizes: string; purpose?: string }[];
};

test("Chrome finds everything it needs to install the app", async ({
  baseURL,
}) => {
  const profile = await mkdtemp(path.join(tmpdir(), "installable-"));
  const context = await chromium.launchPersistentContext(profile);
  try {
    const page = await context.newPage();
    await page.goto(baseURL!);
    const devtools = await context.newCDPSession(page);
    const { url, data } = await devtools.send("Page.getAppManifest");

    expect(url, "the page links a manifest").not.toBe("");
    const manifest = JSON.parse(data!) as Manifest;
    expect(manifest.name).toBe("Personal Finances");
    expect(manifest.display).toBe("standalone");
    expect(new URL(manifest.start_url, url).href).toBe(baseURL);
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
    for (const icon of manifest.icons) {
      const response = await page.request.get(new URL(icon.src, url).href);
      expect(response.status(), icon.src).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
    }
    const { installabilityErrors } = await devtools.send(
      "Page.getInstallabilityErrors",
    );
    expect(installabilityErrors).toEqual([]);
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("tabs, styles, fonts and icons load with none missing", async ({
  page,
}) => {
  const missing: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) missing.push(response.url());
  });
  page.on("requestfailed", (request) => missing.push(request.url()));

  await page.goto("./");
  for (const name of ["Accounts", "Import", "Events", "Overview"]) {
    await page.getByRole("tab", { name }).click();
  }

  await expect(page.getByTestId("first-use-message")).toBeVisible();
  expect(
    await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('16px "Archivo Variable"');
    }),
  ).toBe(true);
  const iconLinks = page.locator('link[rel="icon"], link[rel$="touch-icon"]');
  await expect(iconLinks).toHaveCount(2);
  for (const link of await iconLinks.all()) {
    const href = await link.getAttribute("href");
    const response = await page.request.get(new URL(href!, page.url()).href);
    expect(response.headers()["content-type"], href!).toBe("image/png");
  }
  expect(missing).toEqual([]);
});

test("the Import tab offers Google sync with no setup message", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("tab", { name: "Import" }).click();

  await expect(
    page.getByRole("button", { name: /connect sheet/i }),
  ).toBeVisible();
  await expect(page.getByText(/VITE_GOOGLE_CLIENT_ID/)).toHaveCount(0);
});
