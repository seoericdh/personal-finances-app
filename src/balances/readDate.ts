const DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/;
export function readDate(
  text: string,
): { year: number; month: number; day: number } | null {
  const match = DATE_PATTERN.exec(text);
  if (!match) {
    return null;
  }
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year =
    match[3]!.length === 2 ? 2000 + Number(match[3]) : Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day;
  return isRealDate ? { year, month, day } : null;
}
