import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useExamSessionStore } from '@/stores/examSessionStore';
import { createInitialCanvasHistory } from '@/utils/canvasHistory';
import { ExamScreen } from './ExamScreen';

function createMockCanvasContext(): CanvasRenderingContext2D {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillStyle: '',
    globalCompositeOperation: 'source-over' as GlobalCompositeOperation,
  } as unknown as CanvasRenderingContext2D;
}

function drawStroke(canvas: HTMLElement, pointerId: number, startY: number) {
  fireEvent.pointerDown(canvas, {
    pointerId,
    pointerType: 'pen',
    button: 0,
    clientX: 100,
    clientY: startY,
    pressure: 0.5,
  });
  fireEvent.pointerMove(canvas, {
    pointerId,
    pointerType: 'pen',
    clientX: 200,
    clientY: startY + 50,
    pressure: 0.6,
  });
  fireEvent.pointerUp(canvas, {
    pointerId,
    pointerType: 'pen',
    clientX: 200,
    clientY: startY + 50,
  });
}

describe('ExamScreen', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useExamSessionStore.setState({
      ...createInitialCanvasHistory(),
      activeTool: 'pen',
      penWidth: 'medium',
      eraserWidth: 'medium',
      storageError: null,
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      createMockCanvasContext(),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('初期状態ではペン（太さ：中）が選択され、履歴操作ボタンは無効化されている', () => {
    render(<ExamScreen />);

    expect(screen.getByRole('button', { name: 'ペン' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '消しゴム' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByText('ペンの太さ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '中' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '一画戻す' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'やり直す' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '全部消す' })).toBeDisabled();
  });

  it('ペンと消しゴムを切り替え、それぞれ独立した太さで描画・消去できる', () => {
    render(<ExamScreen />);

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 300,
      height: 500,
      right: 300,
      bottom: 500,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    // ペンの太さを「細」に変更して描画
    fireEvent.click(screen.getByRole('button', { name: '細' }));
    drawStroke(canvas, 1, 100);

    // 消しゴムへ切り替え（太さは初期値「中」のまま）→「太」に変更して消去
    fireEvent.click(screen.getByRole('button', { name: '消しゴム' }));
    expect(screen.getByText('消しゴムの太さ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '中' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: '太' }));
    drawStroke(canvas, 2, 120);

    const strokes = useExamSessionStore.getState().strokes;
    expect(strokes).toHaveLength(2);
    expect(strokes[0]?.tool).toBe('pen');
    expect(strokes[0]?.widthPreset).toBe('thin');
    expect(strokes[1]?.tool).toBe('eraser');
    expect(strokes[1]?.widthPreset).toBe('thick');

    // ペンに戻すと「細」の設定が維持されている
    fireEvent.click(screen.getByRole('button', { name: 'ペン' }));
    expect(screen.getByRole('button', { name: '細' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // 消しゴム操作も「一画戻す」で取り消せる
    fireEvent.click(screen.getByRole('button', { name: '一画戻す' }));
    expect(useExamSessionStore.getState().strokes).toHaveLength(1);
    expect(useExamSessionStore.getState().strokes[0]?.tool).toBe('pen');
  });

  it('描画後に全部消す→一画戻す→一画戻す→やり直すの一連の操作が正しく動作する', () => {
    render(<ExamScreen />);

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 300,
      height: 500,
      right: 300,
      bottom: 500,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const undoButton = screen.getByRole('button', { name: '一画戻す' });
    const redoButton = screen.getByRole('button', { name: 'やり直す' });
    const clearButton = screen.getByRole('button', { name: '全部消す' });

    drawStroke(canvas, 1, 100);
    drawStroke(canvas, 2, 200);
    expect(useExamSessionStore.getState().strokes).toHaveLength(2);
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeDisabled();
    expect(clearButton).toBeEnabled();

    fireEvent.click(clearButton);
    expect(useExamSessionStore.getState().strokes).toHaveLength(0);
    expect(clearButton).toBeDisabled();
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeDisabled();

    fireEvent.click(undoButton);
    expect(useExamSessionStore.getState().strokes).toHaveLength(2);
    expect(clearButton).toBeEnabled();
    expect(undoButton).toBeEnabled();
    expect(redoButton).toBeEnabled();

    fireEvent.click(undoButton);
    expect(useExamSessionStore.getState().strokes).toHaveLength(1);

    fireEvent.click(redoButton);
    expect(useExamSessionStore.getState().strokes).toHaveLength(2);

    fireEvent.click(redoButton);
    expect(useExamSessionStore.getState().strokes).toHaveLength(0);
    expect(redoButton).toBeDisabled();
  });
});
