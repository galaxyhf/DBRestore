import type { AppSettings, RestoreHistoryItem } from "@/types/restore";

const SETTINGS_KEY = "dbrestore.settings";
const HISTORY_KEY = "dbrestore.history";

export const defaultSettings: AppSettings = {
  theme: "system",
  saveLastDirectory: true,
  saveLastHost: true,
  saveLastUser: true,
  confirmDestructive: true,
  logTimestamps: true,
};

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const settingsStore = {
  get: () => ({ ...defaultSettings, ...read<Partial<AppSettings>>(SETTINGS_KEY, {}) }),
  set: (settings: AppSettings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)),
};

export const historyStore = {
  get: () => read<RestoreHistoryItem[]>(HISTORY_KEY, []),
  add: (item: RestoreHistoryItem) => {
    const history = read<RestoreHistoryItem[]>(HISTORY_KEY, []);
    localStorage.setItem(HISTORY_KEY, JSON.stringify([item, ...history].slice(0, 250)));
  },
  clear: () => localStorage.removeItem(HISTORY_KEY),
};
