import { useLatestState } from "./storage/useLatestState";
import {
  changedRecords,
  keepChangesSince,
  withRecord,
} from "./storage/changedRecords";
import { useEffect, useRef, useState } from "react";
import { listAccounts } from "./balances/accounts";
import { mergeBalances } from "./balances/mergeBalances";
import { parseBalanceFile } from "./balances/parseBalanceFile";
import { mergeTransactions } from "./transactions/mergeTransactions";
import { parseTransactionFile } from "./transactions/parseTransactionFile";
import type { Transaction } from "./transactions/types";
import type { Balance } from "./balances/types";
import { dailyHistory } from "./netWorth/history";
import { summarizeNetWorth } from "./netWorth/netWorth";
import { AccountsScreen } from "./screens/AccountsScreen";
import { EventsScreen } from "./screens/EventsScreen";
import type { EventData } from "./events/backupFile";
import type { EventTag, ManualEntry, SpendingEvent } from "./events/types";
import {
  deleteEventAndItsData,
  loadEventTags,
  loadEvents,
  loadManualEntries,
  removeEventTag,
  removeManualEntry,
  replaceEventData,
  saveEventTags,
  saveEvents,
  saveManualEntry,
} from "./storage/eventStore";
import {
  ImportScreen,
  type ImportOutcome,
  type ImportResults,
  type SyncOutcome,
} from "./screens/ImportScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { loadBalances, saveBalances } from "./storage/balanceStore";
import { loadTransactions, saveTransactions } from "./storage/transactionStore";
import {
  clearSyncSettings,
  loadSyncSettings,
  saveSyncSettings,
  type SyncSettings,
} from "./storage/syncSettingsStore";
import {
  createGoogleAuthClient,
  type GoogleAuthClient,
} from "./sync/googleAuth";
import { fetchBalanceHistory, fetchTransactions } from "./sync/googleSheets";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "import", label: "Import" },
  { id: "events", label: "Events" },
] as const;

type TabId = (typeof tabs)[number]["id"];

const NO_IMPORT_RESULTS: ImportResults = {
  balances: null,
  transactions: null,
  rejectedDuringSync: null,
};

const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();

