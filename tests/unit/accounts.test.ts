import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { listAccounts } from "../../src/balances/accounts";
import { mergeBalances } from "../../src/balances/mergeBalances";
import { parseBalanceFile } from "../../src/balances/parseBalanceFile";
import type { Balance } from "../../src/balances/types";
import { FIXED_NOW, FIXED_TIME_ZONE } from "../support/fixed-time";

function fromFixture(name: string): Balance[] {
  const text = readFileSync(
    path.join(import.meta.dirname, "..", "fixtures", name),
    "utf-8",
  );
  const result = parseBalanceFile(text);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.balances;
}

function accountsIn(name: string) {
  return listAccounts(fromFixture(name), {
    today: FIXED_NOW,
    timeZone: FIXED_TIME_ZONE,
  });
}

function account(name: string, accountName: string) {
  const found = accountsIn(name).find((item) => item.name === accountName);
  if (!found) {
    throw new Error(`No account called ${accountName}`);
  }
  return found;
}

function instantBalance(
  accountId: string,
  utc: string,
  amountCents: number,
): Balance {
  return {
    key: `${accountId}|${utc}`,
    accountId,
    accountName: accountId,
    institution: "Sample Bank",
    type: "checking",
    accountClass: "Asset",
    moment: { kind: "instant", utc },
    amountCents,
  };
}

const options = { today: FIXED_NOW, timeZone: FIXED_TIME_ZONE };

test("lists every account with its latest balance, day and institution", () => {
  const accounts = accountsIn("valid-three-accounts.csv");
  expect(accounts.map((item) => item.name)).toEqual([
    "Test Brokerage",
    "Test Card",
    "Test Checking",
  ]);
  expect(account("valid-three-accounts.csv", "Test Checking")).toMatchObject({
    institution: "Sample Bank",
    balanceCents: 500000,
    balanceDay: "2026-03-18",
  });
});

test("an evening balance listed as the next day counts as that evening", () => {
  expect(account("time-zone-days.csv", "Evening Account").balanceDay).toBe(
    "2026-03-18",
  );
});

test("a daytime balance stays on its listed date", () => {
  expect(account("time-zone-days.csv", "Daytime Account").balanceDay).toBe(
    "2026-03-19",
  );
});

test("a balance with no time stays on its listed date", () => {
  expect(account("time-zone-days.csv", "Manual Account").balanceDay).toBe(
    "2026-03-19",
  );
});

test("the latest balance is chosen by time, not by order in the file", () => {
  const balances = [
    instantBalance("acct-a", "2026-03-18T20:00:00.000Z", 40000),
    instantBalance("acct-a", "2026-03-18T14:00:00.000Z", 90000),
  ];
  const [only] = listAccounts(balances, options);
  expect(only?.balanceCents).toBe(40000);
});

test("balances dated after today are ignored", () => {
  const balances = [
    instantBalance("acct-a", "2026-03-18T20:00:00.000Z", 40000),
    instantBalance("acct-a", "2026-03-25T20:00:00.000Z", 99900),
  ];
  const [only] = listAccounts(balances, options);
  expect(only?.balanceCents).toBe(40000);
});

test("a corrected past balance does not change the latest balance", () => {
  const first = mergeBalances([], fromFixture("corrected-before.csv"));
  const second = mergeBalances(
    first.balances,
    fromFixture("corrected-after.csv"),
  );
  const [only] = listAccounts(second.balances, options);
  expect(only).toMatchObject({
    balanceCents: 120000,
    balanceDay: "2026-03-12",
  });
});

test("a balance 8 days old is out of date", () => {
  expect(account("balance-ages.csv", "Eight Days Old").isOutOfDate).toBe(true);
});

test("a balance exactly 7 days old is not out of date", () => {
  expect(account("balance-ages.csv", "Seven Days Old").isOutOfDate).toBe(false);
});

test("a fresh balance is not out of date", () => {
  expect(account("valid-three-accounts.csv", "Test Checking").isOutOfDate).toBe(
    false,
  );
});

test("a blank Class is unclassified, and the others are classified", () => {
  expect(
    account("blank-class.csv", "Unclassified Account").classification,
  ).toBe("unclassified");
  expect(
    account("valid-three-accounts.csv", "Test Checking").classification,
  ).toBe("asset");
  expect(account("valid-three-accounts.csv", "Test Card").classification).toBe(
    "liability",
  );
});

test.each(["credit card", "Credit Card", "CREDIT", "credit"])(
  "a credit card is recognized by the Type %j",
  (type) => {
    const [only] = listAccounts(
      [
        {
          ...instantBalance("acct-a", "2026-03-18T20:00:00.000Z", 150000),
          type,
        },
      ],
      options,
    );
    expect(only?.kind).toBe("credit-card");
  },
);

test.each(["checking", "OTHER", "credit union"])(
  "an account with the Type %j is not a credit card",
  (type) => {
    const [only] = listAccounts(
      [
        {
          ...instantBalance("acct-a", "2026-03-18T20:00:00.000Z", 150000),
          type,
        },
      ],
      options,
    );
    expect(only?.kind).toBe("other");
  },
);

test("a credit card is recognized by its Type", () => {
  expect(account("cards.csv", "Owed Card").kind).toBe("credit-card");
  expect(account("valid-three-accounts.csv", "Test Checking").kind).toBe(
    "other",
  );
});
