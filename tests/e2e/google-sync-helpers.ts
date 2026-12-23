import { readFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

export type FakeAuthResponse =
  | { kind: "token"; accessToken: string; expiresIn?: number; scope?: string }
  | { kind: "cancel" }
  | { kind: "popup-blocked" };

export type FakeSheetsResponse =
  | { kind: "fixture"; fileName: string; delayMs?: number }
  | { kind: "error"; status: number; body?: unknown; delayMs?: number }
  | { kind: "network-error" };

export type GoogleSyncMock = {
  setAuthQueue: (responses: FakeAuthResponse[]) => void;
  setSheetsQueue: (responses: FakeSheetsResponse[]) => void;
  setTransactionsQueue: (responses: FakeSheetsResponse[]) => void;
  getAuthRequests: () => Promise<Array<{ clientId: string; scope: string }>>;
  getSheetsRequests: () => Array<{ url: string; authorization: string | null }>;
  getTransactionRequests: () => Array<{
    url: string;
    authorization: string | null;
  }>;
};

const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";
const SHEETS_API_PATTERN = "https://sheets.googleapis.com/v4/spreadsheets/**";

function loadSheetFixture(fileName: string): string {
  return readFileSync(
    path.join(import.meta.dirname, "..", "fixtures", "sheets", fileName),
    "utf-8",
  );
}

export async function installGoogleSyncMock(
  page: Page,
  initial: {
    auth?: FakeAuthResponse[];
    sheets?: FakeSheetsResponse[];
    transactions?: FakeSheetsResponse[];
  } = {},
): Promise<GoogleSyncMock> {
  let authQueue: FakeAuthResponse[] = initial.auth ?? [
    { kind: "token", accessToken: "fake-token-1", expiresIn: 3600 },
  ];
  let sheetsQueue: FakeSheetsResponse[] = initial.sheets ?? [
    { kind: "fixture", fileName: "valid-three-accounts.json" },
  ];
  let transactionsQueue: FakeSheetsResponse[] = initial.transactions ?? [
    { kind: "fixture", fileName: "valid-transactions.json" },
  ];
  const sheetsRequests: Array<{ url: string; authorization: string | null }> =
    [];
  const transactionRequests: Array<{
    url: string;
    authorization: string | null;
  }> = [];

  await page.exposeFunction(
    "__playwrightNextGoogleAuth",
    (clientId: string, scope: string) => {
      const next = authQueue.length > 1 ? authQueue.shift()! : authQueue[0]!;
      return { next, clientId, scope };
    },
  );

  await page.route(GIS_SCRIPT_URL, async (route) => {
    const body = `
      window.__playwrightAuthCalls = window.__playwrightAuthCalls || [];
      window.google = {
        accounts: {
          oauth2: {
            initTokenClient(config) {
              return {
                requestAccessToken() {
                  window.__playwrightAuthCalls.push({
                    clientId: config.client_id,
                    scope: config.scope,
                  });
                  window.__playwrightNextGoogleAuth(config.client_id, config.scope).then(({ next }) => {
                    if (next.kind === "token") {
                      config.callback({
                        access_token: next.accessToken,
                        expires_in: next.expiresIn ?? 3600,
                        scope: next.scope,
                      });
                    } else if (next.kind === "cancel") {
                      if (config.error_callback) {
                        config.error_callback({ type: "popup_closed" });
                      } else {
                        config.callback({ error: "access_denied" });
                      }
                    } else if (next.kind === "popup-blocked") {
                      if (config.error_callback) {
                        config.error_callback({ type: "popup_failed_to_open" });
                      } else {
                        config.callback({ error: "popup_failed_to_open" });
                      }
                    }
                  });
                }
              };
            }
          }
        }
      };
    `;
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body,
    });
  });

  await page.route(SHEETS_API_PATTERN, async (route) => {
    const request = route.request();
    const isTransactionsTab = request
      .url()
      .includes("/values/%27Transactions%27");
    const log = isTransactionsTab ? transactionRequests : sheetsRequests;
    const queue = isTransactionsTab ? transactionsQueue : sheetsQueue;
    log.push({
      url: request.url(),
      authorization: await request.headerValue("authorization"),
    });

    const next = queue.length > 1 ? queue.shift()! : queue[0]!;

    if (next.kind === "network-error") {
      await route.abort("failed");
      return;
    }

    if (next.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, next.delayMs));
    }

    if (next.kind === "fixture") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: loadSheetFixture(next.fileName),
      });
      return;
    }

    await route.fulfill({
      status: next.status,
      contentType: "application/json",
      body: JSON.stringify(next.body ?? { error: { message: "Error" } }),
    });
  });

  return {
    setAuthQueue(responses) {
      authQueue = [...responses];
    },
    setSheetsQueue(responses) {
      sheetsQueue = [...responses];
    },
    setTransactionsQueue(responses) {
      transactionsQueue = [...responses];
    },
    async getAuthRequests() {
      return page.evaluate(() => {
        const calls = (
          window as unknown as {
            __playwrightAuthCalls?: Array<{ clientId: string; scope: string }>;
          }
        ).__playwrightAuthCalls;
        return calls ?? [];
      });
    },
    getSheetsRequests() {
      return sheetsRequests;
    },
    getTransactionRequests() {
      return transactionRequests;
    },
  };
}
