import { describe, expect, it, vi } from 'vitest';
import {
  denormalizePoints,
  drawStrokeOnContext,
  getStrokeOutline,
  getStrokeSize,
  normalizePoint,
} from './handwriting';

describe('handwriting utilities', () => {
  it('クライアント座標を0〜1の正規化座標に変換する', () => {
    const rect = { left: 100, top: 50, width: 200, height: 400 };
    const point = normalizePoint(200, 250, 0.75, rect);

    expect(point).toEqual({
      x: 0.5,
      y: 0.5,
      pressure: 0.75,
    });
  });

  it('キャンバス範囲外の座標を0〜1にクランプし、筆圧0はデフォルト値にする', () => {
    const rect = { left: 10, top: 20, width: 100, height: 200 };

    expect(normalizePoint(-50, 500, 0, rect)).toEqual({
      x: 0,
      y: 1,
      pressure: 0.5,
    });
  });

  it('キャンバスサイズが0の場合は安全に原点座標を返す', () => {
    const rect = { left: 0, top: 0, width: 0, height: 0 };

    expect(normalizePoint(50, 50, 0.5, rect)).toEqual({
      x: 0,
      y: 0,
      pressure: 0.5,
    });
  });

  it('正規化座標を任意のキャンバスサイズに復元できる', () => {
    const restored = denormalizePoints(
      [
        { x: 0.25, y: 0.5, pressure: 0.6 },
        { x: 0.75, y: 1, pressure: 0.8 },
      ],
      { width: 200, height: 400 },
    );

    expect(restored).toEqual([
      [50, 200, 0.6],
      [150, 400, 0.8],
    ]);
  });

  it('ペンと消しゴムの太さが細・中・太の順に大きくなる', () => {
    const size = { width: 320, height: 533 };

    const penThin = getStrokeSize(size, 'pen', 'thin');
    const penMedium = getStrokeSize(size, 'pen', 'medium');
    const penThick = getStrokeSize(size, 'pen', 'thick');

    const eraserThin = getStrokeSize(size, 'eraser', 'thin');
    const eraserMedium = getStrokeSize(size, 'eraser', 'medium');
    const eraserThick = getStrokeSize(size, 'eraser', 'thick');

    expect(penThin).toBeLessThan(penMedium);
    expect(penMedium).toBeLessThan(penThick);
    expect(eraserThin).toBeLessThan(eraserMedium);
    expect(eraserMedium).toBeLessThan(eraserThick);
    expect(eraserThin).toBeGreaterThan(penThin);

    const previewPenMedium = getStrokeSize(
      { width: 24, height: 40 },
      'pen',
      'medium',
      true,
    );
    expect(previewPenMedium).toBeLessThan(penMedium);
    expect(previewPenMedium).toBeGreaterThan(0);
  });

  it('有効なストロークからアウトライン頂点列を生成する', () => {
    const outline = getStrokeOutline(
      [
        { x: 0.2, y: 0.2, pressure: 0.5 },
        { x: 0.5, y: 0.5, pressure: 0.7 },
        { x: 0.8, y: 0.8, pressure: 0.5 },
      ],
      { width: 300, height: 500 },
    );

    expect(outline.length).toBeGreaterThan(2);
    expect(getStrokeOutline([], { width: 300, height: 500 })).toEqual([]);
  });

  it('ペンはsource-over、消しゴムはdestination-outで描画する', () => {
    const mockCtx = {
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

    const points = [
      { x: 0.1, y: 0.1, pressure: 0.5 },
      { x: 0.5, y: 0.5, pressure: 0.6 },
    ];

    drawStrokeOnContext(mockCtx, points, { width: 300, height: 500 }, { tool: 'pen', widthPreset: 'thin' });
    expect(mockCtx.globalCompositeOperation).toBe('source-over');
    expect(mockCtx.fill).toHaveBeenCalledTimes(1);

    drawStrokeOnContext(mockCtx, points, { width: 300, height: 500 }, { tool: 'eraser', widthPreset: 'thick' });
    expect(mockCtx.globalCompositeOperation).toBe('destination-out');
    expect(mockCtx.fill).toHaveBeenCalledTimes(2);
  });
});
