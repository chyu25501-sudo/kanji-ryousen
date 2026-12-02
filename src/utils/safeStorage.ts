import type { StateStorage } from 'zustand/middleware';

export function isQuotaExceededError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return (
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22 ||
      error.code === 1014
    );
  }

  if (typeof error === 'object' && error !== null && 'name' in error) {
    return (error as { name: unknown }).name === 'QuotaExceededError';
  }

  return false;
}

export function createSafeLocalStorage(
  onQuotaExceeded?: () => void,
  storageProvider: () => Storage | null = () =>
    typeof window !== 'undefined' ? window.localStorage : null,
): StateStorage {
  return {
    getItem(name: string): string | null {
      try {
        return storageProvider()?.getItem(name) ?? null;
      } catch {
        return null;
      }
    },
    setItem(name: string, value: string): void {
      try {
        storageProvider()?.setItem(name, value);
      } catch (error) {
        if (isQuotaExceededError(error)) {
          onQuotaExceeded?.();
        }
      }
    },
    removeItem(name: string): void {
      try {
        storageProvider()?.removeItem(name);
      } catch {
        // ストレージが利用できない環境では安全に無視する
      }
    },
  };
}
