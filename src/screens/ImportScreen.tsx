import { useState, type ChangeEvent } from "react";
import type { ImportCounts } from "../balances/types";

export type ImportOutcome =
  { ok: true; counts: ImportCounts } | { ok: false; error: string };

type ImportScreenProps = {
  onImportFile: (text: string) => Promise<ImportOutcome>;
};

export function ImportScreen({ onImportFile }: ImportScreenProps) {
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    input.value = "";
    setOutcome(await onImportFile(text));
  }

  return (
    <section className="screen sheet">
      <h1>Import balances</h1>
      <p>
        In Google Sheets, open the Balance History tab and download it as a CSV
        file. Then choose that file here.
      </p>
      <label className="primary-button file-button">
        Choose CSV file
        <input type="file" accept=".csv,text/csv" onChange={handleFileChosen} />
      </label>

      {outcome && !outcome.ok && (
        <p role="alert" className="import-error">
          {outcome.error}
        </p>
      )}
      {outcome?.ok && (
        <div role="status">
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
    </section>
  );
}
