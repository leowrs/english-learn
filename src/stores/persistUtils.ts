import { createJSONStorage, type PersistStorage, type StorageValue } from 'zustand/middleware';

type UnknownRecord = Record<string, unknown>;

function normalizeStorageValue<S>(value: StorageValue<S> | null): StorageValue<S> | null {
  if (!value) {
    return null;
  }

  return typeof value.version === 'number' ? value : { ...value, version: 0 };
}

export function createVersionedStorage<S>(): PersistStorage<S> | undefined {
  const storage = createJSONStorage<S>(() => localStorage);

  if (!storage) {
    return undefined;
  }

  return {
    getItem: (name) => {
      const value = storage.getItem(name);

      if (value instanceof Promise) {
        return value.then(normalizeStorageValue);
      }

      return normalizeStorageValue(value);
    },
    setItem: (name, value) => storage.setItem(name, value),
    removeItem: (name) => storage.removeItem(name),
  };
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
