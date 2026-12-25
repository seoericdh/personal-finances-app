# Tasks

## 1. Installable and offline

- [x] 1.1 Add a Playwright project that builds the app with a fake client ID and serves it on port 5175 under `/personal-finances-app/`, and ignore its build folder in git, ESLint and Prettier; verify a first-use smoke test runs against it and existing tests still pass
- [x] 1.2 Write failing browser tests for the install, offline, offline sync, own-files-only, no-missing-files and Import tab scenarios; verify each fails for the expected reason
- [x] 1.3 Draw the app icon and generate its PNG sizes; verify by looking at each image
- [x] 1.4 Add `vite-plugin-pwa`, the manifest, the service worker and the build-only base path; verify the tests from 1.2 and `no-outside-requests` pass, and take screenshots of the built app online and offline

## 2. New versions

- [x] 2.1 Write tests for both update scenarios by building two versions; verify they fail if the app reloads itself or never updates
- [x] 2.2 Set the update behaviour; verify the tests pass and take a screenshot of the new version showing the saved data

## 3. Publishing

- [x] 3.1 Add the GitHub Actions workflow that tests, builds and deploys, and remove `_config.yml`; verify every command it runs succeeds locally
- [x] 3.2 Update `README.md` (install, Google origin, moving data) and `docs/context.md` (decision to publish); verify the steps match the app's labels

## 4. Go live (needs the owner's approval to push)

- [x] 4.1 Owner adds the new authorized origin in Google Cloud Console; verify it is listed
- [x] 4.2 Set the repository variable and switch the Pages source to GitHub Actions; verify with `gh`
- [x] 4.3 Push to `main`; verify the workflow succeeds and a screenshot of the published address shows the app
- [ ] 4.4 Owner installs the app, syncs and restores events; verify the owner confirms the Dock icon opens it with their data
