import { defineConfig, devices } from "@playwright/test";
import { FIXED_TIME_ZONE } from "./tests/support/fixed-time";

const APP_URL = "http://localhost:5173";
const NO_CLIENT_ID_URL = "http://localhost:5174";
const BUILT_APP_URL = "http://localhost:5175/personal-finances-app/";
const BUILT_APP_TESTS = "**/built-app/**";
const FAKE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: APP_URL,
    timezoneId: FIXED_TIME_ZONE,
    locale: "en-US",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: BUILT_APP_TESTS,
      grepInvert: /@no-client-id/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "phone",
      testIgnore: BUILT_APP_TESTS,
      grepInvert: /@no-client-id/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "desktop-no-client-id",
      testIgnore: BUILT_APP_TESTS,
      grep: /@no-client-id/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        baseURL: NO_CLIENT_ID_URL,
      },
    },
    {
      name: "phone-no-client-id",
      testIgnore: BUILT_APP_TESTS,
      grep: /@no-client-id/,
      use: {
        ...devices["Pixel 7"],
        baseURL: NO_CLIENT_ID_URL,
      },
    },
    {
      name: "built-app",
      testMatch: "**/built-app/*.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        baseURL: BUILT_APP_URL,
      },
    },
  ],
  webServer: [
    {
      command: "npx vite --bypass-lock",
      url: APP_URL,
      reuseExistingServer: false,
      env: {
        ...process.env,
        VITE_GOOGLE_CLIENT_ID: FAKE_CLIENT_ID,
      },
    },
    {
      command: "npx vite --port 5174 --bypass-lock",
      url: NO_CLIENT_ID_URL,
      reuseExistingServer: false,
      env: {
        ...process.env,
        VITE_GOOGLE_CLIENT_ID: "",
      },
    },
    {
      command:
        "npx vite build --outDir dist-pwa && npx vite preview --outDir dist-pwa --port 5175 --strictPort",
      url: BUILT_APP_URL,
      reuseExistingServer: false,
      env: {
        ...process.env,
        VITE_GOOGLE_CLIENT_ID: FAKE_CLIENT_ID,
      },
    },
  ],
});