export function App() {
  const [selectedTab, setSelectedTab] = useState<TabId>("overview");
  const [balances, updateBalances, latestBalances] = useLatestState<
    Balance[] | null
  >(null);
  const [transactions, updateTransactions, latestTransactions] = useLatestState<
    Transaction[] | null
  >(null);
  const [importResults, setImportResults] = useState(NO_IMPORT_RESULTS);
  const [events, setEvents] = useState<SpendingEvent[] | null>(null);
  const [eventTags, setEventTags] = useState<EventTag[]>([]);
  const [manualEntries, setManualEntries] = useState<ManualEntry[]>([]);
  const [storageFailed, setStorageFailed] = useState(false);
  const [syncSettings, setSyncSettings] = useState<SyncSettings | null>(() =>
    loadSyncSettings(),
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const authClientRef = useRef<GoogleAuthClient | null>(null);

  if (!authClientRef.current && GOOGLE_CLIENT_ID) {
    authClientRef.current = createGoogleAuthClient({
      clientId: GOOGLE_CLIENT_ID,
    });
  }

  useEffect(() => {
    Promise.all([
      loadBalances(),
      loadTransactions(),
      loadEvents(),
      loadEventTags(),
      loadManualEntries(),
    ]).then(
      ([
        loadedBalances,
        loadedTransactions,
        loadedEvents,
        loadedTags,
        loadedEntries,
      ]) => {
        updateBalances(() => loadedBalances);
        updateTransactions(() => loadedTransactions);
        setEvents(loadedEvents);
        setEventTags(loadedTags);
        setManualEntries(loadedEntries);
      },
      () => setStorageFailed(true),
    );
  }, [updateBalances, updateTransactions]);

  async function persistMergedBalances(
    incoming: Balance[],
    atStart = latestBalances.current ?? [],
  ): Promise<ImportOutcome> {
    const latest = latestBalances.current ?? [];
    const merged = mergeBalances(
      latest,
      keepChangesSince(atStart, latest, incoming, (balance) => balance.key),
    );
    const changes = changedRecords(latest, merged.balances);
    try {
      await saveBalances(changes);
    } catch {
      return {
        ok: false,
        error: "The balances could not be saved in this browser.",
      };
    }
    updateBalances((current) => mergeBalances(current ?? [], changes).balances);
    return { ok: true, counts: merged.counts };
  }

  async function importBalanceFile(text: string): Promise<ImportOutcome> {
    const parsed = parseBalanceFile(text);
    if (!parsed.ok) {
      return parsed;
    }
    return persistMergedBalances(parsed.balances);
  }

  async function persistMergedTransactions(
    incoming: Transaction[],
    atStart = latestTransactions.current ?? [],
  ): Promise<ImportOutcome> {
    const latest = latestTransactions.current ?? [];
    const merged = mergeTransactions(
      latest,
      keepChangesSince(atStart, latest, incoming, (item) => item.id),
    );
    const changes = changedRecords(latest, merged.transactions);
    try {
      await saveTransactions(changes);
    } catch {
      return {
        ok: false,
        error: "The transactions could not be saved in this browser.",
      };
    }
    updateTransactions(
      (current) => mergeTransactions(current ?? [], changes).transactions,
    );
    return { ok: true, counts: merged.counts };
  }

  async function importTransactionFile(text: string): Promise<ImportOutcome> {
    const parsed = parseTransactionFile(text);
    if (!parsed.ok) {
      return parsed;
    }
    return persistMergedTransactions(parsed.transactions);
  }

  async function syncTransactions(
    spreadsheetId: string,
    accessToken: string,
    atStart: Transaction[],
  ): Promise<ImportOutcome> {
    const fetched = await fetchTransactions(spreadsheetId, accessToken);
    if (!fetched.ok) {
      if (fetched.unauthorized) {
        authClientRef.current?.clearToken();
      }
      return {
        ok: false,
        error: `Transactions were not synced. ${fetched.error}`,
      };
    }
    return persistMergedTransactions(fetched.transactions, atStart);
  }

  async function persistEvent(changed: SpendingEvent): Promise<string | null> {
    try {
      await saveEvents([changed]);
    } catch {
      return "The event could not be saved in this browser.";
    }
    setEvents((current) => withRecord(current ?? [], changed));
    return null;
  }

  function createEvent(name: string) {
    return persistEvent({ id: crypto.randomUUID(), name, budgetCents: null });
  }

  async function changeEvent(eventId: string, change: Partial<SpendingEvent>) {
    const existing = events?.find((event) => event.id === eventId);
    return existing ? persistEvent({ ...existing, ...change }) : null;
  }

  async function restoreEvents(data: EventData): Promise<string | null> {
    try {
      await replaceEventData(data);
    } catch {
      return "The events could not be restored in this browser.";
    }
    setEvents(data.events);
    setEventTags(data.tags);
    setManualEntries(data.manualEntries);
    return null;
  }

  async function deleteEvent(eventId: string): Promise<string | null> {
    try {
      await deleteEventAndItsData(eventId);
    } catch {
      return "The event could not be deleted in this browser.";
    }
    setEvents((current) =>
      (current ?? []).filter((event) => event.id !== eventId),
    );
    setEventTags((current) => current.filter((tag) => tag.eventId !== eventId));
    setManualEntries((current) =>
      current.filter((entry) => entry.eventId !== eventId),
    );
    return null;
  }

  async function addTransactionsToEvent(
    eventId: string,
    transactionIds: string[],
  ): Promise<string | null> {
    const added: EventTag[] = transactionIds.map((transactionId) => ({
      transactionId,
      eventId,
    }));
    try {
      await saveEventTags(added);
    } catch {
      return "The transactions could not be added in this browser.";
    }
    setEventTags((current) => [
      ...current.filter((tag) => !transactionIds.includes(tag.transactionId)),
      ...added,
    ]);
    return null;
  }

  async function removeTransactionFromEvent(
    transactionId: string,
  ): Promise<string | null> {
    try {
      await removeEventTag(transactionId);
    } catch {
      return "The transaction could not be removed in this browser.";
    }
    setEventTags((current) =>
      current.filter((tag) => tag.transactionId !== transactionId),
    );
    return null;
  }

  async function saveEntry(entry: ManualEntry): Promise<string | null> {
    try {
      await saveManualEntry(entry);
    } catch {
      return "The entry could not be saved in this browser.";
    }
    setManualEntries((current) => withRecord(current, entry));
    return null;
  }

  async function deleteEntry(entryId: string): Promise<string | null> {
    try {
      await removeManualEntry(entryId);
    } catch {
      return "The entry could not be deleted in this browser.";
    }
    setManualEntries((current) =>
      current.filter((entry) => entry.id !== entryId),
    );
    return null;
  }

  function handleConnectSheet(spreadsheetId: string) {
    const nextSettings: SyncSettings = {
      spreadsheetId,
      lastSyncedAt: null,
    };
    saveSyncSettings(nextSettings);
    setSyncSettings(nextSettings);
  }

  function handleDisconnectSheet() {
    authClientRef.current?.clearToken();
    clearSyncSettings();
    setSyncSettings(null);
  }

  async function handleSyncSheet(): Promise<SyncOutcome> {
    if (!syncSettings || !authClientRef.current || isSyncing) {
      return {
        ok: false,
        error: "Connect a Google Sheet first.",
      };
    }

    setIsSyncing(true);
    const balancesAtStart = latestBalances.current ?? [];
    const transactionsAtStart = latestTransactions.current ?? [];
    try {
      const tokenResult = await authClientRef.current.getAccessToken();
      if (!tokenResult.ok) {
        return tokenResult;
      }

      const fetched = await fetchBalanceHistory(
        syncSettings.spreadsheetId,
        tokenResult.accessToken,
      );
      if (!fetched.ok) {
        if (fetched.unauthorized) {
          authClientRef.current.clearToken();
        }
        return { ok: false, error: fetched.error };
      }

      const outcome = await persistMergedBalances(
        fetched.balances,
        balancesAtStart,
      );
      if (!outcome.ok) {
        return outcome;
      }
      const updatedSettings: SyncSettings = {
        spreadsheetId: syncSettings.spreadsheetId,
        lastSyncedAt: new Date().toISOString(),
      };
      saveSyncSettings(updatedSettings);
      setSyncSettings(updatedSettings);

      const transactionsOutcome = await syncTransactions(
        syncSettings.spreadsheetId,
        tokenResult.accessToken,
        transactionsAtStart,
      );
      return {
        ok: true,
        counts: outcome.counts,
        transactions: transactionsOutcome,
      };
    } finally {
      setIsSyncing(false);
    }
  }

  if (storageFailed) {
    return (
      <p role="alert">Saved balances could not be opened in this browser.</p>
    );
  }
  if (balances === null || transactions === null || events === null) {
    return null;
  }

  const options = { today: new Date(), timeZone: TIME_ZONE };
  const today = options.today.toLocaleDateString("en-CA", {
    timeZone: TIME_ZONE,
  });
  const accounts = listAccounts(balances, options);
  const history = dailyHistory(balances, options);
  const summary =
    balances.length > 0 ? summarizeNetWorth(balances, options) : null;

  return (
    <div className="app">
      <div role="tablist" aria-label="Main" className="tabs">
        {tabs.map((tab) => {
          const isSelected = tab.id === selectedTab;
          return (
            <button
              key={tab.id}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={isSelected ? `panel-${tab.id}` : undefined}
              className="tab"
              onClick={() => setSelectedTab(tab.id)}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      <main>
        <div
          role="tabpanel"
          id={`panel-${selectedTab}`}
          aria-labelledby={`tab-${selectedTab}`}
          className="panel"
        >
          {selectedTab === "overview" && (
            <OverviewScreen
              summary={summary}
              history={history}
              onImport={() => setSelectedTab("import")}
              onShowAccounts={() => setSelectedTab("accounts")}
            />
          )}
          {selectedTab === "accounts" && (
            <AccountsScreen
              accounts={accounts}
              balances={balances}
              today={options.today}
              timeZone={options.timeZone}
            />
          )}
          {selectedTab === "import" && (
            <ImportScreen
              googleClientId={GOOGLE_CLIENT_ID}
              syncSettings={syncSettings}
              timeZone={TIME_ZONE}
              isSyncing={isSyncing}
              results={importResults}
              onResults={setImportResults}
              onConnectSheet={handleConnectSheet}
              onDisconnectSheet={handleDisconnectSheet}
              onSyncSheet={handleSyncSheet}
              onImportFile={importBalanceFile}
              onImportTransactions={importTransactionFile}
            />
          )}
          {selectedTab === "events" && (
            <EventsScreen
              events={events}
              transactions={transactions}
              tags={eventTags}
              manualEntries={manualEntries}
              today={today}
              onGoToImport={() => setSelectedTab("import")}
              onAddTransactions={addTransactionsToEvent}
              onRemoveTransaction={removeTransactionFromEvent}
              onSaveEntry={saveEntry}
              onDeleteEntry={deleteEntry}
              onCreateEvent={createEvent}
              onRenameEvent={(eventId, name) => changeEvent(eventId, { name })}
              onSetBudget={(eventId, budgetCents) =>
                changeEvent(eventId, { budgetCents })
              }
              onDeleteEvent={deleteEvent}
              onRestoreEvents={restoreEvents}
            />
          )}
        </div>
      </main>
    </div>
  );
}
