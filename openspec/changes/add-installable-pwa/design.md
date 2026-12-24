# Design

## Context

- The app is static files built by Vite. It has no server, and data is kept in IndexedDB and localStorage.
- The browser tests run against the Vite development server at `/`.
- GitHub Pages is already on. It builds from the root of `main` and shows the README.
- The Google client ID is read at build time from `VITE_GOOGLE_CLIENT_ID`, which comes from `.env.local` today.

## Goals / Non-Goals

**Goals:** an installable, offline-capable build, published automatically, with local development unchanged.

**Non-Goals:** see proposal.md. No "new version available" message and no in-app install button.

## Decisions

- **`vite-plugin-pwa` for the manifest and service worker.** A service worker is a script the browser keeps that can serve the app's files without a network. The plugin builds the list of files to keep, whose names change on every build. Writing it by hand was the alternative, and mistakes there leave people stuck on old versions. Version 2.0.0 declares support for Vite 8.
- **Keep only built files, with no runtime caching.** Google requests pass straight through.
- **New versions wait.** Use the plugin's `prompt` mode and show no prompt, so the new version takes over once all windows are closed. `autoUpdate` was rejected because it reloads an open window, possibly mid-sync.
- **Base path for builds only.** A base path is the folder part of the address. Builds use `/personal-finances-app/`; the development server stays at `/`, so existing tests and `http://localhost:5173` are unaffected.
- **Test the real build.** Service workers and base paths only show up in a build, so a separate Playwright project builds with a fake client ID and serves it with `vite preview` on port 5175. Its build folder is separate from `dist/` and ignored by git.
- **GitHub Actions to publish.** A workflow (a script GitHub runs on each push) installs, runs unit and browser tests, builds, and deploys to Pages. Committing built files to a branch was the alternative and adds noise to git.
- **Client ID as a repository variable, not a secret.** It is visible in the published JavaScript anyway, and this keeps it out of git.
- **Original icon** drawn as SVG in the repository, with PNG sizes generated once and committed.

## Risks / Trade-offs

- [All `seoericdh.github.io` sites share one browser origin, so another page published there could read this app's data] → Publish only trusted code under that account. A custom domain would separate it, and is out of scope.
- [The public address lets anyone load the app] → They get an empty app. The sign-in stays limited to the listed test users.
- [A broken service worker can keep an old version alive] → Test the update path, and keep the plugin's default service worker file name so a later build can replace it.
- [Clearing browser data erases the installed app's data] → Unchanged from today. Keep saving events to a file.
- [The offline check cannot prove Safari behaviour] → Automated checks cover Chromium. Chrome is the supported browser for installing.

## Migration Plan

1. Save events to a file from `http://localhost:5173`.
2. Add `https://seoericdh.github.io` to Authorized JavaScript origins.
3. Set the repository variable `VITE_GOOGLE_CLIENT_ID`.
4. Switch the Pages source to GitHub Actions, then push.
5. Open the published app, install it, connect the sheet, sync, and restore events.

Rollback: switch the Pages source back to the `main` branch. The local app and its data are untouched throughout.
