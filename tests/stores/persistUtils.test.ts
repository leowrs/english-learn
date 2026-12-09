import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVersionedStorage } from '../../src/stores/persistUtils';

describe('createVersionedStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('restores the last valid backup when the primary save is corrupted', () => {
    const storage = createVersionedStorage<{ readonly value: number }>();
    expect(storage).toBeDefined();

    storage?.setItem('wkc-test-store', { state: { value: 1 }, version: 1 });
    storage?.setItem('wkc-test-store', { state: { value: 2 }, version: 1 });
    localStorage.setItem('wkc-test-store', '{broken json');

    expect(storage?.getItem('wkc-test-store')).toEqual({
      state: { value: 1 },
      version: 1,
    });
    expect(JSON.parse(localStorage.getItem('wkc-test-store') ?? 'null')).toEqual({
      state: { value: 1 },
      version: 1,
    });
  });

  it('falls back to an empty save when both primary and backup are corrupted', () => {
    localStorage.setItem('wkc-test-store', '{broken primary');
    localStorage.setItem('wkc-test-store.backup', '{broken backup');

    const storage = createVersionedStorage<{ readonly value: number }>();

    expect(storage?.getItem('wkc-test-store')).toBeNull();
    expect(localStorage.getItem('wkc-test-store')).toBeNull();
    expect(localStorage.getItem('wkc-test-store.backup')).toBeNull();
  });

  it('uses the backup when the primary JSON has an invalid state envelope', () => {
    const storage = createVersionedStorage<{ readonly value: number }>();
    storage?.setItem('wkc-test-store', { state: { value: 1 }, version: 1 });
    storage?.setItem('wkc-test-store', { state: { value: 2 }, version: 1 });
    localStorage.setItem('wkc-test-store', JSON.stringify({ state: null, version: 1 }));

    expect(storage?.getItem('wkc-test-store')).toEqual({
      state: { value: 1 },
      version: 1,
    });
  });

  it('removes the primary save and its backup together', () => {
    const storage = createVersionedStorage<{ readonly value: number }>();
    storage?.setItem('wkc-test-store', { state: { value: 1 }, version: 1 });
    storage?.setItem('wkc-test-store', { state: { value: 2 }, version: 1 });

    storage?.removeItem('wkc-test-store');

    expect(localStorage.getItem('wkc-test-store')).toBeNull();
    expect(localStorage.getItem('wkc-test-store.backup')).toBeNull();
  });

  it('drops the optional backup and retries when it prevents the primary save from fitting', () => {
    const storage = createVersionedStorage<{ readonly value: number }>();
    storage?.setItem('wkc-test-store', { state: { value: 1 }, version: 1 });
    const originalSetItem = Storage.prototype.setItem;
    let rejectedPrimaryWrite = false;

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function setItem(
      this: Storage,
      key: string,
      value: string,
    ) {
      if (
        key === 'wkc-test-store'
        && !rejectedPrimaryWrite
        && localStorage.getItem('wkc-test-store.backup') !== null
      ) {
        rejectedPrimaryWrite = true;
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      }
      originalSetItem.call(this, key, value);
    });

    expect(() => storage?.setItem(
      'wkc-test-store',
      { state: { value: 2 }, version: 1 },
    )).not.toThrow();
    expect(storage?.getItem('wkc-test-store')).toEqual({
      state: { value: 2 },
      version: 1,
    });
    expect(localStorage.getItem('wkc-test-store.backup')).toBeNull();
  });
});
