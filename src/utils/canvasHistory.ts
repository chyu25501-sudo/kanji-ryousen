import type {
  CanvasAction,
  CanvasHistoryState,
  Stroke,
} from '@/types/handwriting';

export function createInitialCanvasHistory(
  initialStrokes: readonly Stroke[] = [],
): CanvasHistoryState {
  const strokes = [...initialStrokes];
  return {
    strokes,
    undoStack: strokes.map((stroke) => ({ type: 'addStroke', stroke })),
    redoStack: [],
  };
}

export function pushStroke(
  state: CanvasHistoryState,
  stroke: Stroke,
): CanvasHistoryState {
  return {
    strokes: [...state.strokes, stroke],
    undoStack: [...state.undoStack, { type: 'addStroke', stroke }],
    redoStack: [],
  };
}

export function clearAllStrokes(state: CanvasHistoryState): CanvasHistoryState {
  if (state.strokes.length === 0) {
    return state;
  }

  const clearAction: CanvasAction = {
    type: 'clear',
    previousStrokes: [...state.strokes],
  };

  return {
    strokes: [],
    undoStack: [...state.undoStack, clearAction],
    redoStack: [],
  };
}

export function undoCanvasAction(
  state: CanvasHistoryState,
): CanvasHistoryState {
  const lastAction = state.undoStack[state.undoStack.length - 1];
  if (!lastAction) {
    return state;
  }

  const nextUndoStack = state.undoStack.slice(0, -1);
  const nextRedoStack = [...state.redoStack, lastAction];

  if (lastAction.type === 'addStroke') {
    return {
      strokes: state.strokes.slice(0, -1),
      undoStack: nextUndoStack,
      redoStack: nextRedoStack,
    };
  }

  return {
    strokes: [...lastAction.previousStrokes],
    undoStack: nextUndoStack,
    redoStack: nextRedoStack,
  };
}

export function redoCanvasAction(
  state: CanvasHistoryState,
): CanvasHistoryState {
  const nextAction = state.redoStack[state.redoStack.length - 1];
  if (!nextAction) {
    return state;
  }

  const nextRedoStack = state.redoStack.slice(0, -1);
  const nextUndoStack = [...state.undoStack, nextAction];

  if (nextAction.type === 'addStroke') {
    return {
      strokes: [...state.strokes, nextAction.stroke],
      undoStack: nextUndoStack,
      redoStack: nextRedoStack,
    };
  }

  return {
    strokes: [],
    undoStack: nextUndoStack,
    redoStack: nextRedoStack,
  };
}
