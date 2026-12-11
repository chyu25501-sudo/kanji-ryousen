import { describe, expect, it } from 'vitest';
import {
  KANKEN_LEVEL_1_TEMPLATE,
  KANKEN_PRE_1_TEMPLATE,
} from '@/repositories/builtInTemplates';
import type { GradeResult } from '@/types/grading';
import { calculateExamScores, formatScoreFraction } from './scoring';

describe('scoring utilities', () => {
  it('未採点時は全項目が0点・満点がテンプレート通りに集計される', () => {
    const summary = calculateExamScores(KANKEN_LEVEL_1_TEMPLATE, {});

    expect(summary.total).toEqual({ earned: 0, max: 200 });
    expect(summary.byMajorSectionId['sec-1']).toMatchObject({
      earned: 0,
      max: 30,
    });
    expect(summary.byMajorSectionId['sec-4']).toMatchObject({
      earned: 0,
      max: 30,
    });
    expect(summary.bySubSectionId['sec-4-1']).toMatchObject({
      earned: 0,
      max: 20,
    });
    expect(summary.bySubSectionId['sec-4-2']).toMatchObject({
      earned: 0,
      max: 10,
    });
    expect(summary.bySubSectionId['sec-9-2']).toMatchObject({
      earned: 0,
      max: 10,
    });
    expect(formatScoreFraction(summary.total)).toBe('0/200');
  });

  it('正解のみ配点どおりに加算され、不正解・未採点は0点として合計・大問・小問が集計される', () => {
    const grades: Record<string, GradeResult> = {
      'sec-1-main-q1': 'correct', // 1点
      'sec-1-main-q2': 'incorrect', // 0点
      'sec-2-main-q1': 'correct', // 2点
      'sec-4-1-q1': 'correct', // 2点
      'sec-4-1-q2': 'correct', // 2点
      'sec-4-2-q1': 'correct', // 2点
      'sec-9-1-q1': 'correct', // 2点
      'sec-9-2-q1': 'correct', // 1点
      'sec-9-2-q2': 'incorrect', // 0点
    };

    const summary = calculateExamScores(KANKEN_LEVEL_1_TEMPLATE, grades);

    expect(summary.total).toEqual({ earned: 12, max: 200 });
    expect(summary.byMajorSectionId['sec-1']).toMatchObject({
      earned: 1,
      max: 30,
    });
    expect(summary.byMajorSectionId['sec-2']).toMatchObject({
      earned: 2,
      max: 40,
    });
    expect(summary.byMajorSectionId['sec-4']).toMatchObject({
      earned: 6,
      max: 30,
    });
    expect(summary.bySubSectionId['sec-4-1']).toMatchObject({
      earned: 4,
      max: 20,
    });
    expect(summary.bySubSectionId['sec-4-2']).toMatchObject({
      earned: 2,
      max: 10,
    });
    expect(summary.byMajorSectionId['sec-9']).toMatchObject({
      earned: 3,
      max: 30,
    });
    expect(summary.bySubSectionId['sec-9-1']).toMatchObject({
      earned: 2,
      max: 20,
    });
    expect(summary.bySubSectionId['sec-9-2']).toMatchObject({
      earned: 1,
      max: 10,
    });
  });

  it('準一級テンプレートでも大問（十）問1・問2を含めて正確に集計できる', () => {
    const summary = calculateExamScores(KANKEN_PRE_1_TEMPLATE, {
      'sec-10-1-q1': 'correct', // 2点
      'sec-10-2-q1': 'correct', // 1点
      'sec-10-2-q2': 'correct', // 1点
    });

    expect(summary.total).toEqual({ earned: 4, max: 200 });
    expect(summary.byMajorSectionId['sec-10']).toMatchObject({
      earned: 4,
      max: 20,
    });
    expect(summary.bySubSectionId['sec-10-1']).toMatchObject({
      earned: 2,
      max: 10,
    });
    expect(summary.bySubSectionId['sec-10-2']).toMatchObject({
      earned: 2,
      max: 10,
    });
  });
});
