import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { Page } from "@playwright/test";
import { preview } from "vite";

const run = promisify(execFile);
const SECOND_VERSION_CLIENT_ID = "second-version.apps.googleusercontent.com";

async function build(folder: string, clientId: string) {
  await run(
    "npx",
    ["vite", "build", "--outDir", folder, "--emptyOutDir", "--bypass-lock"],
    {
      env: { ...process.env, VITE_GOOGLE_CLIENT_ID: clientId },
    },
  );
}

export async function serveFirstVersion(port: number) {
  const folder = await mkdtemp(path.join(tmpdir(), "versions-"));
  await build(folder, "");
  const server = await preview({
    build: { outDir: folder },
    preview: { port, strictPort: true },
    logLevel: "silent",
  });
  return {
    address: server.resolvedUrls!.local[0]!,
    publishSecondVersion: () => build(folder, SECOND_VERSION_CLIENT_ID),
    async stop() {
      await server.close();
      await rm(folder, { recursive: true, force: true });
    },
  };
}

export async function downloadNewVersion(page: Page) {
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const installed = new Promise<void>((resolve) => {
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing!;
        worker.addEventListener("statechange", () => {
          if (worker.state !== "installing") resolve();
        });
      });
    });
    await registration.update();
    await installed;
  });
}
