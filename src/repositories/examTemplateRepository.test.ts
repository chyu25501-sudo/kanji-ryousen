import { beforeEach, describe, expect, it } from 'vitest';
import type { StateStorage } from 'zustand/middleware';
import { createSafeLocalStorage } from '@/utils/safeStorage';
import {
  BUILT_IN_TEMPLATES,
  KANKEN_LEVEL_1_TEMPLATE_ID,
  KANKEN_PRE_1_TEMPLATE_ID,
} from './builtInTemplates';
import {
  createExamTemplateRepository,
  CUSTOM_TEMPLATES_STORAGE_KEY,
  type CustomTemplateInput,
} from './examTemplateRepository';

function createMemoryStateStorage(): StateStorage {
  const data = new Map<string, string>();
  return {
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => {
      data.set(name, value);
    },
    removeItem: (name) => {
      data.delete(name);
    },
  };
}

function createSampleCustomTemplate(
  id = 'custom-practice-1',
  name = '自作模試',
): CustomTemplateInput {
  return {
    id,
    name,
    majorSections: [
      {
        id: 'sec-1',
        label: '（一）',
        subSections: [
          {
            id: 'sec-1-main',
            questionCount: 10,
            pointsPerQuestion: 2,
            numberingStyle: 'number',
          },
        ],
      },
      {
        id: 'sec-2',
        label: '（二）',
        subSections: [
          {
            id: 'sec-2-1',
            label: '問1',
            questionCount: 5,
            pointsPerQuestion: 2,
            numberingStyle: 'katakana',
          },
        ],
      },
    ],
  };
}

describe('examTemplateRepository', () => {
  let storage: StateStorage;

  beforeEach(() => {
    storage = createMemoryStateStorage();
  });

  it('組み込みテンプレートとして「一級」「準一級」を取得でき、返却値の変更が元データへ影響しない', () => {
    const repo = createExamTemplateRepository(storage);

    const templates = repo.listTemplates();
    expect(templates).toHaveLength(BUILT_IN_TEMPLATES.length);
    expect(templates.map((t) => t.id)).toEqual([
      KANKEN_LEVEL_1_TEMPLATE_ID,
      KANKEN_PRE_1_TEMPLATE_ID,
    ]);
    expect(templates.map((t) => t.name)).toEqual(['一級', '準一級']);

    const level1 = repo.getTemplateById(KANKEN_LEVEL_1_TEMPLATE_ID);
    expect(level1).toBeDefined();
    if (level1) {
      level1.name = '改ざんテスト';
    }
    expect(repo.getTemplateById(KANKEN_LEVEL_1_TEMPLATE_ID)?.name).toBe('一級');
    expect(repo.getTemplateById(KANKEN_LEVEL_1_TEMPLATE_ID)?.passingScore).toBe(160);
    expect(repo.getTemplateById(KANKEN_PRE_1_TEMPLATE_ID)?.name).toBe('準一級');
    expect(repo.getTemplateById(KANKEN_PRE_1_TEMPLATE_ID)?.passingScore).toBe(160);
  });

  it('カスタムテンプレートの作成・更新・一覧取得・削除ができる', () => {
    const repo = createExamTemplateRepository(storage);

    // 合格点なしのカスタムテンプレート
    const created = repo.saveCustomTemplate(createSampleCustomTemplate());
    expect(created.ok).toBe(true);
    expect(repo.listTemplates()).toHaveLength(BUILT_IN_TEMPLATES.length + 1);
    expect(repo.listCustomTemplates()).toHaveLength(1);
    expect(repo.getTemplateById('custom-practice-1')?.isBuiltIn).toBe(false);
    expect(repo.getTemplateById('custom-practice-1')?.passingScore).toBeUndefined();

    // 同じIDで合格点ありへ更新
    const updated = repo.saveCustomTemplate({
      ...createSampleCustomTemplate('custom-practice-1', '自作模試（改）'),
      passingScore: 24,
    });
    expect(updated.ok).toBe(true);
    expect(repo.listCustomTemplates()).toHaveLength(1);
    expect(repo.getTemplateById('custom-practice-1')?.name).toBe('自作模試（改）');
    expect(repo.getTemplateById('custom-practice-1')?.passingScore).toBe(24);

    // 削除
    expect(repo.deleteCustomTemplate('custom-practice-1')).toBe(true);
    expect(repo.listCustomTemplates()).toHaveLength(0);
    expect(repo.deleteCustomTemplate('custom-practice-1')).toBe(false);
  });

  it('組み込みテンプレートの上書きや削除は拒否される', () => {
    const repo = createExamTemplateRepository(storage);

    const overwriteResult = repo.saveCustomTemplate(
      createSampleCustomTemplate(KANKEN_LEVEL_1_TEMPLATE_ID, '上書き試行'),
    );
    expect(overwriteResult.ok).toBe(false);
    expect(repo.deleteCustomTemplate(KANKEN_LEVEL_1_TEMPLATE_ID)).toBe(false);
    expect(repo.getTemplateById(KANKEN_LEVEL_1_TEMPLATE_ID)?.name).toBe('一級');
  });

  it('壊れたJSONや非対応バージョンの保存データがあっても安全に無視する', () => {
    storage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, '{broken json');
    const repo = createExamTemplateRepository(storage);
    expect(repo.listCustomTemplates()).toEqual([]);

    storage.setItem(
      CUSTOM_TEMPLATES_STORAGE_KEY,
      JSON.stringify({ version: 99, templates: [] }),
    );
    expect(repo.listCustomTemplates()).toEqual([]);
  });

  it('QuotaExceededError発生時に例外を投げずエラー結果を返す', () => {
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    const throwingBrowserStorage: Storage = {
      length: 0,
      clear: () => {},
      getItem: () => null,
      key: () => null,
      removeItem: () => {},
      setItem: () => {
        throw quotaError;
      },
    };

    const originalStorage = window.localStorage;
    Object.defineProperty(window, 'localStorage', {
      value: throwingBrowserStorage,
      configurable: true,
    });

    try {
      // デフォルトの createSafeLocalStorage 経路で QuotaExceededError を検証
      const repo = createExamTemplateRepository();
      const result = repo.saveCustomTemplate(createSampleCustomTemplate());
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors[0]).toContain('保存容量');
      }
    } finally {
      Object.defineProperty(window, 'localStorage', {
        value: originalStorage,
        configurable: true,
      });
    }

    // 直接注入ストレージでも安全に動作することを確認
    let quotaHit = false;
    const safeInjected = createSafeLocalStorage(
      () => {
        quotaHit = true;
      },
      () => throwingBrowserStorage,
    );
    safeInjected.setItem('k', 'v');
    expect(quotaHit).toBe(true);
  });
});
