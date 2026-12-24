# Proposal

## Why

The app only runs after the owner starts it from a terminal. The owner wants to open it from a Dock icon like any other app.

## What Changes

- The app becomes a progressive web app (PWA): it can be installed, has its own icon and window, and opens offline.
- The app is published at `https://seoericdh.github.io/personal-finances-app/` each time changes are pushed to `main`, only if the tests pass.
- The published app can sync from Google Sheets.
- The README explains how to install it and how to move data from the local address.
- **BREAKING** The published app replaces the README page that GitHub Pages shows at that address today. The README stays readable on the repository page.
- **BREAKING** The published address starts with no data, because browsers keep data separately for each address. The owner moves events with the backup file and imports balances and transactions again.

Out of scope: a native `.app` file, phone-specific features, sharing data between devices, a custom domain, and automatic copying of data from the local address.

## Capabilities

### New Capabilities
- `installable-app`: publishing the app, installing it, using it offline and receiving new versions.

### Modified Capabilities

None. Import, sync, events and net worth behave as before.

## Impact

- New: `.github/workflows/`, app icons, browser tests for the built app.
- Changed: `vite.config.ts`, `playwright.config.ts`, `package.json`, `README.md`, `docs/context.md`, ignore lists.
- Removed: `_config.yml`, used only by the README page.
- New development dependency: `vite-plugin-pwa`.
- Settings outside the code: the GitHub Pages source, a GitHub repository variable for the Google client ID, and a new authorized origin in Google Cloud Console.
