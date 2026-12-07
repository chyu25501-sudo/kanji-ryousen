import { memo, useEffect, useMemo, useRef } from 'react';
import {
  EMPTY_STROKES,
  useExamSessionStore,
} from '@/stores/examSessionStore';
import type { ExamQuestion, ExamTemplate } from '@/types/examTemplate';
import { cn } from '@/utils/cn';
import { expandTemplateQuestions } from '@/utils/examTemplate';
import { QuestionStrokePreview } from './QuestionStrokePreview';

interface QuestionListProps {
  template: ExamTemplate;
  currentQuestionId: string;
  onSelectQuestion: (questionId: string) => void;
}

interface QuestionGroup {
  key: string;
  heading: string;
  questions: ExamQuestion[];
}

interface QuestionListItemProps {
  question: ExamQuestion;
  isSelected: boolean;
  onSelect: (questionId: string) => void;
}

function renderVerticalTextWithUprightDigits(text: string) {
  return text.split(/(\d+)/g).map((segment, index) => {
    if (segment.length === 0) {
      return null;
    }
    if (/^\d+$/.test(segment)) {
      return (
        <span key={index} className="tate-chu-yoko">
          {segment}
        </span>
      );
    }
    return <span key={index}>{segment}</span>;
  });
}

const QuestionListItem = memo(function QuestionListItem({
  question,
  isSelected,
  onSelect,
}: QuestionListItemProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const strokes = useExamSessionStore(
    (state) =>
      state.historiesByQuestion[question.id]?.strokes ?? EMPTY_STROKES,
  );
  const isNumeric = /^\d+$/.test(question.questionNumberLabel);

  useEffect(() => {
    if (isSelected && typeof buttonRef.current?.scrollIntoView === 'function') {
      buttonRef.current.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [isSelected]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => onSelect(question.id)}
      aria-current={isSelected ? 'true' : undefined}
      aria-label={question.displayLabel}
      className={cn(
        'flex shrink-0 cursor-pointer flex-col items-center justify-between gap-0.5 rounded-none border px-1 py-1 text-[11px] transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring md:w-full md:flex-row md:px-2 md:py-1 md:text-xs',
        isSelected
          ? 'border-foreground bg-foreground/10 font-bold text-foreground'
          : 'border-border bg-background text-foreground hover:bg-accent',
      )}
    >
      <span className="writing-vertical leading-none md:[writing-mode:horizontal-tb]">
        {isNumeric ? (
          <span className="tate-chu-yoko">{question.questionNumberLabel}</span>
        ) : (
          question.questionNumberLabel
        )}
      </span>
      <QuestionStrokePreview strokes={strokes} />
    </button>
  );
});

export function QuestionList({
  template,
  currentQuestionId,
  onSelectQuestion,
}: QuestionListProps) {
  const groups = useMemo<QuestionGroup[]>(() => {
    const expanded = expandTemplateQuestions(template);
    const groupMap = new Map<string, QuestionGroup>();

    for (const question of expanded) {
      const key = `${question.majorSectionId}:${question.subSectionId}`;
      const existing = groupMap.get(key);
      if (existing) {
        existing.questions.push(question);
      } else {
        const heading = question.subSectionLabel
          ? `${question.majorSectionLabel} ${question.subSectionLabel}`
          : question.majorSectionLabel;
        groupMap.set(key, {
          key,
          heading,
          questions: [question],
        });
      }
    }

    return Array.from(groupMap.values());
  }, [template]);

  return (
    <nav
      aria-label="設問一覧"
      className="w-full overflow-x-auto border-t border-border bg-muted/20 px-1.5 py-1.5 md:h-full md:w-44 md:shrink-0 md:overflow-x-hidden md:overflow-y-auto md:border-t-0 md:border-r md:px-2 md:py-2"
    >
      <div className="flex flex-row items-stretch gap-2 md:flex-col md:gap-3">
        {groups.map((group) => (
          <div
            key={group.key}
            className="flex shrink-0 flex-row items-stretch gap-1.5 md:w-full md:flex-col md:gap-1"
          >
            <div className="writing-vertical flex shrink-0 items-center justify-center border-r border-border/80 px-1 py-1 text-[11px] font-medium tracking-wider text-muted-foreground md:w-full md:justify-start md:border-r-0 md:border-b md:bg-muted/50 md:px-2 md:py-1 md:[writing-mode:horizontal-tb]">
              <span>{renderVerticalTextWithUprightDigits(group.heading)}</span>
            </div>
            <div className="flex flex-row items-stretch gap-1 md:flex-col md:gap-1">
              {group.questions.map((question) => (
                <QuestionListItem
                  key={question.id}
                  question={question}
                  isSelected={question.id === currentQuestionId}
                  onSelect={onSelectQuestion}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
