import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HandwritingCanvas } from './HandwritingCanvas';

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

describe('HandwritingCanvas', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      createMockCanvasContext(),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('誤操作防止のtouch-noneクラスを備え、pointerup時にのみ1画を確定する', () => {
    const onStrokeComplete = vi.fn();
    render(
      <HandwritingCanvas
        strokes={[]}
        tool="pen"
        widthPreset="thin"
        onStrokeComplete={onStrokeComplete}
      />,
    );

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    expect(canvas).toHaveClass('touch-none');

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

    fireEvent.pointerDown(canvas, {
      pointerId: 1,
      pointerType: 'pen',
      button: 0,
      clientX: 150,
      clientY: 100,
      pressure: 0.6,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 1,
      pointerType: 'pen',
      clientX: 150,
      clientY: 250,
      pressure: 0.7,
    });

    expect(onStrokeComplete).not.toHaveBeenCalled();

    fireEvent.pointerUp(canvas, {
      pointerId: 1,
      pointerType: 'pen',
      clientX: 150,
      clientY: 250,
    });

    expect(onStrokeComplete).toHaveBeenCalledTimes(1);
    const committedStroke = onStrokeComplete.mock.calls[0]?.[0];
    expect(committedStroke?.tool).toBe('pen');
    expect(committedStroke?.widthPreset).toBe('thin');
    expect(committedStroke?.points).toHaveLength(2);
    expect(committedStroke?.points[0]).toEqual({
      x: 0.5,
      y: 0.2,
      pressure: expect.closeTo(0.6, 5),
    });
    expect(committedStroke?.points[1]).toEqual({
      x: 0.5,
      y: 0.5,
      pressure: expect.closeTo(0.7, 5),
    });
  });

  it('消しゴム選択時はtool=eraserと指定太さでストロークを確定する', () => {
    const onStrokeComplete = vi.fn();
    render(
      <HandwritingCanvas
        strokes={[]}
        tool="eraser"
        widthPreset="thick"
        onStrokeComplete={onStrokeComplete}
      />,
    );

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

    fireEvent.pointerDown(canvas, {
      pointerId: 3,
      pointerType: 'pen',
      button: 0,
      clientX: 100,
      clientY: 100,
      pressure: 0.5,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 3,
      pointerType: 'pen',
      clientX: 100,
      clientY: 100,
    });

    expect(onStrokeComplete).toHaveBeenCalledTimes(1);
    const committedStroke = onStrokeComplete.mock.calls[0]?.[0];
    expect(committedStroke?.tool).toBe('eraser');
    expect(committedStroke?.widthPreset).toBe('thick');
  });

  it('マウスの右クリックでは描画を開始しない', () => {
    const onStrokeComplete = vi.fn();
    render(
      <HandwritingCanvas
        strokes={[]}
        tool="pen"
        widthPreset="medium"
        onStrokeComplete={onStrokeComplete}
      />,
    );

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    fireEvent.pointerDown(canvas, {
      pointerId: 2,
      pointerType: 'mouse',
      button: 2,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 2,
      pointerType: 'mouse',
      button: 2,
      clientX: 100,
      clientY: 100,
    });

    expect(onStrokeComplete).not.toHaveBeenCalled();
  });

  it('タッチ長押しによる文字選択やコンテキストメニューを防止する', () => {
    const removeAllRanges = vi.fn();
    vi.spyOn(window, 'getSelection').mockReturnValue({
      removeAllRanges,
    } as unknown as Selection);

    render(
      <HandwritingCanvas
        strokes={[]}
        tool="pen"
        widthPreset="medium"
        onStrokeComplete={vi.fn()}
      />,
    );

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    expect(canvas).toHaveClass('no-touch-select');

    const touchStartEvent = new Event('touchstart', { cancelable: true });
    canvas.dispatchEvent(touchStartEvent);
    expect(touchStartEvent.defaultPrevented).toBe(true);

    const contextMenuEvent = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
    });
    canvas.dispatchEvent(contextMenuEvent);
    expect(contextMenuEvent.defaultPrevented).toBe(true);

    fireEvent.pointerDown(canvas, {
      pointerId: 4,
      pointerType: 'touch',
      button: 0,
      clientX: 50,
      clientY: 50,
    });
    expect(removeAllRanges).toHaveBeenCalledTimes(1);
  });

  it('readOnly時は閲覧専用となりポインター入力で書き込めない', () => {
    const onStrokeComplete = vi.fn();
    render(
      <HandwritingCanvas
        strokes={[]}
        tool="pen"
        widthPreset="medium"
        readOnly
        onStrokeComplete={onStrokeComplete}
      />,
    );

    const canvas = screen.getByLabelText('手書き解答キャンバス');
    expect(canvas).toHaveAttribute('aria-readonly', 'true');

    fireEvent.pointerDown(canvas, {
      pointerId: 5,
      pointerType: 'pen',
      button: 0,
      clientX: 100,
      clientY: 100,
      pressure: 0.5,
    });
    fireEvent.pointerMove(canvas, {
      pointerId: 5,
      pointerType: 'pen',
      clientX: 150,
      clientY: 200,
      pressure: 0.6,
    });
    fireEvent.pointerUp(canvas, {
      pointerId: 5,
      pointerType: 'pen',
      clientX: 150,
      clientY: 200,
    });

    expect(onStrokeComplete).not.toHaveBeenCalled();
  });
});
