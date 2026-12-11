import { beforeEach, describe, expect, it } from 'vitest';
import { KANKEN_LEVEL_1_TEMPLATE } from '@/repositories/builtInTemplates';
import { buildExamResultRecord } from '@/utils/examResult';
import {
  EXAM_HISTORY_STORAGE_KEY,
  extractPersistedHistory,
  useExamHistoryStore,
} from './examHistoryStore';

describe('useExamHistoryStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useExamHistoryStore.setState({ records: [], storageError: null });
  });

  it('採点結果を履歴へ保存・取得でき、localStorageには手書き座標が含まれない', () => {
    const record = buildExamResultRecord(
      KANKEN_LEVEL_1_TEMPLATE,
      { 'sec-1-main-q1': 'correct', 'sec-2-main-q1': 'incorrect' },
      '2026-12-11T15:35:00.000Z',
      'res-1',
    );

    useExamHistoryStore.getState().addRecord(record);

    expect(useExamHistoryStore.getState().records).toHaveLength(1);
    expect(useExamHistoryStore.getState().getRecordById('res-1')).toEqual(record);

    const saved = window.localStorage.getItem(EXAM_HISTORY_STORAGE_KEY);
    expect(saved).not.toBeNull();
    expect(saved).toContain('"id":"res-1"');
    expect(saved).not.toContain('strokes');
  });

  it('extractPersistedHistoryは不正なレコードや重複IDを安全に除外する', () => {
    const valid = buildExamResultRecord(
      KANKEN_LEVEL_1_TEMPLATE,
      { 'sec-1-main-q1': 'correct' },
      '2026-12-11T15:35:00.000Z',
      'res-dup',
    );

    const restored = extractPersistedHistory({
      records: [valid, valid, { invalid: true }, { version: 99, id: 'old' }],
    });

    expect(restored.records).toEqual([valid]);
  });
});
