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

const iconButtonClass =
  'flex h-10 w-11 md:h-11 md:w-12 items-center justify-center rounded-none border border-border bg-background text-foreground transition-colors touch-manipulation cursor-pointer hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-background';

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
      className="flex max-h-full shrink-0 flex-col items-center gap-2.5 overflow-y-auto"
      role="region"
      aria-label="手書きキャンバス操作"
    >
      <div className="flex flex-col gap-1.5" role="group" aria-label="描画ツール">
        <button
          type="button"
          onClick={() => onSelectTool('pen')}
          aria-label="ペン"
          title="ペン"
          aria-pressed={activeTool === 'pen'}
          className={cn(
            iconButtonClass,
            activeTool === 'pen' && activeButtonClass,
          )}
        >
          <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('eraser')}
          aria-label="消しゴム"
          title="消しゴム"
          aria-pressed={activeTool === 'eraser'}
          className={cn(
            iconButtonClass,
            activeTool === 'eraser' && activeButtonClass,
          )}
        >
          <Eraser className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <div
        className="flex flex-col gap-1 border-t border-border pt-2.5"
        role="group"
        aria-label={activeTool === 'pen' ? 'ペンの太さ' : '消しゴムの太さ'}
      >
        {WIDTH_OPTIONS.map((option) => {
          const isSelected = currentWidth === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelectWidth(option.value)}
              aria-label={option.label}
              title={option.label}
              aria-pressed={isSelected}
              className={cn(
                'flex h-8 w-11 md:h-9 md:w-12 items-center justify-center rounded-none border border-border bg-background text-foreground transition-colors touch-manipulation cursor-pointer hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                isSelected && activeButtonClass,
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'rounded-full',
                  option.dotClass,
                  isSelected ? 'bg-background' : 'bg-foreground',
                )}
              />
            </button>
          );
        })}
      </div>

      <div
        className="flex flex-col gap-1.5 border-t border-border pt-2.5"
        role="group"
        aria-label="履歴操作"
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="一画戻す"
          title="一画戻す"
          className={iconButtonClass}
        >
          <Undo2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="やり直す"
          title="やり直す"
          className={iconButtonClass}
        >
          <Redo2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!canClear}
          aria-label="全部消す"
          title="全部消す"
          className={cn(
            iconButtonClass,
            'enabled:hover:border-destructive enabled:hover:text-destructive',
          )}
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
