import { getStroke } from 'perfect-freehand';
import type {
  CanvasSize,
  DrawingTool,
  NormalizedPoint,
  StrokeWidthPreset,
} from '@/types/handwriting';

export interface BoundingRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DrawStrokeOptions {
  tool?: DrawingTool;
  widthPreset?: StrokeWidthPreset;
  fillStyle?: string;
  preview?: boolean;
}

const DEFAULT_PRESSURE = 0.5;

const STROKE_WIDTH_CONFIG: Record<
  DrawingTool,
  Record<StrokeWidthPreset, { ratio: number; min: number; max: number }>
> = {
  pen: {
    thin: { ratio: 0.009, min: 2.2, max: 4.5 },
    medium: { ratio: 0.016, min: 3.5, max: 7.5 },
    thick: { ratio: 0.025, min: 5.5, max: 11 },
  },
  eraser: {
    thin: { ratio: 0.035, min: 8, max: 16 },
    medium: { ratio: 0.06, min: 14, max: 26 },
    thick: { ratio: 0.1, min: 24, max: 42 },
  },
};

const PREVIEW_STROKE_WIDTH_CONFIG: Record<
  DrawingTool,
  Record<StrokeWidthPreset, { ratio: number; min: number; max: number }>
> = {
  pen: {
    thin: { ratio: 0.028, min: 0.8, max: 2.0 },
    medium: { ratio: 0.042, min: 1.1, max: 2.8 },
    thick: { ratio: 0.06, min: 1.5, max: 3.8 },
  },
  eraser: {
    thin: { ratio: 0.04, min: 1.2, max: 4 },
    medium: { ratio: 0.065, min: 2.0, max: 6 },
    thick: { ratio: 0.105, min: 3.0, max: 10 },
  },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

export function isDrawingTool(value: unknown): value is DrawingTool {
  return value === 'pen' || value === 'eraser';
}

export function isStrokeWidthPreset(value: unknown): value is StrokeWidthPreset {
  return value === 'thin' || value === 'medium' || value === 'thick';
}

export function normalizePoint(
  clientX: number,
  clientY: number,
  pressure: number,
  rect: BoundingRectLike,
): NormalizedPoint {
  const x = rect.width > 0 ? clamp01((clientX - rect.left) / rect.width) : 0;
  const y = rect.height > 0 ? clamp01((clientY - rect.top) / rect.height) : 0;
  const normalizedPressure =
    Number.isFinite(pressure) && pressure > 0 ? clamp01(pressure) : DEFAULT_PRESSURE;

  return {
    x,
    y,
    pressure: normalizedPressure,
  };
}

export function denormalizePoints(
  points: readonly NormalizedPoint[],
  size: CanvasSize,
): [number, number, number][] {
  return points.map((point) => [
    point.x * size.width,
    point.y * size.height,
    point.pressure,
  ]);
}

export function getStrokeSize(
  size: CanvasSize,
  tool: DrawingTool = 'pen',
  widthPreset: StrokeWidthPreset = 'medium',
  preview = false,
): number {
  const base = Math.min(size.width, size.height);
  const table = preview ? PREVIEW_STROKE_WIDTH_CONFIG : STROKE_WIDTH_CONFIG;
  const config = table[tool][widthPreset];
  return Math.max(config.min, Math.min(config.max, base * config.ratio));
}

export function getStrokeOutline(
  points: readonly NormalizedPoint[],
  size: CanvasSize,
  tool: DrawingTool = 'pen',
  widthPreset: StrokeWidthPreset = 'medium',
  preview = false,
): number[][] {
  if (points.length === 0 || size.width <= 0 || size.height <= 0) {
    return [];
  }

  const inputPoints = denormalizePoints(points, size);

  return getStroke(inputPoints, {
    size: getStrokeSize(size, tool, widthPreset, preview),
    thinning: tool === 'eraser' ? 0 : 0.45,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: false,
  });
}

export function drawStrokeOnContext(
  ctx: CanvasRenderingContext2D,
  points: readonly NormalizedPoint[],
  size: CanvasSize,
  options: DrawStrokeOptions = {},
): void {
  const tool = options.tool ?? 'pen';
  const widthPreset = options.widthPreset ?? 'medium';
  const fillStyle = options.fillStyle ?? '#171717';
  const preview = options.preview ?? false;

  const outline = getStrokeOutline(points, size, tool, widthPreset, preview);
  const firstPoint = outline[0];

  if (!firstPoint) {
    return;
  }

  const [firstX = 0, firstY = 0] = firstPoint;

  ctx.save();
  ctx.globalCompositeOperation =
    tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.fillStyle = fillStyle;
  ctx.beginPath();

  if (outline.length === 1) {
    const radius = getStrokeSize(size, tool, widthPreset, preview) / 2;
    ctx.arc(firstX, firstY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.moveTo(firstX, firstY);

  for (let i = 0; i < outline.length; i += 1) {
    const current = outline[i];
    const next = outline[(i + 1) % outline.length];
    if (!current || !next) {
      continue;
    }
    const [x0 = 0, y0 = 0] = current;
    const [x1 = 0, y1 = 0] = next;
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    ctx.quadraticCurveTo(x0, y0, midX, midY);
  }

  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createStrokeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
