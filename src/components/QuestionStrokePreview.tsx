import { memo, useEffect, useRef } from 'react';
import type { Stroke } from '@/types/handwriting';
import { cn } from '@/utils/cn';
import { drawStrokeOnContext } from '@/utils/handwriting';

const PREVIEW_WIDTH = 20;
const PREVIEW_HEIGHT = 40;

interface QuestionStrokePreviewProps {
  strokes: readonly Stroke[];
  className?: string;
}

export const QuestionStrokePreview = memo(function QuestionStrokePreview({
  strokes,
  className,
}: QuestionStrokePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (strokes.length === 0) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backingWidth = Math.round(PREVIEW_WIDTH * dpr);
    const backingHeight = Math.round(PREVIEW_HEIGHT * dpr);

    if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
      canvas.width = backingWidth;
      canvas.height = backingHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT);

    for (const stroke of strokes) {
      drawStrokeOnContext(
        ctx,
        stroke.points,
        { width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT },
        {
          tool: stroke.tool,
          widthPreset: stroke.widthPreset,
          preview: true,
        },
      );
    }
  }, [strokes]);

  if (strokes.length === 0) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'block h-8 w-4 md:h-10 md:w-5 shrink-0 border border-foreground/20 bg-white',
          className,
        )}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        'block h-8 w-4 md:h-10 md:w-5 shrink-0 border border-foreground/30 bg-white',
        className,
      )}
    />
  );
});
