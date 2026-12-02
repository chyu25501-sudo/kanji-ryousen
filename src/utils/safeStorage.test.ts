import { describe, expect, it, vi } from 'vitest';
import { createSafeLocalStorage, isQuotaExceededError } from './safeStorage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('safeStorage', () => {
  it('通常の読み書きと削除を行える', () => {
    const memory = createMemoryStorage();
    const storage = createSafeLocalStorage(undefined, () => memory);

    storage.setItem('test-key', 'test-value');
    expect(storage.getItem('test-key')).toBe('test-value');

    storage.removeItem('test-key');
    expect(storage.getItem('test-key')).toBeNull();
  });

  it('QuotaExceededError発生時に例外を投げずコールバックを呼ぶ', () => {
    const onQuotaExceeded = vi.fn();
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    const throwingStorage: Storage = {
      ...createMemoryStorage(),
      setItem: () => {
        throw quotaError;
      },
    };

    const storage = createSafeLocalStorage(onQuotaExceeded, () => throwingStorage);

    expect(() => storage.setItem('key', 'value')).not.toThrow();
    expect(onQuotaExceeded).toHaveBeenCalledTimes(1);
    expect(isQuotaExceededError(quotaError)).toBe(true);
  });

  it('ストレージが利用できない場合も安全にフォールバックする', () => {
    const storage = createSafeLocalStorage(undefined, () => null);

    expect(storage.getItem('missing')).toBeNull();
    expect(() => storage.setItem('key', 'value')).not.toThrow();
    expect(() => storage.removeItem('key')).not.toThrow();
  });
});
