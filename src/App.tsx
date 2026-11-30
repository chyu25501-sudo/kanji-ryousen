import { cn } from '@/utils/cn';

export default function App() {
  return (
    <div className={cn('min-h-screen flex flex-col bg-background text-foreground')}>
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-2xl font-bold tracking-tight">漢字撩戦</h1>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <p className="text-muted-foreground text-center">
          漢検の過去問・模擬試験の手書き解答および自己採点を補助するWebツールです。
        </p>
      </main>

      <footer className="border-t border-border px-6 py-4 text-center text-xs text-muted-foreground">
        本ツールは個人開発による非公式の学習補助ツールです。日本漢字能力検定協会とは一切関係ありません。
      </footer>
    </div>
  );
}
