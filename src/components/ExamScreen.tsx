import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { CanvasControls } from '@/components/CanvasControls';
import { HandwritingCanvas } from '@/components/HandwritingCanvas';
import { QuestionList } from '@/components/QuestionList';
import {
  EMPTY_CANVAS_HISTORY,
  resolveActiveTemplate,
  useExamSessionStore,
} from '@/stores/examSessionStore';
import {
  expandTemplateQuestions,
  getAdjacentQuestions,
} from '@/utils/examTemplate';

export type ExamScreenMode = 'solving' | 'grading';

interface ExamScreenProps {
  mode?: ExamScreenMode;
}

const navIconButtonClass =
  'flex h-8 w-9 shrink-0 items-center justify-center rounded-none border border-border bg-background text-foreground transition-colors touch-manipulation cursor-pointer hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-background';

export function ExamScreen({ mode = 'solving' }: ExamScreenProps) {
  const isGrading = mode === 'grading';
  const templateId = useExamSessionStore((state) => state.templateId);
  const currentQuestionId = useExamSessionStore(
    (state) => state.currentQuestionId,
  );
  const currentHistory = useExamSessionStore(
    (state) =>
      state.historiesByQuestion[state.currentQuestionId] ??
      EMPTY_CANVAS_HISTORY,
  );
  const activeTool = useExamSessionStore((state) => state.activeTool);
  const penWidth = useExamSessionStore((state) => state.penWidth);
  const eraserWidth = useExamSessionStore((state) => state.eraserWidth);
  const selectQuestion = useExamSessionStore((state) => state.selectQuestion);
  const addStroke = useExamSessionStore((state) => state.addStroke);
  const undo = useExamSessionStore((state) => state.undo);
  const redo = useExamSessionStore((state) => state.redo);
  const clearStrokes = useExamSessionStore((state) => state.clearStrokes);
  const setActiveTool = useExamSessionStore((state) => state.setActiveTool);
  const setStrokeWidth = useExamSessionStore((state) => state.setStrokeWidth);
  const storageError = useExamSessionStore((state) => state.storageError);

  const template = useMemo(
    () => resolveActiveTemplate(templateId),
    [templateId],
  );
  const questions = useMemo(
    () => expandTemplateQuestions(template),
    [template],
  );
  const currentQuestion =
    questions.find((question) => question.id === currentQuestionId) ??
    questions[0];

  const currentWidth = activeTool === 'pen' ? penWidth : eraserWidth;
  const canUndo = currentHistory.undoStack.length > 0;
  const canRedo = currentHistory.redoStack.length > 0;
  const canClear = currentHistory.strokes.length > 0;

  if (!currentQuestion) {
    return null;
  }

  const { previous: previousQuestion, next: nextQuestion } =
    getAdjacentQuestions(questions, currentQuestion.id);

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col md:flex-row">
      <div className="order-2 shrink-0 md:order-1 md:h-full">
        <QuestionList
          template={template}
          currentQuestionId={currentQuestion.id}
          onSelectQuestion={selectQuestion}
        />
      </div>

      <div className="order-1 flex min-h-0 flex-1 flex-col items-center gap-2 bg-neutral-100 p-2 md:order-2 md:gap-2.5 md:p-3">
        <div
          className="flex shrink-0 items-center justify-center gap-3"
          role="group"
          aria-label="設問移動"
        >
          <button
            type="button"
            onClick={() => {
              if (previousQuestion) {
                selectQuestion(previousQuestion.id);
              }
            }}
            disabled={!previousQuestion}
            aria-label="前の問題"
            title="前の問題"
            className={navIconButtonClass}
          >
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          <div
            className="flex items-baseline gap-1.5 text-sm text-foreground"
            aria-live="polite"
          >
            <span className="border border-border bg-background px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {template.name}
            </span>
            <span className="text-sm font-bold tracking-wider md:text-base">
              {currentQuestion.displayLabel}
            </span>
            <span className="text-[11px] text-muted-foreground">
              （{currentQuestion.points}点）
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (nextQuestion) {
                selectQuestion(nextQuestion.id);
              }
            }}
            disabled={!nextQuestion}
            aria-label="次の問題"
            title="次の問題"
            className={navIconButtonClass}
          >
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 w-full flex-1 items-center justify-center gap-2.5 md:gap-4">
          <HandwritingCanvas
            key={currentQuestion.id}
            strokes={currentHistory.strokes}
            tool={activeTool}
            widthPreset={currentWidth}
            readOnly={isGrading}
            onStrokeComplete={addStroke}
          />
          {!isGrading && (
            <CanvasControls
              activeTool={activeTool}
              currentWidth={currentWidth}
              canUndo={canUndo}
              canRedo={canRedo}
              canClear={canClear}
              onSelectTool={setActiveTool}
              onSelectWidth={(width) => setStrokeWidth(activeTool, width)}
              onUndo={undo}
              onRedo={redo}
              onClear={clearStrokes}
            />
          )}
        </div>

        {storageError && (
          <p role="alert" className="shrink-0 text-xs text-destructive">
            {storageError}
          </p>
        )}
      </div>
    </div>
  );
}
