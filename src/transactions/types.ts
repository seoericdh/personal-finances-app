export type Transaction = {
  id: string;
  date: string;
  description: string;
  category: string;
  amountCents: number;
  account: string;
};

export type TransactionImportCounts = {
  added: number;
  updated: number;
  unchanged: number;
};
