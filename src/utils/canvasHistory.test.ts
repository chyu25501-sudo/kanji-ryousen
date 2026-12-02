import { describe, expect, it } from 'vitest';
import type { Stroke } from '@/types/handwriting';
import {
  clearAllStrokes,
  createInitialCanvasHistory,
  pushStroke,
  redoCanvasAction,
  undoCanvasAction,
} from './canvasHistory';

function makeStroke(id: string): Stroke {
  return {
    id,
    tool: 'pen',
    widthPreset: 'medium',
    points: [
      { x: 0.2, y: 0.2, pressure: 0.5 },
      { x: 0.8, y: 0.8, pressure: 0.6 },
    ],
  };
}

describe('canvasHistory', () => {
  it('一画追加・一画戻す・やり直すを順に適用できる', () => {
    const s1 = makeStroke('s1');
    const s2 = makeStroke('s2');

    let state = createInitialCanvasHistory();
    state = pushStroke(state, s1);
    state = pushStroke(state, s2);
    expect(state.strokes).toEqual([s1, s2]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([s1]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([s1]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([s1, s2]);
  });

  it('一画戻すのあとに新しい筆画を追加するとやり直し履歴がクリアされる', () => {
    const s1 = makeStroke('s1');
    const s2 = makeStroke('s2');
    const s3 = makeStroke('s3');

    let state = createInitialCanvasHistory();
    state = pushStroke(state, s1);
    state = pushStroke(state, s2);
    state = undoCanvasAction(state);
    expect(state.redoStack).toHaveLength(1);

    state = pushStroke(state, s3);
    expect(state.strokes).toEqual([s1, s3]);
    expect(state.redoStack).toEqual([]);
  });

  it('全部消すの直後に一画戻すで直前の状態へ復元し、その後の戻す・やり直すも正常動作する', () => {
    const s1 = makeStroke('s1');
    const s2 = makeStroke('s2');
    const s3 = makeStroke('s3');

    let state = createInitialCanvasHistory();
    state = pushStroke(state, s1);
    state = pushStroke(state, s2);
    state = pushStroke(state, s3);

    state = clearAllStrokes(state);
    expect(state.strokes).toEqual([]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([s1, s2, s3]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([s1, s2]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([s1, s2, s3]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([]);
  });

  it('全部消すのあとに新しく書いても、連続して一画戻す・やり直すで全履歴をたどれる', () => {
    const s1 = makeStroke('s1');
    const s2 = makeStroke('s2');
    const s3 = makeStroke('s3');

    let state = createInitialCanvasHistory();
    state = pushStroke(state, s1);
    state = pushStroke(state, s2);
    state = clearAllStrokes(state);
    state = pushStroke(state, s3);
    expect(state.strokes).toEqual([s3]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([s1, s2]);

    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([s1]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([s1, s2]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([]);

    state = redoCanvasAction(state);
    expect(state.strokes).toEqual([s3]);
  });

  it('空の状態で全部消す・一画戻す・やり直すを行っても状態は変化しない', () => {
    const initial = createInitialCanvasHistory();

    expect(clearAllStrokes(initial)).toBe(initial);
    expect(undoCanvasAction(initial)).toBe(initial);
    expect(redoCanvasAction(initial)).toBe(initial);
  });

  it('初期ストロークから履歴を生成すると復元直後から一画戻すが可能になる', () => {
    const s1 = makeStroke('s1');
    const s2 = makeStroke('s2');

    let state = createInitialCanvasHistory([s1, s2]);
    state = undoCanvasAction(state);
    expect(state.strokes).toEqual([s1]);
  });
});
