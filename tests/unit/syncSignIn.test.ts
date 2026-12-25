import { expect, test } from "vitest";
import {
  createGoogleAuthClient,
  READONLY_SHEETS_SCOPE,
  type TokenClientFactory,
} from "../../src/sync/googleAuth";
import { extractSpreadsheetId } from "../../src/sync/googleSheetsHelpers";

function authClientGranting(scopes: string[]) {
  const prompts: Array<string | undefined> = [];
  const factory: TokenClientFactory = async () => ({
    initTokenClient(config) {
      return {
        requestAccessToken(override) {
          prompts.push(override?.prompt);
          config.callback({
            access_token: `token-${prompts.length}`,
            scope: scopes[prompts.length - 1],
          });
        },
      };
    },
  });
  const auth = createGoogleAuthClient({
    clientId: "test-client-id",
    loadOAuth2: factory,
  });
  return { auth, prompts };
}

test("a sign-in without permission to read sheets is refused and not kept", async () => {
  const { auth, prompts } = authClientGranting([
    "openid",
    READONLY_SHEETS_SCOPE,
  ]);

  expect(await auth.getAccessToken()).toMatchObject({
    ok: false,
    error: expect.stringMatching(/permission/),
  });
  expect(await auth.getAccessToken()).toMatchObject({ ok: true });
  expect(prompts).toHaveLength(2);
});

test("after a token is cleared, the next sign-in asks which account", async () => {
  const { auth, prompts } = authClientGranting([
    READONLY_SHEETS_SCOPE,
    READONLY_SHEETS_SCOPE,
  ]);

  await auth.getAccessToken();
  auth.clearToken();
  await auth.getAccessToken();

  expect(prompts).toEqual([undefined, "select_account"]);
});

test.each([0, 1, 12])(
  "reads the ID from a link for Google account number %i",
  (account) => {
    expect(
      extractSpreadsheetId(
        `https://docs.google.com/spreadsheets/u/${account}/d/1TestSheetIdExample0001/edit#gid=0`,
      ),
    ).toBe("1TestSheetIdExample0001");
  },
);

test("reads the ID from an older Google Workspace link", () => {
  expect(
    extractSpreadsheetId(
      "https://docs.google.com/a/example.com/spreadsheets/d/1TestSheetIdExample0001/edit",
    ),
  ).toBe("1TestSheetIdExample0001");
});

test("a cancelled sign-in still asks which account the next time", async () => {
  const prompts: Array<string | undefined> = [];
  const auth = createGoogleAuthClient({
    clientId: "test-client-id",
    loadOAuth2: async () => ({
      initTokenClient: (config) => ({
        requestAccessToken(override) {
          prompts.push(override?.prompt);
          config.error_callback?.({ type: "popup_closed" });
        },
      }),
    }),
  });

  auth.clearToken();
  await auth.getAccessToken();
  await auth.getAccessToken();

  expect(prompts).toEqual(["select_account", "select_account"]);
});
