import type { Balance } from "../balances/types";
import { STORES, loadAll, saveAll } from "./database";

export function loadBalances(): Promise<Balance[]> {
  return loadAll<Balance>(STORES.balances.name);
}

export function saveBalances(balances: Balance[]): Promise<void> {
  return saveAll(STORES.balances.name, balances);
}
