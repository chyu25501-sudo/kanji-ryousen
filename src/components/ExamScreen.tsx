import { useMemo } from 'react';
import { CanvasControls } from '@/components/CanvasControls';
import { HandwritingCanvas } from '@/components/HandwritingCanvas';
import { QuestionList } from '@/components/QuestionList';
import {
  EMPTY_CANVAS_HISTORY,
  resolveActiveTemplate,
  useExamSessionStore,
} from '@/stores/examSessionStore';
import { expandTemplateQuestions } from '@/utils/examTemplate';

export function ExamScreen() {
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

  return (
    <div className="flex w-full flex-1 flex-col md:flex-row">
      <div className="order-2 md:order-1">
        <QuestionList
          template={template}
          currentQuestionId={currentQuestion.id}
          onSelectQuestion={selectQuestion}
        />
      </div>

      <div className="order-1 flex flex-1 flex-col items-center justify-center gap-3 p-3 md:order-2 md:p-6">
        <div
          className="flex items-baseline gap-2 text-sm text-foreground"
          aria-live="polite"
        >
          <span className="border border-border px-2 py-0.5 text-xs text-muted-foreground">
            {template.name}
          </span>
          <span className="text-base font-bold tracking-wider">
            {currentQuestion.displayLabel}
          </span>
          <span className="text-xs text-muted-foreground">
            （{currentQuestion.points}点）
          </span>
        </div>

        <div className="flex items-start justify-center gap-4">
          <HandwritingCanvas
            key={currentQuestion.id}
            strokes={currentHistory.strokes}
            tool={activeTool}
            widthPreset={currentWidth}
            onStrokeComplete={addStroke}
          />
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
        </div>

        {storageError && (
          <p role="alert" className="text-xs text-destructive">
            {storageError}
          </p>
        )}
      </div>
    </div>
  );
}
