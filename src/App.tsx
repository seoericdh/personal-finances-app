import { useEffect, useState } from "react";
import { listAccounts } from "./balances/accounts";
import { dailyHistory } from "./netWorth/history";
import { summarizeNetWorth } from "./netWorth/netWorth";
import { mergeBalances } from "./balances/mergeBalances";
import { parseBalanceFile } from "./balances/parseBalanceFile";
import type { Balance } from "./balances/types";
import { AccountsScreen } from "./screens/AccountsScreen";
import { ImportScreen, type ImportOutcome } from "./screens/ImportScreen";
import { OverviewScreen } from "./screens/OverviewScreen";
import { loadBalances, saveBalances } from "./storage/balanceStore";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "import", label: "Import" },
] as const;

type TabId = (typeof tabs)[number]["id"];

const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export function App() {
  const [selectedTab, setSelectedTab] = useState<TabId>("overview");
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);

  useEffect(() => {
    loadBalances().then(setBalances, () => setStorageFailed(true));
  }, []);

  async function importBalanceFile(text: string): Promise<ImportOutcome> {
    const parsed = parseBalanceFile(text);
    if (!parsed.ok) {
      return parsed;
    }
    const merged = mergeBalances(balances ?? [], parsed.balances);
    try {
      await saveBalances(merged.balances);
    } catch {
      return {
        ok: false,
        error: "The balances could not be saved in this browser.",
      };
    }
    setBalances(merged.balances);
    return { ok: true, counts: merged.counts };
  }

  if (storageFailed) {
    return (
      <p role="alert">Saved balances could not be opened in this browser.</p>
    );
  }
  if (balances === null) {
    return null;
  }

  const options = { today: new Date(), timeZone: TIME_ZONE };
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
            <ImportScreen onImportFile={importBalanceFile} />
          )}
        </div>
      </main>
    </div>
  );
}
