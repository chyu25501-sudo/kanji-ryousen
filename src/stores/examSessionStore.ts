import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  CanvasAction,
  DrawingTool,
  NormalizedPoint,
  Stroke,
  StrokeWidthPreset,
} from '@/types/handwriting';
import {
  clearAllStrokes,
  createInitialCanvasHistory,
  pushStroke,
  redoCanvasAction,
  undoCanvasAction,
} from '@/utils/canvasHistory';
import { isDrawingTool, isStrokeWidthPreset } from '@/utils/handwriting';
import { createSafeLocalStorage } from '@/utils/safeStorage';

export const ACTIVE_EXAM_STORAGE_KEY = 'kanji-ryousen-active-session';

interface ExamSessionState {
  strokes: Stroke[];
  undoStack: CanvasAction[];
  redoStack: CanvasAction[];
  activeTool: DrawingTool;
  penWidth: StrokeWidthPreset;
  eraserWidth: StrokeWidthPreset;
  storageError: string | null;
  addStroke: (stroke: Stroke) => void;
  undo: () => void;
  redo: () => void;
  clearStrokes: () => void;
  setActiveTool: (tool: DrawingTool) => void;
  setStrokeWidth: (tool: DrawingTool, width: StrokeWidthPreset) => void;
  clearStorageError: () => void;
}

const QUOTA_ERROR_MESSAGE =
  'ブラウザの保存容量が上限に達したため、手書きデータの一時保存に失敗しました。';

function isNormalizedPoint(value: unknown): value is NormalizedPoint {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.x === 'number' &&
    typeof candidate.y === 'number' &&
    typeof candidate.pressure === 'number'
  );
}

function normalizePersistedStroke(value: unknown): Stroke | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !Array.isArray(candidate.points)) {
    return null;
  }

  const points = candidate.points.filter(isNormalizedPoint);
  if (points.length === 0) {
    return null;
  }

  return {
    id: candidate.id,
    tool: isDrawingTool(candidate.tool) ? candidate.tool : 'pen',
    widthPreset: isStrokeWidthPreset(candidate.widthPreset)
      ? candidate.widthPreset
      : 'medium',
    points,
  };
}

export function extractPersistedStrokes(persistedState: unknown): Stroke[] {
  if (
    typeof persistedState !== 'object' ||
    persistedState === null ||
    !('strokes' in persistedState)
  ) {
    return [];
  }

  const candidate = (persistedState as { strokes: unknown }).strokes;
  if (!Array.isArray(candidate)) {
    return [];
  }

  return candidate
    .map(normalizePersistedStroke)
    .filter((stroke): stroke is Stroke => stroke !== null);
}

export const useExamSessionStore = create<ExamSessionState>()(
  persist(
    (set) => ({
      ...createInitialCanvasHistory(),
      activeTool: 'pen',
      penWidth: 'medium',
      eraserWidth: 'medium',
      storageError: null,
      addStroke: (stroke) =>
        set((state) =>
          pushStroke(
            {
              strokes: state.strokes,
              undoStack: state.undoStack,
              redoStack: state.redoStack,
            },
            stroke,
          ),
        ),
      undo: () =>
        set((state) =>
          undoCanvasAction({
            strokes: state.strokes,
            undoStack: state.undoStack,
            redoStack: state.redoStack,
          }),
        ),
      redo: () =>
        set((state) =>
          redoCanvasAction({
            strokes: state.strokes,
            undoStack: state.undoStack,
            redoStack: state.redoStack,
          }),
        ),
      clearStrokes: () =>
        set((state) =>
          clearAllStrokes({
            strokes: state.strokes,
            undoStack: state.undoStack,
            redoStack: state.redoStack,
          }),
        ),
      setActiveTool: (tool) => set({ activeTool: tool }),
      setStrokeWidth: (tool, width) =>
        set(tool === 'pen' ? { penWidth: width } : { eraserWidth: width }),
      clearStorageError: () => set({ storageError: null }),
    }),
    {
      name: ACTIVE_EXAM_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() =>
        createSafeLocalStorage(() => {
          useExamSessionStore.setState({ storageError: QUOTA_ERROR_MESSAGE });
        }),
      ),
      partialize: (state) => ({ strokes: state.strokes }),
      merge: (persistedState, currentState) => {
        const persistedStrokes = extractPersistedStrokes(persistedState);
        return {
          ...currentState,
          ...createInitialCanvasHistory(persistedStrokes),
        };
      },
    },
  ),
);
