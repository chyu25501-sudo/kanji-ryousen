export type DrawingTool = 'pen' | 'eraser';

export type StrokeWidthPreset = 'thin' | 'medium' | 'thick';

export interface NormalizedPoint {
  x: number;
  y: number;
  pressure: number;
}

export interface Stroke {
  id: string;
  tool: DrawingTool;
  widthPreset: StrokeWidthPreset;
  points: NormalizedPoint[];
}

export interface CanvasSize {
  width: number;
  height: number;
}

export type CanvasAction =
  | { type: 'addStroke'; stroke: Stroke }
  | { type: 'clear'; previousStrokes: Stroke[] };

export interface CanvasHistoryState {
  strokes: Stroke[];
  undoStack: CanvasAction[];
  redoStack: CanvasAction[];
}
