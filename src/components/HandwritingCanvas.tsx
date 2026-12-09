import {
  useCallback,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type {
  CanvasSize,
  DrawingTool,
  NormalizedPoint,
  Stroke,
  StrokeWidthPreset,
} from '@/types/handwriting';
import { cn } from '@/utils/cn';
import {
  createStrokeId,
  drawStrokeOnContext,
  normalizePoint,
} from '@/utils/handwriting';

interface HandwritingCanvasProps {
  strokes: readonly Stroke[];
  tool: DrawingTool;
  widthPreset: StrokeWidthPreset;
  onStrokeComplete: (stroke: Stroke) => void;
  readOnly?: boolean;
  className?: string;
}

export function HandwritingCanvas({
  strokes,
  tool,
  widthPreset,
  onStrokeComplete,
  readOnly = false,
  className,
}: HandwritingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<CanvasSize>({ width: 0, height: 0 });
  const strokesRef = useRef<readonly Stroke[]>(strokes);
  const activePointerIdRef = useRef<number | null>(null);
  const activePointsRef = useRef<NormalizedPoint[]>([]);
  const activeStrokeMetaRef = useRef<{
    tool: DrawingTool;
    widthPreset: StrokeWidthPreset;
  }>({ tool, widthPreset });

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (const stroke of strokesRef.current) {
      drawStrokeOnContext(
        ctx,
        stroke.points,
        { width, height },
        {
          tool: stroke.tool,
          widthPreset: stroke.widthPreset,
        },
      );
    }

    if (activePointsRef.current.length > 0) {
      drawStrokeOnContext(
        ctx,
        activePointsRef.current,
        { width, height },
        activeStrokeMetaRef.current,
      );
    }
  }, []);

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const nextWidth = Math.max(1, Math.round(rect.width * dpr));
    const nextHeight = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
      canvas.width = nextWidth;
      canvas.height = nextHeight;
    }

    sizeRef.current = { width: rect.width, height: rect.height };
    redraw();
  }, [redraw]);

  useEffect(() => {
    strokesRef.current = strokes;
    redraw();
  }, [strokes, redraw]);

  useEffect(() => {
    syncCanvasSize();

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const handleResize = () => {
      syncCanvasSize();
    };

    const preventTouchSelection = (event: TouchEvent) => {
      event.preventDefault();
    };

    window.addEventListener('resize', handleResize);
    canvas.addEventListener('touchstart', preventTouchSelection, { passive: false });
    canvas.addEventListener('touchmove', preventTouchSelection, { passive: false });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(canvas);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('touchstart', preventTouchSelection);
      canvas.removeEventListener('touchmove', preventTouchSelection);
      observer?.disconnect();
    };
  }, [syncCanvasSize]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (readOnly) {
      return;
    }

    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    if (activePointerIdRef.current !== null) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    event.preventDefault();
    window.getSelection()?.removeAllRanges();

    if (sizeRef.current.width <= 0 || sizeRef.current.height <= 0) {
      syncCanvasSize();
    }

    if (typeof canvas.setPointerCapture === 'function') {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // 一部環境でキャプチャできない場合も描画を継続する
      }
    }

    const rect = canvas.getBoundingClientRect();
    const point = normalizePoint(event.clientX, event.clientY, event.pressure, rect);

    activePointerIdRef.current = event.pointerId;
    activeStrokeMetaRef.current = { tool, widthPreset };
    activePointsRef.current = [point];
    redraw();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (readOnly || activePointerIdRef.current !== event.pointerId) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    event.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const nativeEvent = event.nativeEvent;
    const coalesced =
      typeof nativeEvent.getCoalescedEvents === 'function'
        ? nativeEvent.getCoalescedEvents()
        : [];
    const sourceEvents = coalesced.length > 0 ? coalesced : [nativeEvent];

    for (const sourceEvent of sourceEvents) {
      activePointsRef.current.push(
        normalizePoint(
          sourceEvent.clientX,
          sourceEvent.clientY,
          sourceEvent.pressure,
          rect,
        ),
      );
    }

    redraw();
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (readOnly || activePointerIdRef.current !== event.pointerId) {
      return;
    }

    const canvas = canvasRef.current;
    if (
      canvas &&
      typeof canvas.releasePointerCapture === 'function' &&
      typeof canvas.hasPointerCapture === 'function' &&
      canvas.hasPointerCapture(event.pointerId)
    ) {
      canvas.releasePointerCapture(event.pointerId);
    }

    const completedPoints = activePointsRef.current;
    const completedMeta = activeStrokeMetaRef.current;
    activePointerIdRef.current = null;
    activePointsRef.current = [];

    if (completedPoints.length > 0) {
      onStrokeComplete({
        id: createStrokeId(),
        tool: completedMeta.tool,
        widthPreset: completedMeta.widthPreset,
        points: completedPoints,
      });
    }

    redraw();
  };

  return (
    <div
      className={cn(
        'relative h-full aspect-[1/2] max-w-full min-h-[240px] min-w-[140px]',
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        aria-label="手書き解答キャンバス"
        aria-readonly={readOnly || undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onContextMenu={(event) => event.preventDefault()}
        className={cn(
          'block h-full w-full touch-none select-none no-touch-select border border-foreground/25 bg-white shadow-xs',
          readOnly
            ? 'cursor-default'
            : tool === 'eraser'
              ? 'cursor-cell'
              : 'cursor-crosshair',
        )}
      />
    </div>
  );
}
