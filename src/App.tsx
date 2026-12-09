import { useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ExamScreen } from '@/components/ExamScreen';
import { TopScreen } from '@/components/TopScreen';
import { useExamSessionStore } from '@/stores/examSessionStore';
import { cn } from '@/utils/cn';

export default function App() {
  const phase = useExamSessionStore((state) => state.phase);
  const startExam = useExamSessionStore((state) => state.startExam);
  const startGrading = useExamSessionStore((state) => state.startGrading);
  const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);

  const isCompactLayout = phase === 'exam' || phase === 'grading';

  return (
    <div
      className={cn(
        'flex flex-col bg-background text-foreground',
        isCompactLayout
          ? 'h-dvh overflow-hidden select-none no-touch-select'
          : 'min-h-screen',
      )}
    >
      <header
        className={cn(
          'shrink-0 border-b border-border flex items-center justify-between gap-4',
          isCompactLayout ? 'px-4 py-1.5' : 'px-6 py-4',
        )}
      >
        <h1
          className={cn(
            'font-bold tracking-tight',
            isCompactLayout ? 'text-base' : 'text-2xl',
          )}
        >
          漢字撩戦
        </h1>

        {phase === 'exam' && (
          <button
            type="button"
            onClick={() => setIsFinishDialogOpen(true)}
            className="cursor-pointer rounded-none border-2 border-red-600 bg-background px-3 py-1 text-xs font-bold tracking-wider text-red-700 transition-colors touch-manipulation hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            採点する
          </button>
        )}

        {phase === 'grading' && (
          <span className="border border-red-600/60 bg-red-50 px-2.5 py-0.5 text-xs font-bold tracking-wider text-red-700">
            自己採点
          </span>
        )}
      </header>

      <main
        className={cn(
          'flex-1 min-h-0 flex',
          isCompactLayout ? 'flex-col' : 'items-center justify-center p-6',
        )}
      >
        {phase === 'idle' ? (
          <TopScreen onStartExam={startExam} />
        ) : (
          <ExamScreen mode={phase === 'grading' ? 'grading' : 'solving'} />
        )}
      </main>

      <footer
        className={cn(
          'shrink-0 border-t border-border text-center text-muted-foreground',
          isCompactLayout
            ? 'px-3 py-1 text-[10px] leading-tight'
            : 'px-6 py-4 text-xs',
        )}
      >
        本ツールは個人開発による非公式の学習補助ツールです。日本漢字能力検定協会とは一切関係ありません。
      </footer>

      <ConfirmDialog
        open={isFinishDialogOpen}
        message="試験を終了して、自己採点へ移りますか？"
        onConfirm={() => {
          setIsFinishDialogOpen(false);
          startGrading();
        }}
        onCancel={() => setIsFinishDialogOpen(false)}
      />
    </div>
  );
}
