import type { EventData } from "../events/backupFile";
import type { EventTag, ManualEntry, SpendingEvent } from "../events/types";
import { STORES, deleteItem, loadAll, openDatabase, saveAll } from "./database";

export function loadEvents(): Promise<SpendingEvent[]> {
  return loadAll<SpendingEvent>(STORES.events.name);
}

export function loadEventTags(): Promise<EventTag[]> {
  return loadAll<EventTag>(STORES.eventTags.name);
}

export function loadManualEntries(): Promise<ManualEntry[]> {
  return loadAll<ManualEntry>(STORES.manualEntries.name);
}

export function saveEvents(events: SpendingEvent[]): Promise<void> {
  return saveAll(STORES.events.name, events);
}

export async function deleteEventAndItsData(eventId: string): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const names = [
      STORES.events.name,
      STORES.eventTags.name,
      STORES.manualEntries.name,
    ];
    const transaction = database.transaction(names, "readwrite");
    transaction.objectStore(STORES.events.name).delete(eventId);

    const tags = transaction.objectStore(STORES.eventTags.name);
    tags.getAll().onsuccess = (event) => {
      for (const tag of (event.target as IDBRequest<EventTag[]>).result) {
        if (tag.eventId === eventId) {
          tags.delete(tag.transactionId);
        }
      }
    };

    const entries = transaction.objectStore(STORES.manualEntries.name);
    entries.getAll().onsuccess = (event) => {
      for (const entry of (event.target as IDBRequest<ManualEntry[]>).result) {
        if (entry.eventId === eventId) {
          entries.delete(entry.id);
        }
      }
    };

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export function saveEventTags(tags: EventTag[]): Promise<void> {
  return saveAll(STORES.eventTags.name, tags);
}

export function removeEventTag(transactionId: string): Promise<void> {
  return deleteItem(STORES.eventTags.name, transactionId);
}

export function saveManualEntry(entry: ManualEntry): Promise<void> {
  return saveAll(STORES.manualEntries.name, [entry]);
}

export function removeManualEntry(entryId: string): Promise<void> {
  return deleteItem(STORES.manualEntries.name, entryId);
}

export async function replaceEventData(data: EventData): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      [STORES.events.name, STORES.eventTags.name, STORES.manualEntries.name],
      "readwrite",
    );
    const contents: Array<[string, unknown[]]> = [
      [STORES.events.name, data.events],
      [STORES.eventTags.name, data.tags],
      [STORES.manualEntries.name, data.manualEntries],
    ];
    for (const [name, items] of contents) {
      const store = transaction.objectStore(name);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
    }
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error);
    };
  });
}
