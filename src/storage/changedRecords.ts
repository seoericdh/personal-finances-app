export function changedRecords<Item>(before: Item[], after: Item[]): Item[] {
  const unchanged = new Set(before);
  return after.filter((item) => !unchanged.has(item));
}

export function withRecord<Item extends { id: string }>(
  records: Item[],
  record: Item,
): Item[] {
  const isKnown = records.some((existing) => existing.id === record.id);
  return isKnown
    ? records.map((existing) => (existing.id === record.id ? record : existing))
    : [...records, record];
}
