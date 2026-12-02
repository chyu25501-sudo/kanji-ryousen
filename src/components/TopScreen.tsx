interface TopScreenProps {
  onStartExam: () => void;
}

export function TopScreen({ onStartExam }: TopScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-8 text-center">
      <p className="text-muted-foreground">
        漢検の過去問・模擬試験の手書き解答および自己採点を補助するWebツールです。
      </p>
      <button
        type="button"
        onClick={onStartExam}
        className="min-w-52 cursor-pointer rounded-none border border-foreground bg-foreground px-10 py-3.5 text-base font-medium tracking-widest text-background transition-colors hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        試験を解く
      </button>
    </div>
  );
}
