import { CanvasControls } from '@/components/CanvasControls';
import { HandwritingCanvas } from '@/components/HandwritingCanvas';
import { useExamSessionStore } from '@/stores/examSessionStore';

export function ExamScreen() {
  const strokes = useExamSessionStore((state) => state.strokes);
  const activeTool = useExamSessionStore((state) => state.activeTool);
  const penWidth = useExamSessionStore((state) => state.penWidth);
  const eraserWidth = useExamSessionStore((state) => state.eraserWidth);
  const canUndo = useExamSessionStore((state) => state.undoStack.length > 0);
  const canRedo = useExamSessionStore((state) => state.redoStack.length > 0);
  const canClear = strokes.length > 0;
  const addStroke = useExamSessionStore((state) => state.addStroke);
  const undo = useExamSessionStore((state) => state.undo);
  const redo = useExamSessionStore((state) => state.redo);
  const clearStrokes = useExamSessionStore((state) => state.clearStrokes);
  const setActiveTool = useExamSessionStore((state) => state.setActiveTool);
  const setStrokeWidth = useExamSessionStore((state) => state.setStrokeWidth);
  const storageError = useExamSessionStore((state) => state.storageError);

  const currentWidth = activeTool === 'pen' ? penWidth : eraserWidth;

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="flex items-start justify-center gap-4">
        <HandwritingCanvas
          strokes={strokes}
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
  );
}
