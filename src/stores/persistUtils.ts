import type { PersistStorage, StorageValue } from 'zustand/middleware';

type UnknownRecord = Record<string, unknown>;
const BACKUP_SUFFIX = '.backup';

function normalizeStorageValue<S>(value: StorageValue<S> | null): StorageValue<S> | null {
  if (!value) {
    return null;
  }

  return typeof value.version === 'number' ? value : { ...value, version: 0 };
}

export function createVersionedStorage<S>(): PersistStorage<S> | undefined {
  if (typeof localStorage === 'undefined') {
    return undefined;
  }

  return {
    getItem: (name) => {
      const primary = readStorageValue<S>(localStorage, name);
      if (primary) {
        return normalizeStorageValue(primary);
      }

      const backupKey = `${name}${BACKUP_SUFFIX}`;
      const backup = readStorageValue<S>(localStorage, backupKey);
      if (!backup) {
        safelyRemoveItem(localStorage, name);
        safelyRemoveItem(localStorage, backupKey);
        return null;
      }

      const backupText = safelyGetItem(localStorage, backupKey);
      if (backupText !== null) {
        safelySetItem(localStorage, name, backupText);
      }

      return normalizeStorageValue(backup);
    },
    setItem: (name, value) => {
      const serialized = JSON.stringify(value);
      const previousText = safelyGetItem(localStorage, name);

      const backupKey = `${name}${BACKUP_SUFFIX}`;
      const backupWritten = previousText !== null && parseStorageValue<S>(previousText)
        ? safelySetItem(localStorage, backupKey, previousText)
        : false;

      try {
        localStorage.setItem(name, serialized);
      } catch (error) {
        if (!backupWritten) {
          throw error;
        }

        // A full duplicate can consume the remaining quota. Prefer the new
        // primary save; the previous primary remains intact if this retry fails.
        safelyRemoveItem(localStorage, backupKey);
        localStorage.setItem(name, serialized);
      }
    },
    removeItem: (name) => {
      localStorage.removeItem(name);
      localStorage.removeItem(`${name}${BACKUP_SUFFIX}`);
    },
  };
}

function parseStorageValue<S>(text: string): StorageValue<S> | null {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isRecord(parsed) || !isRecord(parsed.state)) {
      return null;
    }

    return parsed as StorageValue<S>;
  } catch {
    return null;
  }
}

function readStorageValue<S>(storage: Storage, name: string): StorageValue<S> | null {
  const text = safelyGetItem(storage, name);
  return text === null ? null : parseStorageValue<S>(text);
}

function safelyGetItem(storage: Storage, name: string): string | null {
  try {
    return storage.getItem(name);
  } catch {
    return null;
  }
}

function safelySetItem(storage: Storage, name: string, value: string): boolean {
  try {
    storage.setItem(name, value);
    return true;
  } catch {
    // Recovery is best-effort; the valid backup can still hydrate this session.
    return false;
  }
}

function safelyRemoveItem(storage: Storage, name: string): void {
  try {
    storage.removeItem(name);
  } catch {
    // Storage can be unavailable in privacy-restricted browser contexts.
  }
}

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

export function asNullableString(value: unknown, fallback: string | null): string | null {
  if (value === null) {
    return null;
  }

  return typeof value === 'string' ? value : fallback;
}

export function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function asNonNegativeInteger(value: unknown, fallback: number): number {
  return Math.max(0, Math.floor(asNumber(value, fallback)));
}

export function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function uniqueStrings(values: readonly string[]): string[] {
  return Array.from(new Set(values));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
