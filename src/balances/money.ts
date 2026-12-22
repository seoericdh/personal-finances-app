const AMOUNT = /^(-)?\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

export function parseAmount(text: string): number | null {
  let value = text.trim();
  let inBrackets = false;
  if (value.startsWith("(") && value.endsWith(")")) {
    inBrackets = true;
    value = value.slice(1, -1).trim();
  }

  const match = AMOUNT.exec(value);
  if (!match) {
    return null;
  }

  const [, minus, wholeDollars = "", fraction = ""] = match;
  if (inBrackets && minus) {
    return null;
  }
  const cents =
    Number(wholeDollars.replaceAll(",", "")) * 100 +
    Number(fraction.padEnd(2, "0"));
  const isNegative = inBrackets || minus === "-";
  return isNegative && cents !== 0 ? -cents : cents;
}

export function formatMoney(cents: number): string {
  const wholeDollars = Math.round(Math.abs(cents) / 100);
  const sign = cents < 0 && wholeDollars > 0 ? "-" : "";
  return `${sign}$${wholeDollars.toLocaleString("en-US")}`;
}
