import Papa from "papaparse";

export type CsvReadResult =
  | { ok: true; columns: string[]; rows: Record<string, string>[] }
  | { ok: false; error: string };

const BROKEN_QUOTES =
  "The file has a quotation mark that is never closed or is out of place, so nothing was imported.";

type ParsedRow = Record<string, string> & { __parsed_extra?: string[] };

function hasExtraValues(row: ParsedRow) {
  return (row.__parsed_extra ?? []).some((value) => value.trim() !== "");
}

function withoutExtraValues(row: ParsedRow): Record<string, string> {
  const columnValues = { ...row };
  delete columnValues.__parsed_extra;
  return columnValues;
}

export function readCsv(text: string): CsvReadResult {
  const parsed = Papa.parse<ParsedRow>(text, {
    header: true,
    skipEmptyLines: false,
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
  });

  if (parsed.errors.some((error) => error.type === "Quotes")) {
    return { ok: false, error: BROKEN_QUOTES };
  }
  const extraAt = parsed.data.findIndex(hasExtraValues);
  if (extraAt >= 0) {
    return {
      ok: false,
      error: `Row ${extraAt + 2}: there are more values than there are columns.`,
    };
  }
  return {
    ok: true,
    columns: parsed.meta.fields ?? [],
    rows: parsed.data.map(withoutExtraValues),
  };
}
