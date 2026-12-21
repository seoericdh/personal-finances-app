import { expect, test } from "vitest";
import {
  createGoogleAuthClient,
  READONLY_SHEETS_SCOPE,
  type TokenClientFactory,
} from "../../src/sync/googleAuth";

test("requests only read-only Google Sheets scope and reuses a valid token before expiry", async () => {
  let now = 1_000_000;
  const requests: Array<{ clientId: string; scope: string }> = [];

  const factory: TokenClientFactory = async () => ({
    initTokenClient(config) {
      return {
        requestAccessToken() {
          requests.push({ clientId: config.client_id, scope: config.scope });
          config.callback({
            access_token: `token-${requests.length}`,
            expires_in: 3600,
          });
        },
      };
    },
  });

  const auth = createGoogleAuthClient({
    clientId: "test-client-id.apps.googleusercontent.com",
    loadOAuth2: factory,
    now: () => now,
  });

  const first = await auth.getAccessToken();
  expect(first).toEqual({ ok: true, accessToken: "token-1" });
  expect(requests).toEqual([
    {
      clientId: "test-client-id.apps.googleusercontent.com",
      scope: READONLY_SHEETS_SCOPE,
    },
  ]);

  now += 10 * 60 * 1000;
  const second = await auth.getAccessToken();
  expect(second).toEqual({ ok: true, accessToken: "token-1" });
  expect(requests).toHaveLength(1);
});

test("prompts again after the token expires or is cleared", async () => {
  let now = 1_000_000;
  let count = 0;

  const factory: TokenClientFactory = async () => ({
    initTokenClient(config) {
      return {
        requestAccessToken() {
          count += 1;
          config.callback({
            access_token: `token-${count}`,
            expires_in: 3600,
          });
        },
      };
    },
  });

  const auth = createGoogleAuthClient({
    clientId: "test-client-id.apps.googleusercontent.com",
    loadOAuth2: factory,
    now: () => now,
  });

  expect(await auth.getAccessToken()).toEqual({
    ok: true,
    accessToken: "token-1",
  });

  now += 3600 * 1000;
  expect(await auth.getAccessToken()).toEqual({
    ok: true,
    accessToken: "token-2",
  });

  auth.clearToken();
  expect(await auth.getAccessToken()).toEqual({
    ok: true,
    accessToken: "token-3",
  });
});

test("returns plain-language errors when sign-in is cancelled or pop-ups are blocked", async () => {
  const cancelledFactory: TokenClientFactory = async () => ({
    initTokenClient(config) {
      return {
        requestAccessToken() {
          config.error_callback?.({ type: "popup_closed" });
        },
      };
    },
  });

  const cancelledAuth = createGoogleAuthClient({
    clientId: "test-client-id.apps.googleusercontent.com",
    loadOAuth2: cancelledFactory,
  });
  const cancelled = await cancelledAuth.getAccessToken();
  expect(cancelled.ok).toBe(false);
  if (!cancelled.ok) {
    expect(cancelled.error).toMatch(/cancelled/i);
  }

  const blockedFactory: TokenClientFactory = async () => ({
    initTokenClient(config) {
      return {
        requestAccessToken() {
          config.error_callback?.({ type: "popup_failed_to_open" });
        },
      };
    },
  });

  const blockedAuth = createGoogleAuthClient({
    clientId: "test-client-id.apps.googleusercontent.com",
    loadOAuth2: blockedFactory,
  });
  const blocked = await blockedAuth.getAccessToken();
  expect(blocked.ok).toBe(false);
  if (!blocked.ok) {
    expect(blocked.error).toMatch(/blocked/i);
    expect(blocked.error).toMatch(/pop-?ups/i);
  }
});
