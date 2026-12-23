export const READONLY_SHEETS_SCOPE =
  "https://www.googleapis.com/auth/spreadsheets.readonly";

const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";
const EXPIRY_BUFFER_MS = 60_000;

export type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
};

export type TokenClientError = {
  type?: string;
};

export type TokenClientConfig = {
  client_id: string;
  scope: string;
  callback: (response: TokenResponse) => void;
  error_callback?: (error: TokenClientError) => void;
};

export type GoogleOAuth2 = {
  initTokenClient: (config: TokenClientConfig) => {
    requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
  };
};

export type TokenClientFactory = () => Promise<GoogleOAuth2>;

export type AccessTokenResult =
  { ok: true; accessToken: string } | { ok: false; error: string };

export type GoogleAuthClient = {
  getAccessToken: () => Promise<AccessTokenResult>;
  clearToken: () => void;
};

type WindowWithGoogle = Window & {
  google?: {
    accounts?: {
      oauth2?: GoogleOAuth2;
    };
  };
};

let scriptPromise: Promise<GoogleOAuth2> | null = null;

function loadGoogleOAuth2Script(): Promise<GoogleOAuth2> {
  const existing = (window as WindowWithGoogle).google?.accounts?.oauth2;
  if (existing) {
    return Promise.resolve(existing);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<GoogleOAuth2>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const oauth2 = (window as WindowWithGoogle).google?.accounts?.oauth2;
      if (oauth2) {
        resolve(oauth2);
      } else {
        scriptPromise = null;
        reject(new Error("Google sign-in failed to initialize."));
      }
    };
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error("Could not reach Google to sign in."));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

function authErrorMessage(code: string | undefined): string {
  if (code === "popup_failed_to_open") {
    return "The Google sign-in window was blocked. Allow pop-ups for this site and try again.";
  }
  if (code === "popup_closed" || code === "access_denied") {
    return "Google sign-in was cancelled. Your saved balances were not changed.";
  }
  return "Google sign-in could not be completed. Please try again.";
}

const MISSING_PERMISSION =
  "Google did not give permission to read your spreadsheets. Click Sync again and tick the box that allows it.";

function lacksSheetsPermission(grantedScopes: string | undefined) {
  return (
    grantedScopes !== undefined &&
    !grantedScopes.split(" ").includes(READONLY_SHEETS_SCOPE)
  );
}

type AuthClientOptions = {
  clientId: string;
  loadOAuth2?: TokenClientFactory;
  now?: () => number;
};

export function createGoogleAuthClient({
  clientId,
  loadOAuth2 = loadGoogleOAuth2Script,
  now = () => Date.now(),
}: AuthClientOptions): GoogleAuthClient {
  let cachedToken: { value: string; expiresAtMs: number } | null = null;

  let shouldAskWhichAccount = false;

  return {
    clearToken() {
      cachedToken = null;
      shouldAskWhichAccount = true;
    },

    async getAccessToken(): Promise<AccessTokenResult> {
      if (cachedToken && now() < cachedToken.expiresAtMs) {
        return { ok: true, accessToken: cachedToken.value };
      }

      let oauth2: GoogleOAuth2;
      try {
        oauth2 = await loadOAuth2();
      } catch {
        return {
          ok: false,
          error:
            "Could not reach Google Sheets. Check your internet connection and try again.",
        };
      }

      return new Promise<AccessTokenResult>((resolve) => {
        const tokenClient = oauth2.initTokenClient({
          client_id: clientId,
          scope: READONLY_SHEETS_SCOPE,
          callback(response) {
            if (response.error || !response.access_token) {
              resolve({ ok: false, error: authErrorMessage(response.error) });
              return;
            }
            if (lacksSheetsPermission(response.scope)) {
              shouldAskWhichAccount = true;
              resolve({ ok: false, error: MISSING_PERMISSION });
              return;
            }
            shouldAskWhichAccount = false;
            const expiresInSeconds = response.expires_in ?? 3600;
            const lifetimeMs = Math.max(
              0,
              expiresInSeconds * 1000 - EXPIRY_BUFFER_MS,
            );
            cachedToken = {
              value: response.access_token,
              expiresAtMs: now() + lifetimeMs,
            };
            resolve({ ok: true, accessToken: response.access_token });
          },
          error_callback(error) {
            resolve({ ok: false, error: authErrorMessage(error.type) });
          },
        });
        tokenClient.requestAccessToken(
          shouldAskWhichAccount ? { prompt: "select_account" } : undefined,
        );
      });
    },
  };
}
