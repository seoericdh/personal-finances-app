import type { Transaction } from "../transactions/types";
import { STORES, loadAll, saveAll } from "./database";

export function loadTransactions(): Promise<Transaction[]> {
  return loadAll<Transaction>(STORES.transactions.name);
}

export function saveTransactions(transactions: Transaction[]): Promise<void> {
  return saveAll(STORES.transactions.name, transactions);
}
