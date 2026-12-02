import { Eraser, Pencil, Redo2, Trash2, Undo2 } from 'lucide-react';
import type { DrawingTool, StrokeWidthPreset } from '@/types/handwriting';
import { cn } from '@/utils/cn';

interface CanvasControlsProps {
  activeTool: DrawingTool;
  currentWidth: StrokeWidthPreset;
  canUndo: boolean;
  canRedo: boolean;
  canClear: boolean;
  onSelectTool: (tool: DrawingTool) => void;
  onSelectWidth: (width: StrokeWidthPreset) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
}

const WIDTH_OPTIONS: ReadonlyArray<{
  value: StrokeWidthPreset;
  label: string;
  dotClass: string;
}> = [
  { value: 'thin', label: '細', dotClass: 'h-1.5 w-1.5' },
  { value: 'medium', label: '中', dotClass: 'h-2.5 w-2.5' },
  { value: 'thick', label: '太', dotClass: 'h-3.5 w-3.5' },
];

const baseButtonClass =
  'flex items-center justify-center gap-2 whitespace-nowrap rounded-none border border-border bg-background px-4 py-2.5 text-sm tracking-wider text-foreground transition-colors touch-manipulation cursor-pointer hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-background';

const activeButtonClass =
  'border-foreground bg-foreground text-background hover:bg-foreground/90';

export function CanvasControls({
  activeTool,
  currentWidth,
  canUndo,
  canRedo,
  canClear,
  onSelectTool,
  onSelectWidth,
  onUndo,
  onRedo,
  onClear,
}: CanvasControlsProps) {
  return (
    <div
      className="flex w-36 flex-col gap-4"
      role="region"
      aria-label="手書きキャンバス操作"
    >
      <div className="flex flex-col gap-2" role="group" aria-label="描画ツール">
        <button
          type="button"
          onClick={() => onSelectTool('pen')}
          aria-pressed={activeTool === 'pen'}
          className={cn(
            baseButtonClass,
            activeTool === 'pen' && activeButtonClass,
          )}
        >
          <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ペン</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('eraser')}
          aria-pressed={activeTool === 'eraser'}
          className={cn(
            baseButtonClass,
            activeTool === 'eraser' && activeButtonClass,
          )}
        >
          <Eraser className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>消しゴム</span>
        </button>
      </div>

      <div className="flex flex-col gap-1.5" role="group" aria-label="太さ設定">
        <p className="text-center text-xs text-muted-foreground">
          {activeTool === 'pen' ? 'ペンの太さ' : '消しゴムの太さ'}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {WIDTH_OPTIONS.map((option) => {
            const isSelected = currentWidth === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelectWidth(option.value)}
                aria-pressed={isSelected}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 rounded-none border border-border bg-background py-2 text-xs text-foreground transition-colors touch-manipulation cursor-pointer hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  isSelected && activeButtonClass,
                )}
              >
                <span className="flex h-4 items-center justify-center" aria-hidden="true">
                  <span
                    className={cn(
                      'rounded-full',
                      option.dotClass,
                      isSelected ? 'bg-background' : 'bg-foreground',
                    )}
                  />
                </span>
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="flex flex-col gap-2.5 border-t border-border pt-4"
        role="group"
        aria-label="履歴操作"
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className={baseButtonClass}
        >
          <Undo2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>一画戻す</span>
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className={baseButtonClass}
        >
          <Redo2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>やり直す</span>
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!canClear}
          className={cn(
            baseButtonClass,
            'enabled:hover:border-destructive enabled:hover:text-destructive',
          )}
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>全部消す</span>
        </button>
      </div>
    </div>
  );
}
