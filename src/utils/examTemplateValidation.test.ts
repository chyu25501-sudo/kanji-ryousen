import { describe, expect, it } from 'vitest';
import { KANKEN_LEVEL_1_TEMPLATE } from '@/repositories/builtInTemplates';
import { validateExamTemplate } from './examTemplateValidation';

describe('validateExamTemplate', () => {
  it('一級組み込みテンプレートはバリデーションを通過する', () => {
    const result = validateExamTemplate(KANKEN_LEVEL_1_TEMPLATE);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.template).toEqual(KANKEN_LEVEL_1_TEMPLATE);
    }
  });

  it('未対応バージョンや必須項目欠損をエラーとして検出する', () => {
    const result = validateExamTemplate({
      version: 999,
      id: '',
      name: '  ',
      isBuiltIn: false,
      majorSections: [],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('重複する小問ID・不正な設問数や配点・不正な採番形式を拒否する', () => {
    const result = validateExamTemplate({
      version: 1,
      id: 'custom-invalid',
      name: '不正テンプレート',
      isBuiltIn: false,
      majorSections: [
        {
          id: 'sec-1',
          label: '（一）',
          subSections: [
            {
              id: 'dup-sub',
              questionCount: 0,
              pointsPerQuestion: 1.5,
              numberingStyle: 'roman',
            },
            {
              id: 'dup-sub',
              questionCount: 5,
              pointsPerQuestion: 2,
              numberingStyle: 'number',
            },
          ],
        },
      ],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((message) => message.includes('重複'))).toBe(true);
      expect(result.errors.some((message) => message.includes('設問数'))).toBe(true);
      expect(result.errors.some((message) => message.includes('配点'))).toBe(true);
      expect(result.errors.some((message) => message.includes('設問番号形式'))).toBe(true);
    }
  });
});
