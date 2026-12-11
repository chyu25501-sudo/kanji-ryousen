import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  EXAM_RESULT_SCHEMA_VERSION,
  type ExamResultRecord,
} from '@/types/examResult';
import { normalizeExamResultRecord } from '@/utils/examResult';
import { createSafeLocalStorage } from '@/utils/safeStorage';

export const EXAM_HISTORY_STORAGE_KEY = 'kanji-ryousen-exam-history';

interface PersistedExamHistory {
  records: ExamResultRecord[];
}

interface ExamHistoryState {
  records: ExamResultRecord[];
  storageError: string | null;
  addRecord: (record: ExamResultRecord) => void;
  getRecordById: (id: string) => ExamResultRecord | undefined;
  clearStorageError: () => void;
}

const HISTORY_QUOTA_ERROR_MESSAGE =
  'ブラウザの保存容量が上限に達したため、採点履歴の保存に失敗しました。';

export function extractPersistedHistory(
  persistedState: unknown,
): PersistedExamHistory {
  if (
    typeof persistedState !== 'object' ||
    persistedState === null ||
    !('records' in persistedState)
  ) {
    return { records: [] };
  }

  const rawRecords = (persistedState as { records: unknown }).records;
  if (!Array.isArray(rawRecords)) {
    return { records: [] };
  }

  const seenIds = new Set<string>();
  const records: ExamResultRecord[] = [];
  for (const candidate of rawRecords) {
    const normalized = normalizeExamResultRecord(candidate);
    if (normalized && !seenIds.has(normalized.id)) {
      seenIds.add(normalized.id);
      records.push(normalized);
    }
  }

  return { records };
}

export const useExamHistoryStore = create<ExamHistoryState>()(
  persist(
    (set, get) => ({
      records: [],
      storageError: null,
      addRecord: (record) =>
        set((state) => ({
          records: [record, ...state.records.filter((r) => r.id !== record.id)],
        })),
      getRecordById: (id) => get().records.find((record) => record.id === id),
      clearStorageError: () => set({ storageError: null }),
    }),
    {
      name: EXAM_HISTORY_STORAGE_KEY,
      version: EXAM_RESULT_SCHEMA_VERSION,
      storage: createJSONStorage(() =>
        createSafeLocalStorage(() => {
          useExamHistoryStore.setState({
            storageError: HISTORY_QUOTA_ERROR_MESSAGE,
          });
        }),
      ),
      partialize: (state): PersistedExamHistory => ({
        records: state.records,
      }),
      migrate: (persistedState) => extractPersistedHistory(persistedState),
      merge: (persistedState, currentState) => {
        const restored = extractPersistedHistory(persistedState);
        return {
          ...currentState,
          records: restored.records,
        };
      },
    },
  ),
);
