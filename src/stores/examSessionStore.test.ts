import { beforeEach, describe, expect, it } from 'vitest';
import type { Stroke } from '@/types/handwriting';
import { createInitialCanvasHistory } from '@/utils/canvasHistory';
import {
  ACTIVE_EXAM_STORAGE_KEY,
  extractPersistedStrokes,
  useExamSessionStore,
} from './examSessionStore';

describe('useExamSessionStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useExamSessionStore.setState({
      ...createInitialCanvasHistory(),
      activeTool: 'pen',
      penWidth: 'medium',
      eraserWidth: 'medium',
      storageError: null,
    });
  });

  it('ストロークを追加すると状態とlocalStorageへ反映される', () => {
    const stroke: Stroke = {
      id: 'stroke-1',
      tool: 'pen',
      widthPreset: 'medium',
      points: [
        { x: 0.2, y: 0.3, pressure: 0.5 },
        { x: 0.4, y: 0.6, pressure: 0.7 },
      ],
    };

    useExamSessionStore.getState().addStroke(stroke);

    expect(useExamSessionStore.getState().strokes).toEqual([stroke]);

    const saved = window.localStorage.getItem(ACTIVE_EXAM_STORAGE_KEY);
    expect(saved).not.toBeNull();
    expect(saved).toContain('stroke-1');
    expect(saved).not.toContain('undoStack');
  });

  it('ペンと消しゴムの切り替えおよび各ツールの太さを独立して保持できる', () => {
    const store = useExamSessionStore.getState();

    expect(store.activeTool).toBe('pen');
    expect(store.penWidth).toBe('medium');
    expect(store.eraserWidth).toBe('medium');

    store.setStrokeWidth('pen', 'thin');
    store.setActiveTool('eraser');
    store.setStrokeWidth('eraser', 'thick');

    const updated = useExamSessionStore.getState();
    expect(updated.activeTool).toBe('eraser');
    expect(updated.penWidth).toBe('thin');
    expect(updated.eraserWidth).toBe('thick');
  });

  it('全部消す・一画戻す・やり直すの状態遷移が正しく動作する', () => {
    const s1: Stroke = {
      id: 's1',
      tool: 'pen',
      widthPreset: 'medium',
      points: [{ x: 0.1, y: 0.1, pressure: 0.5 }],
    };
    const s2: Stroke = {
      id: 's2',
      tool: 'eraser',
      widthPreset: 'thick',
      points: [{ x: 0.5, y: 0.5, pressure: 0.5 }],
    };

    const store = useExamSessionStore.getState();
    store.addStroke(s1);
    store.addStroke(s2);
    store.clearStrokes();
    expect(useExamSessionStore.getState().strokes).toEqual([]);

    store.undo();
    expect(useExamSessionStore.getState().strokes).toEqual([s1, s2]);

    store.undo();
    expect(useExamSessionStore.getState().strokes).toEqual([s1]);

    store.redo();
    expect(useExamSessionStore.getState().strokes).toEqual([s1, s2]);

    store.redo();
    expect(useExamSessionStore.getState().strokes).toEqual([]);
  });

  it('旧形式の永続化データから復元する際にデフォルトのtoolとwidthPresetを補完する', () => {
    const restored = extractPersistedStrokes({
      strokes: [
        {
          id: 'legacy-1',
          points: [{ x: 0.2, y: 0.4, pressure: 0.5 }],
        },
        { invalid: true },
      ],
    });

    expect(restored).toEqual([
      {
        id: 'legacy-1',
        tool: 'pen',
        widthPreset: 'medium',
        points: [{ x: 0.2, y: 0.4, pressure: 0.5 }],
      },
    ]);
  });

  it('一時的なstorageErrorはlocalStorageへ永続化されない', () => {
    useExamSessionStore.setState({ storageError: '容量エラー' });
    useExamSessionStore.getState().addStroke({
      id: 'stroke-2',
      tool: 'pen',
      widthPreset: 'medium',
      points: [{ x: 0.5, y: 0.5, pressure: 0.5 }],
    });

    const saved = window.localStorage.getItem(ACTIVE_EXAM_STORAGE_KEY);
    expect(saved).not.toContain('容量エラー');

    useExamSessionStore.getState().clearStorageError();
    expect(useExamSessionStore.getState().storageError).toBeNull();
  });
});
