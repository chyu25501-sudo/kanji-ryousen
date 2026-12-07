import { useState } from 'react';
import { ExamScreen } from '@/components/ExamScreen';
import { TopScreen } from '@/components/TopScreen';
import { cn } from '@/utils/cn';

type Screen = 'top' | 'exam';

export default function App() {
  const [screen, setScreen] = useState<Screen>('top');
  const isExam = screen === 'exam';

  return (
    <div
      className={cn(
        'flex flex-col bg-background text-foreground',
        isExam
          ? 'h-dvh overflow-hidden select-none no-touch-select'
          : 'min-h-screen',
      )}
    >
      <header
        className={cn(
          'shrink-0 border-b border-border',
          isExam ? 'px-4 py-1.5' : 'px-6 py-4',
        )}
      >
        <h1
          className={cn(
            'font-bold tracking-tight',
            isExam ? 'text-base' : 'text-2xl',
          )}
        >
          漢字撩戦
        </h1>
      </header>

      <main
        className={cn(
          'flex-1 min-h-0 flex',
          isExam ? 'flex-col' : 'items-center justify-center p-6',
        )}
      >
        {isExam ? (
          <ExamScreen />
        ) : (
          <TopScreen onStartExam={() => setScreen('exam')} />
        )}
      </main>

      <footer
        className={cn(
          'shrink-0 border-t border-border text-center text-muted-foreground',
          isExam
            ? 'px-3 py-1 text-[10px] leading-tight'
            : 'px-6 py-4 text-xs',
        )}
      >
        本ツールは個人開発による非公式の学習補助ツールです。日本漢字能力検定協会とは一切関係ありません。
      </footer>
    </div>
  );
}
