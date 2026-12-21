import { FirstUse } from "./FirstUse";

type OverviewScreenProps = {
  hasBalances: boolean;
  onImport: () => void;
};

export function OverviewScreen({ hasBalances, onImport }: OverviewScreenProps) {
  if (!hasBalances) {
    return <FirstUse onImport={onImport} />;
  }
  return <section className="screen sheet" />;
}
