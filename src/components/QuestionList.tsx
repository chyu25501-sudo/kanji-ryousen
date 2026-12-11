import { memo, useEffect, useMemo, useRef } from 'react';
import {
  EMPTY_STROKES,
  useExamSessionStore,
} from '@/stores/examSessionStore';
import type { ExamQuestion, ExamTemplate } from '@/types/examTemplate';
import { cn } from '@/utils/cn';
import { expandTemplateQuestions } from '@/utils/examTemplate';
import {
  formatScoreFraction,
  type ExamScoreSummary,
  type ScoreFraction,
} from '@/utils/scoring';
import { QuestionStrokePreview } from './QuestionStrokePreview';

interface QuestionListProps {
  template: ExamTemplate;
  currentQuestionId: string;
  showGrades?: boolean;
  scoreSummary?: ExamScoreSummary;
  onSelectQuestion: (questionId: string) => void;
}

interface SubSectionGroup {
  subSectionId: string;
  label?: string;
  questions: ExamQuestion[];
}

interface MajorSectionGroup {
  majorSectionId: string;
  label: string;
  subGroups: SubSectionGroup[];
}

interface QuestionListItemProps {
  question: ExamQuestion;
  isSelected: boolean;
  showGrades: boolean;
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

function SectionHeading({
  label,
  score,
  isSubSection = false,
  dataSectionId,
}: {
  label: string;
  score?: ScoreFraction;
  isSubSection?: boolean;
  dataSectionId: string;
}) {
  return (
    <div
      data-score-section={dataSectionId}
      className={cn(
        'flex shrink-0 flex-col items-center justify-center gap-1 border-r border-border/80 px-1 py-1 text-[11px] font-medium tracking-wider md:w-full md:flex-row md:justify-between md:border-r-0 md:border-b md:px-2 md:py-1',
        isSubSection
          ? 'bg-muted/30 text-muted-foreground/90 md:pl-3'
          : 'bg-muted/50 text-muted-foreground',
      )}
    >
      <span
        data-subsection-box={isSubSection ? 'list' : undefined}
        className={cn(
          'writing-vertical leading-none md:[writing-mode:horizontal-tb]',
          isSubSection &&
            'border border-foreground/60 bg-background px-0.5 py-1 text-foreground md:px-1 md:py-0.5',
        )}
      >
        {renderVerticalTextWithUprightDigits(label)}
      </span>
      {score && (
        <span className="text-[10px] font-semibold tabular-nums leading-none text-foreground/80 md:text-[11px]">
          {formatScoreFraction(score)}
        </span>
      )}
    </div>
  );
}

const QuestionListItem = memo(function QuestionListItem({
  question,
  isSelected,
  showGrades,
  onSelect,
}: QuestionListItemProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const strokes = useExamSessionStore(
    (state) =>
      state.historiesByQuestion[question.id]?.strokes ?? EMPTY_STROKES,
  );
  const grade = useExamSessionStore((state) =>
    showGrades ? state.gradesByQuestion[question.id] : undefined,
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

  const gradeSurfaceClass =
    grade === 'correct'
      ? isSelected
        ? 'border-red-600 bg-red-100 font-bold text-foreground'
        : 'border-red-300 bg-red-50/90 text-foreground hover:bg-red-100/70'
      : grade === 'incorrect'
        ? isSelected
          ? 'border-blue-700 bg-blue-100 font-bold text-foreground'
          : 'border-blue-300 bg-blue-50/90 text-foreground hover:bg-blue-100/70'
        : isSelected
          ? 'border-foreground bg-foreground/10 font-bold text-foreground'
          : 'border-border bg-background text-foreground hover:bg-accent';

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => onSelect(question.id)}
      aria-current={isSelected ? 'true' : undefined}
      aria-label={question.displayLabel}
      data-grade={grade}
      className={cn(
        'flex shrink-0 cursor-pointer flex-col items-center justify-between gap-0.5 rounded-none border px-1 py-1 text-[11px] transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring md:w-full md:flex-row md:px-2 md:py-1 md:text-xs',
        gradeSurfaceClass,
      )}
    >
      <span className="flex items-center gap-0.5 md:gap-1.5">
        <span className="writing-vertical leading-none md:[writing-mode:horizontal-tb]">
          {isNumeric ? (
            <span className="tate-chu-yoko">{question.questionNumberLabel}</span>
          ) : (
            question.questionNumberLabel
          )}
        </span>
        {grade && (
          <span
            aria-hidden="true"
            className={cn(
              'text-[11px] font-bold leading-none md:text-xs',
              grade === 'correct' ? 'text-red-600' : 'text-blue-700',
            )}
          >
            {grade === 'correct' ? '○' : '×'}
          </span>
        )}
      </span>
      <QuestionStrokePreview strokes={strokes} />
    </button>
  );
});

