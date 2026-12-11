import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KANKEN_LEVEL_1_TEMPLATE } from '@/repositories/builtInTemplates';
import { buildExamResultRecord } from '@/utils/examResult';
import { ResultScreen } from './ResultScreen';

describe('ResultScreen', () => {
  it('合計点・得点率・各大問および小問の点数を表示し、トップへ戻れる', () => {
    const onReturnTop = vi.fn();
    const record = buildExamResultRecord(
      KANKEN_LEVEL_1_TEMPLATE,
      {
        'sec-1-main-q1': 'correct', // 1点
        'sec-1-main-q2': 'incorrect',
        'sec-4-1-q1': 'correct', // 2点
        'sec-4-2-q1': 'correct', // 2点
        'sec-9-2-q1': 'correct', // 1点
      },
      '2026-12-11T15:35:00.000Z',
      'res-display-1',
    );

    render(<ResultScreen record={record} onReturnTop={onReturnTop} />);

    const totalSection = screen.getByRole('region', { name: '合計得点' });
    expect(totalSection).toHaveTextContent('一級');
    expect(totalSection).toHaveTextContent('6/200点');
    expect(totalSection).toHaveTextContent('得点率 3.0%');
    expect(totalSection).toHaveTextContent('不合格');
    expect(totalSection).toHaveTextContent('合格点 160点（あと154点）');
    expect(totalSection).toHaveTextContent('正解 4問');
    expect(totalSection).toHaveTextContent('不正解 1問');
    expect(totalSection).toHaveTextContent('未採点 125問');

    const majorSection = screen.getByRole('region', { name: '大問ごとの得点' });
    expect(
      majorSection.querySelector('[data-result-section="sec-1"]'),
    ).toHaveTextContent('（一）1/30点');
    expect(
      majorSection.querySelector('[data-result-section="sec-4"]'),
    ).toHaveTextContent('（四）4/30点');
    expect(
      majorSection.querySelector('[data-result-subsection="sec-4-1"]'),
    ).toHaveTextContent('問12/20');
    expect(
      majorSection.querySelector('[data-result-subsection="sec-4-2"]'),
    ).toHaveTextContent('問22/10');
    expect(
      majorSection.querySelector('[data-result-subsection="sec-9-2"]'),
    ).toHaveTextContent('問21/10');

    fireEvent.click(screen.getByRole('button', { name: 'トップへ戻る' }));
    expect(onReturnTop).toHaveBeenCalledTimes(1);
  });

  it('合格点に達している場合は「合格」を表示し、合格点未設定の場合は合否を表示しない', () => {
    const passedRecord = {
      ...buildExamResultRecord(
        KANKEN_LEVEL_1_TEMPLATE,
        {},
        '2026-12-11T16:10:00.000Z',
        'res-pass',
      ),
      totalEarned: 160,
    };

    const { rerender } = render(
      <ResultScreen record={passedRecord} onReturnTop={vi.fn()} />,
    );
    const totalSection = screen.getByRole('region', { name: '合計得点' });
    expect(totalSection).toHaveTextContent('合格');
    expect(totalSection).toHaveTextContent('合格点 160点');
    expect(totalSection).not.toHaveTextContent('不合格');
    expect(totalSection).not.toHaveTextContent('あと');

    const noPassScoreRecord = {
      ...passedRecord,
      passingScore: undefined,
    };
    rerender(<ResultScreen record={noPassScoreRecord} onReturnTop={vi.fn()} />);
    expect(totalSection).not.toHaveTextContent('合格');
    expect(totalSection).not.toHaveTextContent('不合格');
  });
});
