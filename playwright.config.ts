import { defineConfig, devices } from "@playwright/test";
import { FIXED_TIME_ZONE } from "./tests/support/fixed-time";

const APP_URL = "http://localhost:5173";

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
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run dev",
    url: APP_URL,
    reuseExistingServer: true,
  },
});