export function QuestionList({
  template,
  currentQuestionId,
  showGrades = false,
  scoreSummary,
  onSelectQuestion,
}: QuestionListProps) {
  const majorGroups = useMemo<MajorSectionGroup[]>(() => {
    const expanded = expandTemplateQuestions(template);
    const majorMap = new Map<string, MajorSectionGroup>();

    for (const question of expanded) {
      let majorGroup = majorMap.get(question.majorSectionId);
      if (!majorGroup) {
        majorGroup = {
          majorSectionId: question.majorSectionId,
          label: question.majorSectionLabel,
          subGroups: [],
        };
        majorMap.set(question.majorSectionId, majorGroup);
      }

      let subGroup = majorGroup.subGroups.find(
        (group) => group.subSectionId === question.subSectionId,
      );
      if (!subGroup) {
        subGroup = {
          subSectionId: question.subSectionId,
          ...(question.subSectionLabel !== undefined
            ? { label: question.subSectionLabel }
            : {}),
          questions: [],
        };
        majorGroup.subGroups.push(subGroup);
      }

      subGroup.questions.push(question);
    }

    return Array.from(majorMap.values());
  }, [template]);

  return (
    <nav
      aria-label="設問一覧"
      className="w-full overflow-x-auto border-t border-border bg-muted/20 px-1.5 py-1.5 md:h-full md:w-44 md:shrink-0 md:overflow-x-hidden md:overflow-y-auto md:border-t-0 md:border-r md:px-2 md:py-2"
    >
      <div className="flex flex-row items-stretch gap-2 md:flex-col md:gap-3">
        {majorGroups.map((majorGroup) => {
          const majorScore = showGrades
            ? scoreSummary?.byMajorSectionId[majorGroup.majorSectionId]
            : undefined;
          const hasSubSectionLabels = majorGroup.subGroups.some(
            (sub) => sub.label !== undefined,
          );

          return (
            <div
              key={majorGroup.majorSectionId}
              className="flex shrink-0 flex-row items-stretch gap-1.5 md:w-full md:flex-col md:gap-1"
            >
              <SectionHeading
                label={majorGroup.label}
                score={majorScore}
                dataSectionId={majorGroup.majorSectionId}
              />

              {majorGroup.subGroups.map((subGroup) => {
                const subScore = showGrades
                  ? scoreSummary?.bySubSectionId[subGroup.subSectionId]
                  : undefined;

                return (
                  <div
                    key={subGroup.subSectionId}
                    className="flex shrink-0 flex-row items-stretch gap-1 md:w-full md:flex-col md:gap-1"
                  >
                    {hasSubSectionLabels && subGroup.label && (
                      <SectionHeading
                        label={subGroup.label}
                        score={subScore}
                        isSubSection
                        dataSectionId={subGroup.subSectionId}
                      />
                    )}
                    <div className="flex flex-row items-stretch gap-1 md:flex-col md:gap-1">
                      {subGroup.questions.map((question) => (
                        <QuestionListItem
                          key={question.id}
                          question={question}
                          isSelected={question.id === currentQuestionId}
                          showGrades={showGrades}
                          onSelect={onSelectQuestion}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
