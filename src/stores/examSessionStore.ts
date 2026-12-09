import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  KANKEN_LEVEL_1_TEMPLATE,
  KANKEN_LEVEL_1_TEMPLATE_ID,
} from '@/repositories/builtInTemplates';
import { examTemplateRepository } from '@/repositories/examTemplateRepository';
import type { ExamTemplate } from '@/types/examTemplate';
import type {
  CanvasHistoryState,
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
import { expandTemplateQuestions } from '@/utils/examTemplate';
import { isDrawingTool, isStrokeWidthPreset } from '@/utils/handwriting';
import { createSafeLocalStorage } from '@/utils/safeStorage';

export const ACTIVE_EXAM_STORAGE_KEY = 'kanji-ryousen-active-session';

export const EMPTY_STROKES: readonly Stroke[] = Object.freeze([]);
export const EMPTY_CANVAS_HISTORY: CanvasHistoryState = Object.freeze({
  strokes: [],
  undoStack: [],
  redoStack: [],
});

export type ExamSessionPhase = 'idle' | 'exam' | 'grading';

interface PersistedExamSession {
  phase: ExamSessionPhase;
  templateId: string;
  currentQuestionId: string;
  strokesByQuestion: Record<string, Stroke[]>;
}

interface ExamSessionState {
  phase: ExamSessionPhase;
  templateId: string;
  currentQuestionId: string;
  historiesByQuestion: Record<string, CanvasHistoryState>;
  activeTool: DrawingTool;
  penWidth: StrokeWidthPreset;
  eraserWidth: StrokeWidthPreset;
  storageError: string | null;
  startExam: () => void;
  startGrading: () => void;
  selectQuestion: (questionId: string) => void;
  addStroke: (stroke: Stroke) => void;
  undo: () => void;
  redo: () => void;
  clearStrokes: () => void;
  setActiveTool: (tool: DrawingTool) => void;
  setStrokeWidth: (tool: DrawingTool, width: StrokeWidthPreset) => void;
  resetSession: (templateId?: string) => void;
  clearStorageError: () => void;
}

const QUOTA_ERROR_MESSAGE =
  'ブラウザの保存容量が上限に達したため、手書きデータの一時保存に失敗しました。';

export function resolveActiveTemplate(templateId: string): ExamTemplate {
  return (
    examTemplateRepository.getTemplateById(templateId) ??
    KANKEN_LEVEL_1_TEMPLATE
  );
}

export function getFirstQuestionId(template: ExamTemplate): string {
  return expandTemplateQuestions(template)[0]?.id ?? '';
}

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

export function extractPersistedStrokes(rawStrokes: unknown): Stroke[] {
  if (!Array.isArray(rawStrokes)) {
    return [];
  }

  return rawStrokes
    .map(normalizePersistedStroke)
    .filter((stroke): stroke is Stroke => stroke !== null);
}

export function isExamSessionPhase(value: unknown): value is ExamSessionPhase {
  return value === 'idle' || value === 'exam' || value === 'grading';
}

export function extractPersistedSession(
  persistedState: unknown,
): {
  phase: ExamSessionPhase;
  templateId: string;
  currentQuestionId: string;
  historiesByQuestion: Record<string, CanvasHistoryState>;
} {
  const defaultTemplate = resolveActiveTemplate(KANKEN_LEVEL_1_TEMPLATE_ID);
  const defaultQuestionId = getFirstQuestionId(defaultTemplate);

  if (typeof persistedState !== 'object' || persistedState === null) {
    return {
      phase: 'idle',
      templateId: defaultTemplate.id,
      currentQuestionId: defaultQuestionId,
      historiesByQuestion: {},
    };
  }

  const record = persistedState as Record<string, unknown>;
  const phase: ExamSessionPhase = isExamSessionPhase(record.phase)
    ? record.phase
    : 'idle';
  const templateId =
    typeof record.templateId === 'string' && record.templateId.trim().length > 0
      ? record.templateId
      : KANKEN_LEVEL_1_TEMPLATE_ID;
  const template = resolveActiveTemplate(templateId);
  const validQuestionIds = new Set(
    expandTemplateQuestions(template).map((question) => question.id),
  );
  const fallbackQuestionId = getFirstQuestionId(template);

  const currentQuestionId =
    typeof record.currentQuestionId === 'string' &&
    validQuestionIds.has(record.currentQuestionId)
      ? record.currentQuestionId
      : fallbackQuestionId;

  const historiesByQuestion: Record<string, CanvasHistoryState> = {};

  if (
    typeof record.strokesByQuestion === 'object' &&
    record.strokesByQuestion !== null &&
    !Array.isArray(record.strokesByQuestion)
  ) {
    for (const [questionId, rawStrokes] of Object.entries(
      record.strokesByQuestion as Record<string, unknown>,
    )) {
      if (!validQuestionIds.has(questionId)) {
        continue;
      }
      const strokes = extractPersistedStrokes(rawStrokes);
      if (strokes.length > 0) {
        historiesByQuestion[questionId] = createInitialCanvasHistory(strokes);
      }
    }
  } else if (Array.isArray(record.strokes)) {
    // 旧バージョン（単一キャンバス）からの安全な移行
    const legacyStrokes = extractPersistedStrokes(record.strokes);
    if (legacyStrokes.length > 0 && fallbackQuestionId) {
      historiesByQuestion[fallbackQuestionId] =
        createInitialCanvasHistory(legacyStrokes);
    }
  }

  return {
    phase,
    templateId: template.id,
    currentQuestionId,
    historiesByQuestion,
  };
}

function updateQuestionHistory(
  state: ExamSessionState,
  updater: (current: CanvasHistoryState) => CanvasHistoryState,
): Partial<ExamSessionState> {
  const questionId = state.currentQuestionId;
  if (!questionId) {
    return {};
  }

  const currentHistory =
    state.historiesByQuestion[questionId] ?? createInitialCanvasHistory();
  const nextHistory = updater(currentHistory);

  if (nextHistory === currentHistory) {
    return {};
  }

  return {
    historiesByQuestion: {
      ...state.historiesByQuestion,
      [questionId]: nextHistory,
    },
  };
}

function serializeStrokesByQuestion(
  historiesByQuestion: Record<string, CanvasHistoryState>,
): Record<string, Stroke[]> {
  const result: Record<string, Stroke[]> = {};
  for (const [questionId, history] of Object.entries(historiesByQuestion)) {
    if (history.strokes.length > 0) {
      result[questionId] = history.strokes;
    }
  }
  return result;
}

const DEFAULT_FIRST_QUESTION_ID = getFirstQuestionId(KANKEN_LEVEL_1_TEMPLATE);

export const useExamSessionStore = create<ExamSessionState>()(
  persist(
    (set) => ({
      phase: 'idle',
      templateId: KANKEN_LEVEL_1_TEMPLATE_ID,
      currentQuestionId: DEFAULT_FIRST_QUESTION_ID,
      historiesByQuestion: {},
      activeTool: 'pen',
      penWidth: 'medium',
      eraserWidth: 'medium',
      storageError: null,
      startExam: () => set({ phase: 'exam' }),
      startGrading: () => set({ phase: 'grading' }),
      selectQuestion: (questionId) =>
        set((state) => {
          if (state.currentQuestionId === questionId) {
            return state;
          }
          const template = resolveActiveTemplate(state.templateId);
          const exists = expandTemplateQuestions(template).some(
            (question) => question.id === questionId,
          );
          return exists ? { currentQuestionId: questionId } : state;
        }),
      addStroke: (stroke) =>
        set((state) =>
          updateQuestionHistory(state, (history) => pushStroke(history, stroke)),
        ),
      undo: () =>
        set((state) => updateQuestionHistory(state, undoCanvasAction)),
      redo: () =>
        set((state) => updateQuestionHistory(state, redoCanvasAction)),
      clearStrokes: () =>
        set((state) => updateQuestionHistory(state, clearAllStrokes)),
      setActiveTool: (tool) => set({ activeTool: tool }),
      setStrokeWidth: (tool, width) =>
        set(tool === 'pen' ? { penWidth: width } : { eraserWidth: width }),
      resetSession: (templateId = KANKEN_LEVEL_1_TEMPLATE_ID) => {
        const template = resolveActiveTemplate(templateId);
        set({
          phase: 'idle',
          templateId: template.id,
          currentQuestionId: getFirstQuestionId(template),
          historiesByQuestion: {},
          activeTool: 'pen',
          penWidth: 'medium',
          eraserWidth: 'medium',
          storageError: null,
        });
      },
      clearStorageError: () => set({ storageError: null }),
    }),
    {
      name: ACTIVE_EXAM_STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() =>
        createSafeLocalStorage(() => {
          useExamSessionStore.setState({ storageError: QUOTA_ERROR_MESSAGE });
        }),
      ),
      partialize: (state): PersistedExamSession => ({
        phase: state.phase,
        templateId: state.templateId,
        currentQuestionId: state.currentQuestionId,
        strokesByQuestion: serializeStrokesByQuestion(state.historiesByQuestion),
      }),
      migrate: (persistedState) => extractPersistedSession(persistedState),
      merge: (persistedState, currentState) => {
        const restored = extractPersistedSession(persistedState);
        return {
          ...currentState,
          ...restored,
        };
      },
    },
  ),
);
