import { useState, type ChangeEvent, type FormEvent } from "react";
import type { ImportCounts } from "../balances/types";
import type { SyncSettings } from "../storage/syncSettingsStore";
import { extractSpreadsheetId } from "../sync/googleSheetsHelpers";

export type ImportOutcome =
  { ok: true; counts: ImportCounts } | { ok: false; error: string };

export type SyncOutcome =
  | { ok: true; counts: ImportCounts; transactions: ImportOutcome }
  | { ok: false; error: string };

export type ImportResults = {
  balances: ImportOutcome | null;
  transactions: ImportOutcome | null;
  rejectedDuringSync: string | null;
};

type ImportScreenProps = {
  results: ImportResults;
  onResults: (change: (previous: ImportResults) => ImportResults) => void;
  googleClientId: string;
  syncSettings: SyncSettings | null;
  timeZone: string;
  isSyncing: boolean;
  onConnectSheet: (spreadsheetId: string) => void;
  onDisconnectSheet: () => void;
  onSyncSheet: () => Promise<SyncOutcome>;
  onImportFile: (text: string) => Promise<ImportOutcome>;
  onImportTransactions: (text: string) => Promise<ImportOutcome>;
};

function formatLastSynced(iso: string, timeZone: string): string {
  const date = new Date(iso);
  const datePart = date.toLocaleDateString("en-US", {
    timeZone,
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart} at ${timePart}`;
}

export function ImportScreen({
  googleClientId,
  syncSettings,
  timeZone,
  isSyncing,
  onConnectSheet,
  onDisconnectSheet,
  onSyncSheet,
  onImportFile,
  onImportTransactions,
  results,
  onResults,
}: ImportScreenProps) {
  const {
    balances: outcome,
    transactions: transactionOutcome,
    rejectedDuringSync,
  } = results;
  const [sheetInput, setSheetInput] = useState("");
  const [connectError, setConnectError] = useState<string | null>(null);

  function handleConnectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const spreadsheetId = extractSpreadsheetId(sheetInput);
    if (!spreadsheetId) {
      setConnectError(
        "Enter a Google Sheets URL or spreadsheet ID from your Tiller sheet.",
      );
      return;
    }
    setConnectError(null);
    setSheetInput("");
    onConnectSheet(spreadsheetId);
  }

  function handleDisconnect() {
    setConnectError(null);
    onDisconnectSheet();
  }

  async function handleSyncClick() {
    setConnectError(null);
    onResults((previous) => ({ ...previous, rejectedDuringSync: null }));
    const synced = await onSyncSheet();
    onResults((previous) => ({
      ...previous,
      balances: synced.ok ? { ok: true, counts: synced.counts } : synced,
      transactions: synced.ok ? synced.transactions : null,
    }));
  }

  function showFileResult(
    imported: ImportOutcome,
    slot: "balances" | "transactions",
  ) {
    if (!imported.ok && isSyncing) {
      onResults((previous) => ({
        ...previous,
        rejectedDuringSync: imported.error,
      }));
      return;
    }
    onResults(() => ({
      balances: null,
      transactions: null,
      rejectedDuringSync: null,
      [slot]: imported,
    }));
  }

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    input.value = "";
    const imported = await onImportFile(text);
    showFileResult(imported, "balances");
  }

  async function handleTransactionsChosen(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    input.value = "";
    const imported = await onImportTransactions(text);
    showFileResult(imported, "transactions");
  }

  const hasClientId = googleClientId.trim().length > 0;

  return (
    <section className="screen sheet">
      <h1>Import balances</h1>

      <section className="import-section">
        <h2>Sync from Google Sheets</h2>
        {!hasClientId ? (
          <p data-testid="sync-setup-notice" className="sync-notice">
            Google Sheets sync is not configured yet. Add{" "}
            <code>VITE_GOOGLE_CLIENT_ID</code> to a local{" "}
            <code>.env.local</code> file (see <code>.env.example</code> and the
            README) and restart the app. You can still import a CSV file below.
          </p>
        ) : (
          <>
            {!syncSettings ? (
              <form
                className="sheet-connect-form"
                onSubmit={handleConnectSubmit}
              >
                <label htmlFor="sheet-url">
                  Google Sheet URL or spreadsheet ID
                </label>
                <div className="sheet-connect-row">
                  <input
                    id="sheet-url"
                    type="text"
                    className="text-input"
                    value={sheetInput}
                    onChange={(event) => setSheetInput(event.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                  />
                  <button type="submit" className="secondary-button">
                    Connect sheet
                  </button>
                </div>
                {connectError && (
                  <p role="alert" className="import-error">
                    {connectError}
                  </p>
                )}
              </form>
            ) : (
              <div className="sheet-connected">
                <p className="sheet-connected-line">
                  Connected sheet:{" "}
                  <code data-testid="connected-sheet-id">
                    {syncSettings.spreadsheetId}
                  </code>
                </p>
                {syncSettings.lastSyncedAt && (
                  <p data-testid="last-synced" className="sheet-meta">
                    Last synced{" "}
                    {formatLastSynced(syncSettings.lastSyncedAt, timeZone)}
                  </p>
                )}
                <button
                  type="button"
                  className="link"
                  onClick={handleDisconnect}
                  disabled={isSyncing}
                >
                  Disconnect
                </button>
              </div>
            )}

            <div className="sync-actions">
              <button
                type="button"
                className="primary-button"
                disabled={!syncSettings || isSyncing}
                onClick={handleSyncClick}
              >
                {isSyncing ? "Syncing..." : "Sync from Google Sheets"}
              </button>
              {!syncSettings && (
                <p className="sheet-meta">
                  Connect a Google Sheet first to sync your Balance History and
                  Transactions tabs.
                </p>
              )}
            </div>
          </>
        )}
      </section>

      <section className="import-section">
        <h2>Upload a CSV file</h2>
        <p>
          In Google Sheets, open the Balance History tab and download it as a
          CSV file. Then choose that file here.
        </p>
        <label className="primary-button file-button">
          Choose CSV file
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChosen}
          />
        </label>
      </section>

      <section className="import-section">
        <h2>Upload transactions</h2>
        <p>
          In Google Sheets, open the Transactions tab and download it as a CSV
          file. Then choose that file here.
        </p>
        <label className="primary-button file-button">
          Choose transactions file
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleTransactionsChosen}
          />
        </label>
      </section>

      {rejectedDuringSync && (
        <p role="alert" className="import-error">
          Your uploaded file was not imported. {rejectedDuringSync}
        </p>
      )}
      {outcome && !outcome.ok && (
        <p role="alert" className="import-error">
          {outcome.error}
        </p>
      )}
      {outcome?.ok && (
        <div role="status" data-testid="balances-result">
          <p className="result-label">Balances</p>
          <ul className="import-result">
            <li>
              <b data-testid="import-added">{outcome.counts.added}</b>
              added
            </li>
            <li>
              <b data-testid="import-updated">{outcome.counts.updated}</b>
              updated
            </li>
            <li>
              <b data-testid="import-unchanged">{outcome.counts.unchanged}</b>
              unchanged
            </li>
          </ul>
        </div>
      )}
      {transactionOutcome && !transactionOutcome.ok && (
        <p
          role="alert"
          className="import-error"
          data-testid="transactions-message"
        >
          {transactionOutcome.error}
        </p>
      )}
      {transactionOutcome?.ok && (
        <div role="status" data-testid="transactions-result">
          <p className="result-label">Transactions</p>
          <ul className="import-result">
            <li>
              <b data-testid="transactions-added">
                {transactionOutcome.counts.added}
              </b>
              added
            </li>
            <li>
              <b data-testid="transactions-updated">
                {transactionOutcome.counts.updated}
              </b>
              updated
            </li>
            <li>
              <b data-testid="transactions-unchanged">
                {transactionOutcome.counts.unchanged}
              </b>
              unchanged
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
