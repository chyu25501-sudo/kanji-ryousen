import type { GradeResult } from '@/types/grading';
import { cn } from '@/utils/cn';

interface GradingControlsProps {
  grade: GradeResult | undefined;
  onToggleGrade: (result: GradeResult) => void;
}

const baseButtonClass =
  'flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-none border-2 bg-background text-2xl font-bold leading-none transition-colors touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2';

export function GradingControls({
  grade,
  onToggleGrade,
}: GradingControlsProps) {
  const isCorrect = grade === 'correct';
  const isIncorrect = grade === 'incorrect';

  return (
    <div
      className="flex shrink-0 flex-col items-center gap-3"
      role="group"
      aria-label="正誤入力"
    >
      <button
        type="button"
        onClick={() => onToggleGrade('correct')}
        aria-label="正解（○）"
        title="正解（○）"
        aria-pressed={isCorrect}
        className={cn(
          baseButtonClass,
          'focus-visible:outline-red-600',
          isCorrect
            ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
            : 'border-red-600/50 text-red-600 hover:border-red-600 hover:bg-red-50',
        )}
      >
        ○
      </button>

      <button
        type="button"
        onClick={() => onToggleGrade('incorrect')}
        aria-label="不正解（×）"
        title="不正解（×）"
        aria-pressed={isIncorrect}
        className={cn(
          baseButtonClass,
          'focus-visible:outline-blue-700',
          isIncorrect
            ? 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800'
            : 'border-blue-700/50 text-blue-700 hover:border-blue-700 hover:bg-blue-50',
        )}
      >
        ×
      </button>
    </div>
  );
}
