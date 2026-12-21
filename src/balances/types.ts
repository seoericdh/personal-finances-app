export type BalanceMoment =
  { kind: "instant"; utc: string } | { kind: "date"; date: string };

export type Balance = {
  key: string;
  accountId: string;
  accountName: string;
  institution: string;
  type: string;
  accountClass: string;
  moment: BalanceMoment;
  amountCents: number;
};

export type ImportCounts = {
  added: number;
  updated: number;
  unchanged: number;
};
