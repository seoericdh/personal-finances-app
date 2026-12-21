import { useState } from "react";
import { AccountsScreen } from "./screens/AccountsScreen";
import { ImportScreen } from "./screens/ImportScreen";
import { OverviewScreen } from "./screens/OverviewScreen";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "import", label: "Import" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function App() {
  const [selectedTab, setSelectedTab] = useState<TabId>("overview");
  const importedBalanceCount = 0;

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
              hasBalances={importedBalanceCount > 0}
              onImport={() => setSelectedTab("import")}
            />
          )}
          {selectedTab === "accounts" && <AccountsScreen />}
          {selectedTab === "import" && <ImportScreen />}
        </div>
      </main>
    </div>
  );
}
