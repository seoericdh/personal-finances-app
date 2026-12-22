import { expect, test } from "vitest";
import { accountHistory } from "../../src/balances/accountHistory";
import { listAccounts } from "../../src/balances/accounts";
import type { Balance } from "../../src/balances/types";
import { dailyHistory } from "../../src/netWorth/history";
import { netWorthOn } from "../../src/netWorth/netWorth";

const timeZone = "America/New_York";
const options = { today: new Date("2026-11-02T17:00:00Z"), timeZone };

function balance(utc: string, amountCents: number): Balance {
  return {
    key: `checking|${utc}`,
    accountId: "checking",
    accountName: "Sample Checking",
    institution: "Sample Bank",
    type: "checking",
    accountClass: "Asset",
    moment: { kind: "instant", utc },
    amountCents,
  };
}

const beforeClocksGoBack = balance("2026-11-01T05:45:00.000Z", 500000);
const afterClocksGoBack = balance("2026-11-01T06:15:00.000Z", 350000);

test.each([
  ["oldest first", [beforeClocksGoBack, afterClocksGoBack]],
  ["newest first", [afterClocksGoBack, beforeClocksGoBack]],
])(
  "the later balance wins in the repeated hour, given %s",
  (_order, balances) => {
    expect(netWorthOn(balances, "2026-11-01", timeZone).netWorthCents).toBe(
      350000,
    );
    expect(listAccounts(balances, options)[0]?.balanceCents).toBe(350000);
    expect(dailyHistory(balances, options).at(-1)?.netWorthCents).toBe(350000);
    expect(
      accountHistory(balances, "checking", options).at(-1)?.balanceCents,
    ).toBe(350000);
  },
);
