type FirstUseProps = {
  onImport: () => void;
};

export function FirstUse({ onImport }: FirstUseProps) {
  return (
    <section className="screen first-use">
      <div data-testid="first-use-message">
        <h1>See where you stand</h1>
        <p>
          Import your balances from Tiller to see your net worth and how it
          changes each day.
        </p>
      </div>
      <button className="primary-button" onClick={onImport}>
        Import balances
      </button>
    </section>
  );
}
