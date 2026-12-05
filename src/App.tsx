import { useState } from 'react';
import { ExamScreen } from '@/components/ExamScreen';
import { TopScreen } from '@/components/TopScreen';
import { cn } from '@/utils/cn';

type Screen = 'top' | 'exam';

export default function App() {
  const [screen, setScreen] = useState<Screen>('top');

  return (
    <div
      className={cn(
        'min-h-screen flex flex-col bg-background text-foreground',
        screen === 'exam' && 'select-none no-touch-select',
      )}
    >
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-2xl font-bold tracking-tight">漢字撩戦</h1>
      </header>

      <main
        className={cn(
          'flex-1 flex',
          screen === 'top' ? 'items-center justify-center p-6' : 'flex-col',
        )}
      >
        {screen === 'top' ? (
          <TopScreen onStartExam={() => setScreen('exam')} />
        ) : (
          <ExamScreen />
        )}
      </main>

      <footer className="border-t border-border px-6 py-4 text-center text-xs text-muted-foreground">
        本ツールは個人開発による非公式の学習補助ツールです。日本漢字能力検定協会とは一切関係ありません。
      </footer>
    </div>
  );
}
