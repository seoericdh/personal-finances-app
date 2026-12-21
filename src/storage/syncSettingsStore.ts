export type SyncSettings = {
  spreadsheetId: string;
  lastSyncedAt: string | null;
};

const STORAGE_KEY = "personal-finances:google-sheets-sync";

export function loadSyncSettings(): SyncSettings | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    if (
      typeof record.spreadsheetId !== "string" ||
      record.spreadsheetId.trim() === ""
    ) {
      return null;
    }
    const lastSyncedAt =
      typeof record.lastSyncedAt === "string" ? record.lastSyncedAt : null;
    return {
      spreadsheetId: record.spreadsheetId,
      lastSyncedAt,
    };
  } catch {
    return null;
  }
}

export function saveSyncSettings(settings: SyncSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}

export function clearSyncSettings(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}
