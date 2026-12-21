export type WarningCounts = {
  outOfDateCount: number;
  leftOutCount: number;
};

function leftOutWarning(count: number) {
  const subject = count === 1 ? "1 account is" : `${count} accounts are`;
  return `${subject} left out because it is not marked as an asset or a liability, so the total is incomplete`;
}

function outOfDateWarning(count: number) {
  return count === 1
    ? "1 balance is out of date"
    : `${count} balances are out of date`;
}

export function describeWarnings({
  outOfDateCount,
  leftOutCount,
}: WarningCounts): string[] {
  const warnings: string[] = [];
  if (leftOutCount > 0) {
    warnings.push(leftOutWarning(leftOutCount));
  }
  if (outOfDateCount > 0) {
    warnings.push(outOfDateWarning(outOfDateCount));
  }
  return warnings;
}
